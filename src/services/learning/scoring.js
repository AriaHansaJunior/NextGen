/**
 * NextGen — Learning Center & Leaderboard Core Logic (S7)
 *
 * Pure, deterministic functions shared by the trusted backend
 * (`netlify/functions/submit-quiz.js`), unit tests, and local fallback UI.
 */

import { quizAttemptId } from '../firebase/firestore.js'
import { isAuthorizedForInternal } from '../firebase/internal.js'

/**
 * Remove answer-key fields before sending questions to any client.
 */
export function stripAnswerKeysFromQuestions(questions = []) {
  return questions.map(q => {
    const { correctOptionIndex, correctAnswer, answerKey, ...safeQuestion } = q
    return safeQuestion
  })
}

/**
 * Validate whether a user is allowed to submit a quiz attempt.
 * Enforces active internal membership and strict single-attempt per quiz.
 */
export function validateSingleAttempt({ quizId, userProfile, existingAttempt }) {
  if (!userProfile) {
    return { ok: false, code: 'unauthenticated', message: 'Please sign in before submitting a test.' }
  }
  if (!isAuthorizedForInternal(userProfile)) {
    return { ok: false, code: 'unauthorized', message: 'Your account is not active or lacks internal access.' }
  }
  if (!quizId || typeof quizId !== 'string') {
    return { ok: false, code: 'invalid-quiz', message: 'A valid quiz ID is required.' }
  }
  if (existingAttempt) {
    return { ok: false, code: 'already-attempted', message: 'You have already completed this test. Retakes are not allowed.' }
  }

  const userId = userProfile.uid ?? userProfile.id
  return {
    ok: true,
    attemptId: quizAttemptId(quizId, userId),
    userId,
  }
}

/**
 * Grade submitted answers strictly against server-side `answerKeys`.
 * `answerKeys` may be an object map `{ [questionId]: { correctOptionIndex, points } }`
 * or an array `[{ id, correctOptionIndex, points }]`.
 * `submittedAnswers` is a map `{ [questionId]: number }`.
 */
export function gradeQuizSubmission({ answerKeys, submittedAnswers = {} }) {
  const keyList = Array.isArray(answerKeys)
    ? answerKeys
    : Object.entries(answerKeys || {}).map(([id, val]) => ({ id, ...val }))

  if (!keyList.length) {
    throw new Error('Cannot grade quiz without answer keys.')
  }

  let correctCount = 0
  let earnedPoints = 0
  let maxPoints = 0

  for (const key of keyList) {
    const points = Number(key.points ?? 1)
    maxPoints += points
    const submitted = submittedAnswers[key.id]
    if (Number(submitted) === Number(key.correctOptionIndex)) {
      correctCount += 1
      earnedPoints += points
    }
  }

  const score = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 0
  return {
    correctCount,
    totalQuestions: keyList.length,
    earnedPoints,
    maxPoints,
    score,
  }
}

/**
 * Build annual leaderboard rankings separated by calendar year.
 * Only active users are included; previous years remain intact in `attempts`.
 */
export function aggregateAnnualLeaderboard({ attempts = [], usersById = {}, divisionsList = [], year }) {
  const targetYear = Number(year)
  const divisionNames = divisionsList.map(d => d.name ?? d.id)
  const eligible = attempts.filter(a => {
    if (Number(a.year) !== targetYear) return false
    const u = usersById[a.userId ?? a.user]
    if (!u) return false
    const status = String(u.status ?? u.Status ?? '').toLowerCase()
    return status === 'active'
  })

  const grouped = new Map()
  for (const attempt of eligible) {
    const uid = attempt.userId ?? attempt.user
    const div = attempt.division ?? attempt.divisionId ?? ''
    if (!grouped.has(uid)) {
      const u = usersById[uid]
      grouped.set(uid, {
        userId: uid,
        displayName: u.displayName ?? u.Name ?? 'Member',
        totalScore: 0,
        divisionScores: Object.fromEntries(divisionNames.map(name => [name, 0])),
      })
    }
    const entry = grouped.get(uid)
    const pts = Number(attempt.score ?? 0)
    entry.totalScore += pts
    if (div) {
      entry.divisionScores[div] = (entry.divisionScores[div] ?? 0) + pts
    }
  }

  return [...grouped.values()].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore
    return a.displayName.localeCompare(b.displayName)
  })
}
