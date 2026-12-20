/**
 * NextGen — Learning Center & Leaderboard Client Service (S7)
 *
 * Reads published materials, quizzes, client-safe questions (NEVER answer_keys),
 * the current user's own attempts, and annual leaderboard entries from Firestore.
 * Submits quiz answers ONLY to the trusted Netlify Function endpoint.
 */

import { collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { getFirebaseAuth, getFirebaseFirestore } from '../firebase/app.js'
import { COLLECTIONS } from '../firebase/firestore.js'
import { isAuthorizedForInternal } from '../firebase/internal.js'
import { stripAnswerKeysFromQuestions } from './scoring.js'

export async function fetchLearningCenterData(profile, year = new Date().getFullYear()) {
  if (!isAuthorizedForInternal(profile)) {
    return { source: 'unauthorized', reason: 'User is not authorized for Learning Center', data: null }
  }

  const db = getFirebaseFirestore()
  if (!db) {
    return { source: 'fallback', reason: 'Firebase is not configured', data: null }
  }

  try {
    const userId = profile.uid ?? profile.id
    const [materialsSnap, quizzesSnap, attemptsSnap, leaderboardSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, COLLECTIONS.learningMaterials),
          where('isPublished', '==', true),
          orderBy('order', 'asc'),
        ),
      ),
      getDocs(query(collection(db, COLLECTIONS.quizzes), where('isPublished', '==', true))),
      getDocs(query(collection(db, COLLECTIONS.quizAttempts), where('userId', '==', userId))),
      getDocs(
        query(
          collection(db, COLLECTIONS.leaderboards, String(year), COLLECTIONS.leaderboardEntriesSub),
          orderBy('totalScore', 'desc'),
        ),
      ),
    ])

    return {
      source: 'firebase',
      reason: null,
      data: {
        materials: materialsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        quizzes: quizzesSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        attempts: attemptsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        leaderboardEntries: leaderboardSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      },
    }
  } catch (err) {
    console.warn('[NextGen Learning] Falling back to local seed data:', err?.message || err)
    return { source: 'fallback', reason: err?.message || 'Firestore read failed', data: null }
  }
}

export async function fetchQuizQuestionsSafe(quizId) {
  const db = getFirebaseFirestore()
  if (!db) return { source: 'fallback', questions: null }

  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.quizzes, quizId, COLLECTIONS.quizQuestionsSub),
      orderBy('order', 'asc'),
    ),
  )
  return {
    source: 'firebase',
    questions: stripAnswerKeysFromQuestions(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
  }
}

/**
 * Submit quiz answers to the trusted backend Netlify Function (`submit-quiz`).
 * Client never calculates or sends the final score.
 */
export async function submitQuizToTrustedBackend({ quizId, answers }) {
  const auth = getFirebaseAuth()
  const currentUser = auth?.currentUser
  if (!currentUser) {
    throw new Error('Firebase Authentication session is required to submit quiz.')
  }

  const idToken = await currentUser.getIdToken()
  const response = await fetch('/.netlify/functions/submit-quiz', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ quizId, answers }),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(payload.error || 'Failed to submit quiz.')
    error.status = response.status
    error.code = payload.code || 'quiz/submit-failed'
    throw error
  }
  return payload
}
