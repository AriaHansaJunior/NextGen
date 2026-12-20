/**
 * NextGen — Trusted Backend Quiz Grading & Leaderboard Function (Netlify Function)
 *
 * Security guarantees:
 * 1. Verifies Firebase ID Token from `Authorization: Bearer <token>`.
 * 2. Verifies active internal membership from Firestore `users/{uid}`.
 * 3. Runs a Firestore Transaction to enforce strict single-attempt (`quiz_attempts/{quizId}_{uid}`).
 * 4. Reads protected `quizzes/{quizId}/answer_keys` server-side (never exposed to clients).
 * 5. Computes score server-side and atomically updates `leaderboards/{year}/entries/{uid}`.
 *
 * Requires server-only environment variables (NEVER prefix with VITE_):
 * - FIREBASE_PROJECT_ID
 * - FIREBASE_CLIENT_EMAIL
 * - FIREBASE_PRIVATE_KEY
 *
 * Note: `firebase-admin` should be installed before running this function locally
 * with Netlify Dev or deploying in S10.
 */

import { gradeQuizSubmission, validateSingleAttempt } from '../../src/services/learning/scoring.js'

let adminAppPromise = null

async function getAdminServices() {
  if (!adminAppPromise) {
    adminAppPromise = (async () => {
      const isLocalEmulator =
        process.env.NODE_ENV !== 'production' &&
        !process.env.NETLIFY &&
        Boolean(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST)
      const projectId = process.env.FIREBASE_PROJECT_ID || (isLocalEmulator ? 'demo-nextgen' : '')
      const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
      const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

      if (!isLocalEmulator && (!projectId || !clientEmail || !privateKey)) {
        throw new Error('Firebase Admin credentials are not configured on the server.')
      }

      const [{ cert, getApps, initializeApp }, { getAuth }, { FieldValue, getFirestore }] = await Promise.all([
        import('firebase-admin/app'),
        import('firebase-admin/auth'),
        import('firebase-admin/firestore'),
      ])

      const app = getApps().length
        ? getApps()[0]
        : isLocalEmulator
          ? initializeApp({ projectId })
          : initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) })

      return { auth: getAuth(app), db: getFirestore(app), FieldValue }
    })()
  }
  return adminAppPromise
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method Not Allowed' })
  }

  const authHeader = event.headers?.authorization || event.headers?.Authorization || ''
  const match = authHeader.match(/^Bearer\s+(.+)$/i)
  if (!match) {
    return jsonResponse(401, { code: 'unauthenticated', error: 'Missing Authorization Bearer token.' })
  }

  let body
  try {
    body = JSON.parse(event.body || '{}')
  } catch {
    return jsonResponse(400, { code: 'invalid-json', error: 'Request body must be valid JSON.' })
  }

  const { quizId, answers } = body
  if (!quizId || typeof quizId !== 'string' || !answers || typeof answers !== 'object') {
    return jsonResponse(400, { code: 'invalid-payload', error: 'quizId and answers object are required.' })
  }

  try {
    const { auth, db, FieldValue } = await getAdminServices()
    const decoded = await auth.verifyIdToken(match[1])
    const uid = decoded.uid

    const userSnap = await db.collection('users').doc(uid).get()
    const userProfile = userSnap.exists ? { uid, ...userSnap.data() } : null

    const attemptId = `${quizId}_${uid}`
    const attemptRef = db.collection('quiz_attempts').doc(attemptId)
    const quizRef = db.collection('quizzes').doc(quizId)

    const result = await db.runTransaction(async transaction => {
      const [quizSnap, attemptSnap] = await Promise.all([
        transaction.get(quizRef),
        transaction.get(attemptRef),
      ])

      const check = validateSingleAttempt({
        quizId,
        userProfile,
        existingAttempt: attemptSnap.exists ? attemptSnap.data() : null,
      })
      if (!check.ok) {
        return { ok: false, statusCode: check.code === 'already-attempted' ? 409 : 403, code: check.code, error: check.message }
      }
      if (!quizSnap.exists || quizSnap.data().isPublished !== true) {
        return { ok: false, statusCode: 404, code: 'quiz-not-found', error: 'Published quiz was not found.' }
      }

      const answerKeysSnap = await transaction.get(quizRef.collection('answer_keys'))
      const answerKeys = answerKeysSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      if (!answerKeys.length) {
        return { ok: false, statusCode: 422, code: 'missing-answer-keys', error: 'Quiz answer keys are not configured.' }
      }

      const quizData = quizSnap.data()
      const graded = gradeQuizSubmission({ answerKeys, submittedAnswers: answers })
      const calendarYear = new Date().getUTCFullYear()
      const divisionId = quizData.divisionId || 'general'

      const leaderboardRef = db
        .collection('leaderboards')
        .doc(String(calendarYear))
        .collection('entries')
        .doc(uid)

      const leaderboardSnap = await transaction.get(leaderboardRef)
      const prev = leaderboardSnap.exists ? leaderboardSnap.data() : { totalScore: 0, divisionScores: {} }
      const nextDivisionScores = {
        ...(prev.divisionScores || {}),
        [divisionId]: Number(prev.divisionScores?.[divisionId] || 0) + graded.score,
      }
      const nextTotalScore = Number(prev.totalScore || 0) + graded.score

      transaction.set(attemptRef, {
        quizId,
        materialId: quizData.materialId || null,
        divisionId,
        type: quizData.type || 'post_test',
        userId: uid,
        answers,
        score: graded.score,
        correctCount: graded.correctCount,
        totalQuestions: graded.totalQuestions,
        maxScore: 100,
        year: calendarYear,
        submittedAt: FieldValue.serverTimestamp(),
      })

      transaction.set(
        leaderboardRef,
        {
          year: calendarYear,
          userId: uid,
          displayName: userProfile.displayName || userProfile.email || 'Member',
          totalScore: nextTotalScore,
          divisionScores: nextDivisionScores,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      )

      return {
        ok: true,
        attemptId,
        score: graded.score,
        correctCount: graded.correctCount,
        totalQuestions: graded.totalQuestions,
        year: calendarYear,
      }
    })

    if (!result.ok) {
      return jsonResponse(result.statusCode || 400, { code: result.code, error: result.error })
    }
    return jsonResponse(200, result)
  } catch (err) {
    return jsonResponse(500, { code: 'server-error', error: err?.message || 'Internal server error' })
  }
}
