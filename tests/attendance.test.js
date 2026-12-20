import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeAttendanceStatus,
  encodeQrPayload,
  generateQrToken,
  parseQrPayload,
  summarizeAttendance,
  validateAttendanceCheckIn,
} from '../src/services/attendance/attendance.js'
import { renderQrDataUrl } from '../src/services/attendance/qr.js'

const baseSession = () => {
  const now = Date.now()
  return {
    id: 'session-1',
    isActive: true,
    qrToken: generateQrToken(),
    onTimeDeadline: now + 15 * 60 * 1000,
    expiresAt: now + 60 * 60 * 1000,
    _now: now,
  }
}

const activeMember = { uid: 'user-1', role: 'member', status: 'active', displayName: 'Alex Morgan' }

test('generateQrToken returns unique unpredictable 48-char hex tokens', () => {
  const set = new Set()
  for (let i = 0; i < 50; i++) {
    const token = generateQrToken()
    assert.match(token, /^[0-9a-f]{48}$/)
    assert.notEqual(token, 'session-1')
    set.add(token)
  }
  assert.equal(set.size, 50)
})

test('encodeQrPayload and parseQrPayload round-trip and reject malformed strings', () => {
  const token = generateQrToken()
  const payload = encodeQrPayload('sessions-1', token)
  assert.deepEqual(parseQrPayload(payload), { sessionId: 'sessions-1', token })
  assert.equal(parseQrPayload('sessions-1'), null)
  assert.equal(parseQrPayload('nextgen:att:v1:sessions-1:short'), null)
  assert.equal(parseQrPayload('https://example.com'), null)
})

test('valid check-in before deadline returns on_time', () => {
  const s = baseSession()
  const res = validateAttendanceCheckIn({
    session: s,
    expectedToken: s.qrToken,
    submittedToken: s.qrToken,
    submittedSessionId: s.id,
    userProfile: activeMember,
    nowMs: s._now,
  })
  assert.equal(res.ok, true)
  assert.equal(res.status, 'on_time')
  assert.equal(res.recordPath, 'attendance_sessions/session-1/records/user-1')
})

test('valid check-in after deadline but before expiry returns late (actual timestamp)', () => {
  const s = baseSession()
  const res = validateAttendanceCheckIn({
    session: s,
    expectedToken: s.qrToken,
    submittedToken: s.qrToken,
    submittedSessionId: s.id,
    userProfile: activeMember,
    nowMs: s.onTimeDeadline + 5 * 60 * 1000,
  })
  assert.equal(res.ok, true)
  assert.equal(res.status, 'late')
  assert.equal(computeAttendanceStatus(s.onTimeDeadline, s.onTimeDeadline), 'on_time')
  assert.equal(computeAttendanceStatus(s.onTimeDeadline + 1, s.onTimeDeadline), 'late')
})

test('rejects invalid token, wrong session, expired, inactive, duplicate, and unauthorized users', () => {
  const s = baseSession()

  assert.equal(
    validateAttendanceCheckIn({
      session: s, expectedToken: s.qrToken, submittedToken: 'deadbeef'.repeat(6),
      submittedSessionId: s.id, userProfile: activeMember, nowMs: s._now,
    }).code,
    'invalid-token',
  )

  assert.equal(
    validateAttendanceCheckIn({
      session: s, expectedToken: s.qrToken, submittedToken: s.qrToken,
      submittedSessionId: 'other-session', userProfile: activeMember, nowMs: s._now,
    }).code,
    'session-mismatch',
  )

  assert.equal(
    validateAttendanceCheckIn({
      session: s, expectedToken: s.qrToken, submittedToken: s.qrToken,
      submittedSessionId: s.id, userProfile: activeMember, nowMs: s.expiresAt + 1000,
    }).code,
    'session-expired',
  )

  assert.equal(
    validateAttendanceCheckIn({
      session: { ...s, isActive: false }, expectedToken: s.qrToken, submittedToken: s.qrToken,
      submittedSessionId: s.id, userProfile: activeMember, nowMs: s._now,
    }).code,
    'session-inactive',
  )

  assert.equal(
    validateAttendanceCheckIn({
      session: s, expectedToken: s.qrToken, submittedToken: s.qrToken,
      submittedSessionId: s.id, userProfile: activeMember, alreadyCheckedIn: true, nowMs: s._now,
    }).code,
    'duplicate',
  )

  assert.equal(
    validateAttendanceCheckIn({
      session: s, expectedToken: s.qrToken, submittedToken: s.qrToken,
      submittedSessionId: s.id, userProfile: null, nowMs: s._now,
    }).code,
    'unauthenticated',
  )

  assert.equal(
    validateAttendanceCheckIn({
      session: s, expectedToken: s.qrToken, submittedToken: s.qrToken,
      submittedSessionId: s.id, userProfile: { uid: 'u2', role: 'unassigned', status: 'active' }, nowMs: s._now,
    }).code,
    'unauthorized',
  )

  assert.equal(
    validateAttendanceCheckIn({
      session: s, expectedToken: s.qrToken, submittedToken: s.qrToken,
      submittedSessionId: s.id, userProfile: { uid: 'u3', role: 'member', status: 'inactive' }, nowMs: s._now,
    }).code,
    'unauthorized',
  )
})

test('summarizeAttendance calculates totals and On Time percentage', () => {
  assert.deepEqual(
    summarizeAttendance([{ status: 'On Time' }, { status: 'on_time' }, { status: 'Late' }]),
    { total: 3, onTime: 2, late: 1, onTimePct: 67 },
  )
  assert.deepEqual(summarizeAttendance([]), { total: 0, onTime: 0, late: 0, onTimePct: 0 })
})

test('renderQrDataUrl generates a valid PNG data URL', async () => {
  const payload = encodeQrPayload('sessions-1', generateQrToken())
  const dataUrl = await renderQrDataUrl(payload)
  assert.ok(dataUrl.startsWith('data:image/png;base64,'))
  assert.ok(dataUrl.length > 500)
})
