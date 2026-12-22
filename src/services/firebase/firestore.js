/**
 * NextGen — Cloud Firestore Foundation Service
 *
 * Centralizes collection paths, deterministic document ID builders,
 * and baseline user profile helpers aligned with `docs/DATABASE_DESIGN.md`
 * and `docs/BUSINESS_RULES.md`.
 *
 * Full module CRUD, QR attendance validation, quiz grading, and leaderboard
 * aggregation are implemented in S4–S8.
 */

import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { createFirebaseUnavailableError, getFirebaseFirestore } from './app.js'

export const COLLECTIONS = Object.freeze({
  users: 'users',
  levels: 'levels',
  divisions: 'divisions',
  crewMembers: 'crew_members',
  positions: 'positions',
  services: 'services',
  songLibrary: 'song_library',
  orgStructure: 'org_structure',
  sermons: 'sermons',
  externalRequestsInfo: 'external_requests_info',
  sops: 'sops',
  internalHomeContent: 'internal_home_content',
  serviceGuides: 'service_guides',
  positionGuidelines: 'position_guidelines',
  songLists: 'song_lists',
  schedulesEvents: 'schedules_events',
  projects: 'projects',
  attendanceSessions: 'attendance_sessions',
  attendanceRecordsSub: 'records',
  learningMaterials: 'learning_materials',
  quizzes: 'quizzes',
  quizQuestionsSub: 'questions',
  quizAnswerKeysSub: 'answer_keys',
  quizAttempts: 'quiz_attempts',
  leaderboards: 'leaderboards',
  leaderboardEntriesSub: 'entries',
})

export const USER_ROLES = Object.freeze({
  unassigned: 'unassigned',
  member: 'member',
  superAdmin: 'super_admin',
})

export const USER_STATUS = Object.freeze({
  active: 'active',
  inactive: 'inactive',
})

export function requireFirestore() {
  const db = getFirebaseFirestore()
  if (!db) {
    throw createFirebaseUnavailableError('Cloud Firestore')
  }
  return db
}

/** Deterministic ID guaranteeing at most 1 attendance record per user per session. */
export function attendanceRecordPath(sessionId, userId) {
  return `${COLLECTIONS.attendanceSessions}/${sessionId}/${COLLECTIONS.attendanceRecordsSub}/${userId}`
}

/** Deterministic ID guaranteeing at most 1 quiz attempt per user per test. */
export function quizAttemptId(quizId, userId) {
  return `${quizId}_${userId}`
}

export async function getUserProfile(uid) {
  const db = requireFirestore()
  const snap = await getDoc(doc(db, COLLECTIONS.users, uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

/**
 * Create the initial Firestore profile for a newly registered Auth user.
 * Security Rules strictly enforce `role === 'unassigned'`, `status === 'active'`,
 * `levelIds === []`, and `divisionIds === []` on self-creation.
 */
export async function createInitialUserProfile(user) {
  const db = requireFirestore()
  const profileRef = doc(db, COLLECTIONS.users, user.uid)
  const existing = await getDoc(profileRef)
  if (existing.exists()) {
    return { id: existing.id, ...existing.data() }
  }

  const profile = {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? '',
    photoUrl: user.photoURL ?? null,
    phone: user.phoneNumber ?? null,
    role: USER_ROLES.unassigned,
    status: USER_STATUS.active,
    levelIds: [],
    divisionIds: [],
    orgTitle: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  await setDoc(profileRef, profile)
  return { id: user.uid, ...profile }
}
