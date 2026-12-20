/**
 * NextGen — Attendance Core Service (S6)
 *
 * Implements unpredictable QR token generation, versioned payload encoding/decoding,
 * strict check-in validation (active member, active session, non-expired, token match,
 * single-record duplicate prevention, actual-timestamp on_time/late calculation),
 * and atomic Firestore transaction submission.
 *
 * Security note: Client-side validation here provides fast UX feedback ONLY.
 * Authoritative enforcement lives in `firestore.rules` (and/or a trusted backend
 * such as Netlify Functions + Firebase Admin SDK in production).
 */

import { doc, runTransaction, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { getFirebaseFirestore } from '../firebase/app.js'
import { COLLECTIONS, attendanceRecordPath } from '../firebase/firestore.js'
import { isAuthorizedForInternal } from '../firebase/internal.js'

const QR_PREFIX = 'nextgen:att:v1'

export function generateQrToken(byteLength = 24) {
  const bytes = new Uint8Array(byteLength)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

export function encodeQrPayload(sessionId, token) {
  if (!sessionId || !token) {
    throw new Error('Both sessionId and token are required to encode a QR payload.')
  }
  return `${QR_PREFIX}:${String(sessionId).trim()}:${String(token).trim()}`
}

export function parseQrPayload(rawText) {
  const value = String(rawText ?? '').trim()
  const parts = value.split(':')
  if (parts.length !== 5 || `${parts[0]}:${parts[1]}:${parts[2]}` !== QR_PREFIX) {
    return null
  }
  const sessionId = parts[3].trim()
  const token = parts[4].trim()
  if (!sessionId || !token || token.length < 16) return null
  return { sessionId, token }
}

function safeEqual(a, b) {
  const strA = String(a ?? '')
  const strB = String(b ?? '')
  if (strA.length !== strB.length || strA.length === 0) return false
  let diff = 0
  for (let i = 0; i < strA.length; i++) {
    diff |= strA.charCodeAt(i) ^ strB.charCodeAt(i)
  }
  return diff === 0
}

export function toMillis(value) {
  if (value === null || value === undefined || value === '') return NaN
  if (typeof value === 'number') return value
  if (typeof value?.toMillis === 'function') return value.toMillis()
  if (typeof value?.toDate === 'function') return value.toDate().getTime()
  const parsed = new Date(value).getTime()
  return Number.isNaN(parsed) ? NaN : parsed
}

export function computeAttendanceStatus(scannedAtMs, onTimeDeadlineMs) {
  if (!Number.isFinite(scannedAtMs) || !Number.isFinite(onTimeDeadlineMs)) {
    throw new Error('Valid scannedAt and onTimeDeadline timestamps are required.')
  }
  return scannedAtMs <= onTimeDeadlineMs ? 'on_time' : 'late'
}

/**
 * Pure validation helper used by both unit tests and client pre-checks.
 * Returns `{ ok: true, status, scannedAtMs, recordPath }` or `{ ok: false, code, message }`.
 */
export function validateAttendanceCheckIn({
  session,
  expectedToken,
  submittedToken,
  submittedSessionId,
  userProfile,
  alreadyCheckedIn = false,
  nowMs = Date.now(),
}) {
  if (!userProfile) {
    return { ok: false, code: 'unauthenticated', message: 'Please sign in before scanning attendance.' }
  }
  if (!isAuthorizedForInternal(userProfile)) {
    return { ok: false, code: 'unauthorized', message: 'Your account is not active or lacks internal access.' }
  }
  if (!session || !session.id) {
    return { ok: false, code: 'session-not-found', message: 'Attendance session was not found.' }
  }
  if (submittedSessionId && submittedSessionId !== session.id) {
    return { ok: false, code: 'session-mismatch', message: 'This QR code belongs to a different session.' }
  }
  const isActive = session.isActive === true || session.Status === 'Open'
  if (!isActive) {
    return { ok: false, code: 'session-inactive', message: 'This attendance session is no longer active.' }
  }
  if (alreadyCheckedIn) {
    return { ok: false, code: 'duplicate', message: 'Already checked in for this session.' }
  }
  const tokenToCheck = expectedToken ?? session.qrToken
  if (!safeEqual(submittedToken, tokenToCheck)) {
    return { ok: false, code: 'invalid-token', message: 'Invalid QR code. Scan the official NEXTGEN session QR.' }
  }
  const expiresAtMs = toMillis(session.expiresAt)
  if (!Number.isFinite(expiresAtMs) || nowMs > expiresAtMs) {
    return { ok: false, code: 'session-expired', message: 'This attendance session has expired.' }
  }
  const deadlineMs = toMillis(session.onTimeDeadline)
  if (!Number.isFinite(deadlineMs)) {
    return { ok: false, code: 'invalid-session', message: 'Session on-time deadline is not configured.' }
  }
  const userId = userProfile.uid ?? userProfile.id
  return {
    ok: true,
    status: computeAttendanceStatus(nowMs, deadlineMs),
    scannedAtMs: nowMs,
    recordPath: attendanceRecordPath(session.id, userId),
  }
}

export function buildLocalSessionTimestamps(dateStr, startStr, thresholdStr, endStr) {
  const start = new Date(`${dateStr}T${startStr}:00`)
  const onTimeDeadline = new Date(`${dateStr}T${thresholdStr}:00`)
  const expiresAt = new Date(`${dateStr}T${endStr}:00`)
  return { start, onTimeDeadline, expiresAt }
}

/**
 * Create a new attendance session in Firestore, storing the secret `qrToken`
 * inside `attendance_sessions/{sessionId}/secrets/qr` so regular members
 * cannot read the token directly.
 */
export async function createAttendanceSessionFirestore({ sessionId, title, levelIds = [], eventDate, onTimeDeadline, expiresAt, createdBy }) {
  const db = getFirebaseFirestore()
  if (!db) throw new Error('Firebase is not configured.')

  const qrToken = generateQrToken()
  const sessionRef = doc(db, COLLECTIONS.attendanceSessions, sessionId)
  const secretRef = doc(db, COLLECTIONS.attendanceSessions, sessionId, 'secrets', 'qr')

  await setDoc(sessionRef, {
    title: String(title).trim(),
    levelIds: Array.isArray(levelIds) ? levelIds : [],
    eventDate,
    onTimeDeadline,
    expiresAt,
    isActive: true,
    createdBy,
    createdAt: serverTimestamp(),
  })

  await setDoc(secretRef, {
    qrToken,
    createdAt: serverTimestamp(),
  })

  return { sessionId, qrToken, qrPayload: encodeQrPayload(sessionId, qrToken) }
}

export async function toggleAttendanceSessionFirestore({ sessionId, isActive }) {
  const db = getFirebaseFirestore()
  if (!db) throw new Error('Firebase is not configured.')
  const sessionRef = doc(db, COLLECTIONS.attendanceSessions, sessionId)
  await updateDoc(sessionRef, { isActive: Boolean(isActive) })
}

/**
 * Atomically submit a member's attendance record using Firestore `runTransaction`
 * on deterministic path `attendance_sessions/{sessionId}/records/{userId}`.
 * Authoritative timestamp, status, and token match are re-verified by `firestore.rules`.
 */
export async function submitAttendanceRecordTransaction({ sessionId, token, userProfile }) {
  const db = getFirebaseFirestore()
  if (!db) throw new Error('Firebase is not configured.')
  if (!isAuthorizedForInternal(userProfile)) {
    return { ok: false, code: 'unauthorized', message: 'Your account is not active or lacks internal access.' }
  }

  const userId = userProfile.uid ?? userProfile.id
  const sessionRef = doc(db, COLLECTIONS.attendanceSessions, sessionId)
  const recordRef = doc(db, COLLECTIONS.attendanceSessions, sessionId, COLLECTIONS.attendanceRecordsSub, userId)

  return runTransaction(db, async transaction => {
    const [sessionSnap, recordSnap] = await Promise.all([
      transaction.get(sessionRef),
      transaction.get(recordRef),
    ])

    if (!sessionSnap.exists()) {
      return { ok: false, code: 'session-not-found', message: 'Attendance session was not found.' }
    }
    if (recordSnap.exists()) {
      return { ok: false, code: 'duplicate', message: 'Already checked in for this session.' }
    }

    const session = { id: sessionSnap.id, ...sessionSnap.data() }
    const now = new Date()
    const nowMs = now.getTime()
    const expiresAtMs = toMillis(session.expiresAt)
    const deadlineMs = toMillis(session.onTimeDeadline)

    if (session.isActive !== true) {
      return { ok: false, code: 'session-inactive', message: 'This attendance session is no longer active.' }
    }
    if (!Number.isFinite(expiresAtMs) || nowMs > expiresAtMs) {
      return { ok: false, code: 'session-expired', message: 'This attendance session has expired.' }
    }

    const status = computeAttendanceStatus(nowMs, deadlineMs)
    transaction.set(recordRef, {
      sessionId,
      userId,
      userDisplayName: userProfile.displayName ?? userProfile.Name ?? '',
      qrTokenSubmitted: token,
      scannedAt: serverTimestamp(),
      status,
      year: now.getFullYear(),
      month: now.getMonth() + 1,
    })

    return { ok: true, status, recordPath: attendanceRecordPath(sessionId, userId) }
  })
}

/** Format Attendance % safely for reporting UI. */
export function summarizeAttendance(rows = []) {
  const total = rows.length
  const onTime = rows.filter(r => String(r.status).toLowerCase() === 'on time' || r.status === 'on_time').length
  const late = rows.filter(r => String(r.status).toLowerCase() === 'late').length
  const onTimePct = total ? Math.round((onTime / total) * 100) : 0
  return { total, onTime, late, onTimePct }
}
