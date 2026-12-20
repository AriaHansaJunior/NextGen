/**
 * NextGen — Real Firebase Local Emulator Integration & Security Rules Test Suite (S9)
 *
 * Run via:
 *   npx firebase emulators:exec --project demo-nextgen --only auth,firestore "node --test tests/firebase.integration.test.js"
 *
 * Tests real `firestore.rules`, Firebase Auth Emulator, Cloud Firestore Emulator
 * (including `runTransaction` concurrency), and `netlify/functions/submit-quiz.js`
 * end-to-end without touching Firebase production.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore'
import { initializeApp as initAdminApp, getApps as getAdminApps } from 'firebase-admin/app'
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore'
import { handler as submitQuizHandler } from '../netlify/functions/submit-quiz.js'

const PROJECT_ID = 'demo-nextgen'
const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099'

process.env.FIREBASE_PROJECT_ID = PROJECT_ID
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'

const adminApp = getAdminApps().length ? getAdminApps()[0] : initAdminApp({ projectId: PROJECT_ID })
const adminDb = getAdminFirestore(adminApp)

let appCounter = 0
function createClient(name) {
  appCounter += 1
  const app = initializeApp(
    { apiKey: 'demo-api-key', authDomain: `${PROJECT_ID}.firebaseapp.com`, projectId: PROJECT_ID },
    `${name}-${appCounter}`,
  )
  const auth = getAuth(app)
  connectAuthEmulator(auth, AUTH_EMULATOR_URL, { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  return { app, auth, db }
}

async function expectPermissionDenied(promise, label) {
  let rejected = false
  try {
    await promise
  } catch (err) {
    rejected = true
    assert.match(String(err?.code || err?.message), /permission-denied|PERMISSION_DENIED/i, `${label}: expected permission-denied, got ${err?.code || err?.message}`)
  }
  assert.equal(rejected, true, `${label}: expected operation to be rejected by firestore.rules`)
}

async function seedUser(client, email, password, profileOverride = null) {
  const cred = await createUserWithEmailAndPassword(client.auth, email, password)
  const uid = cred.user.uid
  if (profileOverride) {
    await adminDb.collection('users').doc(uid).set({
      uid,
      email,
      displayName: profileOverride.displayName || email,
      photoUrl: null,
      phone: null,
      role: 'unassigned',
      status: 'active',
      levelIds: [],
      divisionIds: [],
      orgTitle: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...profileOverride,
    })
  }
  return { uid, user: cred.user }
}

test('S9 Integration: Auth, User Profiles, Public/Internal Rules, Attendance Security, Learning/Submit-Quiz, and Super Admin CRUD', async t => {
  const anon = createClient('anon')
  const memberClient = createClient('member')
  const member2Client = createClient('member2')
  const unassignedClient = createClient('unassigned')
  const inactiveClient = createClient('inactive')
  const adminClient = createClient('admin')
  const inactiveAdminClient = createClient('inactive-admin')

  const createdClients = [anon, memberClient, member2Client, unassignedClient, inactiveClient, adminClient, inactiveAdminClient]

  t.after(async () => {
    for (const c of createdClients) {
      await deleteApp(c.app).catch(() => {})
    }
  })

  // --- Seed users in Auth Emulator + Admin Firestore ---
  const activeMember = await seedUser(memberClient, 'member@nextgen.test', 'Password123!', {
    displayName: 'Alex Member',
    role: 'member',
    status: 'active',
    levelIds: ['kids', 'youth'],
    divisionIds: ['camera'],
  })
  const activeMember2 = await seedUser(member2Client, 'member2@nextgen.test', 'Password123!', {
    displayName: 'Jordan Member',
    role: 'member',
    status: 'active',
    levelIds: ['teens'],
    divisionIds: ['titling'],
  })
  const unassignedUser = await seedUser(unassignedClient, 'newuser@nextgen.test', 'Password123!', null)
  const inactiveMember = await seedUser(inactiveClient, 'inactive@nextgen.test', 'Password123!', {
    displayName: 'Inactive Member',
    role: 'member',
    status: 'inactive',
  })
  const superAdmin = await seedUser(adminClient, 'admin@nextgen.test', 'Password123!', {
    displayName: 'Riley SuperAdmin',
    role: 'super_admin',
    status: 'active',
  })
  const inactiveSuperAdmin = await seedUser(inactiveAdminClient, 'oldadmin@nextgen.test', 'Password123!', {
    displayName: 'Old Admin',
    role: 'super_admin',
    status: 'inactive',
  })

  // 1. Auth Login/Logout & Self-Profile Creation Rules
  await t.test('1. Auth register/login/logout and user profile self-creation rules', async () => {
    // Unassigned user CANNOT self-create as member
    await expectPermissionDenied(
      setDoc(doc(unassignedClient.db, 'users', unassignedUser.uid), {
        uid: unassignedUser.uid,
        email: 'newuser@nextgen.test',
        displayName: 'New User',
        role: 'member',
        status: 'active',
        levelIds: [],
        divisionIds: [],
        orgTitle: null,
      }),
      'self-create as member',
    )

    // Unassigned user CAN self-create as unassigned with empty memberships
    await setDoc(doc(unassignedClient.db, 'users', unassignedUser.uid), {
      uid: unassignedUser.uid,
      email: 'newuser@nextgen.test',
      displayName: 'New User',
      role: 'unassigned',
      status: 'active',
      levelIds: [],
      divisionIds: [],
      orgTitle: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    // Member CANNOT escalate own role or levelIds
    await expectPermissionDenied(
      updateDoc(doc(memberClient.db, 'users', activeMember.uid), { role: 'super_admin' }),
      'member role self-escalation',
    )
    await expectPermissionDenied(
      updateDoc(doc(memberClient.db, 'users', activeMember.uid), { levelIds: ['kids', 'teens', 'youth'] }),
      'member levelIds self-escalation',
    )

    // Logout & Login cycle
    await signOut(memberClient.auth)
    assert.equal(memberClient.auth.currentUser, null)
    const relog = await signInWithEmailAndPassword(memberClient.auth, 'member@nextgen.test', 'Password123!')
    assert.equal(relog.user.uid, activeMember.uid)
  })

  // 2. Public vs Internal Content & Publication Rules
  await t.test('2. Public vs internal content isolation and isPublished rules', async () => {
    await adminDb.collection('sermons').doc('sermon-pub').set({ title: 'Published Sermon', isPublished: true })
    await adminDb.collection('sermons').doc('sermon-draft').set({ title: 'Draft Sermon', isPublished: false })
    await adminDb.collection('sops').doc('sop-ext').set({ title: 'External SOP', audience: 'external', isPublished: true })
    await adminDb.collection('sops').doc('sop-int').set({ title: 'Internal SOP', audience: 'internal', isPublished: true })
    await adminDb.collection('service_guides').doc('kids').set({ title: 'Kids Guide', category: 'kids' })

    assert.equal((await getDoc(doc(anon.db, 'sermons', 'sermon-pub'))).exists(), true)
    await expectPermissionDenied(getDoc(doc(anon.db, 'sermons', 'sermon-draft')), 'anon read draft sermon')
    assert.equal((await getDoc(doc(anon.db, 'sops', 'sop-ext'))).exists(), true)
    await expectPermissionDenied(getDoc(doc(anon.db, 'sops', 'sop-int')), 'anon read internal SOP')

    await expectPermissionDenied(getDoc(doc(unassignedClient.db, 'service_guides', 'kids')), 'unassigned read guide')
    await expectPermissionDenied(getDoc(doc(inactiveClient.db, 'service_guides', 'kids')), 'inactive read guide')
    assert.equal((await getDoc(doc(memberClient.db, 'service_guides', 'kids'))).exists(), true)
    assert.equal((await getDoc(doc(memberClient.db, 'sops', 'sop-int'))).exists(), true)
  })

  // 3. Attendance Security Rules & Concurrency
  await t.test('3. Attendance QR token secrecy, expiration, On Time/Late server validation, and duplicate/concurrency prevention', async () => {
    const now = Date.now()
    const validToken = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6'
    const lateToken = 'f6e5d4c3b2a1f6e5d4c3b2a1f6e5d4c3b2a1f6e5d4c3b2a1'
    const expiredToken = '11223344556677889900aabbccddeeff1122334455667788'
    const inactiveToken = '99887766554433221100ffeeddccbbaa9988776655443322'

    // Active on-time session
    await adminDb.collection('attendance_sessions').doc('sess-ontime').set({
      title: 'On Time Session', isActive: true,
      onTimeDeadline: new Date(now + 10 * 60 * 1000),
      expiresAt: new Date(now + 30 * 60 * 1000),
    })
    await adminDb.collection('attendance_sessions').doc('sess-ontime').collection('secrets').doc('qr').set({ qrToken: validToken })

    // Active late session (deadline already passed, not yet expired)
    await adminDb.collection('attendance_sessions').doc('sess-late').set({
      title: 'Late Session', isActive: true,
      onTimeDeadline: new Date(now - 5 * 60 * 1000),
      expiresAt: new Date(now + 30 * 60 * 1000),
    })
    await adminDb.collection('attendance_sessions').doc('sess-late').collection('secrets').doc('qr').set({ qrToken: lateToken })

    // Expired session
    await adminDb.collection('attendance_sessions').doc('sess-expired').set({
      title: 'Expired Session', isActive: true,
      onTimeDeadline: new Date(now - 60 * 60 * 1000),
      expiresAt: new Date(now - 5 * 60 * 1000),
    })
    await adminDb.collection('attendance_sessions').doc('sess-expired').collection('secrets').doc('qr').set({ qrToken: expiredToken })

    // Inactive session
    await adminDb.collection('attendance_sessions').doc('sess-inactive').set({
      title: 'Inactive Session', isActive: false,
      onTimeDeadline: new Date(now + 10 * 60 * 1000),
      expiresAt: new Date(now + 30 * 60 * 1000),
    })
    await adminDb.collection('attendance_sessions').doc('sess-inactive').collection('secrets').doc('qr').set({ qrToken: inactiveToken })

    // Member CANNOT read secrets/qr
    await expectPermissionDenied(
      getDoc(doc(memberClient.db, 'attendance_sessions', 'sess-ontime', 'secrets', 'qr')),
      'member read secrets/qr',
    )

    // Wrong token rejected
    await expectPermissionDenied(
      setDoc(doc(memberClient.db, 'attendance_sessions', 'sess-ontime', 'records', activeMember.uid), {
        sessionId: 'sess-ontime', userId: activeMember.uid, qrTokenSubmitted: lateToken,
        scannedAt: serverTimestamp(), status: 'on_time', year: 2026, month: 12,
      }),
      'wrong session token',
    )

    // Spoofed scannedAt (client Date instead of serverTimestamp) rejected
    await expectPermissionDenied(
      setDoc(doc(memberClient.db, 'attendance_sessions', 'sess-ontime', 'records', activeMember.uid), {
        sessionId: 'sess-ontime', userId: activeMember.uid, qrTokenSubmitted: validToken,
        scannedAt: Timestamp.fromMillis(now - 120 * 1000), status: 'on_time', year: 2026, month: 12,
      }),
      'spoofed scannedAt',
    )

    // Expired session rejected
    await expectPermissionDenied(
      setDoc(doc(memberClient.db, 'attendance_sessions', 'sess-expired', 'records', activeMember.uid), {
        sessionId: 'sess-expired', userId: activeMember.uid, qrTokenSubmitted: expiredToken,
        scannedAt: serverTimestamp(), status: 'late', year: 2026, month: 12,
      }),
      'expired session',
    )

    // Inactive session rejected
    await expectPermissionDenied(
      setDoc(doc(memberClient.db, 'attendance_sessions', 'sess-inactive', 'records', activeMember.uid), {
        sessionId: 'sess-inactive', userId: activeMember.uid, qrTokenSubmitted: inactiveToken,
        scannedAt: serverTimestamp(), status: 'on_time', year: 2026, month: 12,
      }),
      'inactive session',
    )

    // Creating record for another user rejected
    await expectPermissionDenied(
      setDoc(doc(memberClient.db, 'attendance_sessions', 'sess-ontime', 'records', activeMember2.uid), {
        sessionId: 'sess-ontime', userId: activeMember2.uid, qrTokenSubmitted: validToken,
        scannedAt: serverTimestamp(), status: 'on_time', year: 2026, month: 12,
      }),
      'check-in for another user',
    )

    // Unassigned and inactive users rejected
    await expectPermissionDenied(
      setDoc(doc(unassignedClient.db, 'attendance_sessions', 'sess-ontime', 'records', unassignedUser.uid), {
        sessionId: 'sess-ontime', userId: unassignedUser.uid, qrTokenSubmitted: validToken,
        scannedAt: serverTimestamp(), status: 'on_time', year: 2026, month: 12,
      }),
      'unassigned user check-in',
    )
    await expectPermissionDenied(
      setDoc(doc(inactiveClient.db, 'attendance_sessions', 'sess-ontime', 'records', inactiveMember.uid), {
        sessionId: 'sess-ontime', userId: inactiveMember.uid, qrTokenSubmitted: validToken,
        scannedAt: serverTimestamp(), status: 'on_time', year: 2026, month: 12,
      }),
      'inactive user check-in',
    )

    // Forged `on_time` on late session rejected
    await expectPermissionDenied(
      setDoc(doc(memberClient.db, 'attendance_sessions', 'sess-late', 'records', activeMember.uid), {
        sessionId: 'sess-late', userId: activeMember.uid, qrTokenSubmitted: lateToken,
        scannedAt: serverTimestamp(), status: 'on_time', year: 2026, month: 12,
      }),
      'forged on_time on late session',
    )

    // Valid `late` check-in accepted
    await setDoc(doc(memberClient.db, 'attendance_sessions', 'sess-late', 'records', activeMember.uid), {
      sessionId: 'sess-late', userId: activeMember.uid, qrTokenSubmitted: lateToken,
      scannedAt: serverTimestamp(), status: 'late', year: 2026, month: 12,
    })

    // Valid `on_time` check-in via concurrent transactions -> only 1 succeeds, no duplicate
    const recordRef = doc(memberClient.db, 'attendance_sessions', 'sess-ontime', 'records', activeMember.uid)
    const txAttempt = () => runTransaction(memberClient.db, async tx => {
      const snap = await tx.get(recordRef)
      if (snap.exists()) throw new Error('duplicate-in-tx')
      tx.set(recordRef, {
        sessionId: 'sess-ontime', userId: activeMember.uid, qrTokenSubmitted: validToken,
        scannedAt: serverTimestamp(), status: 'on_time', year: 2026, month: 12,
      })
    })
    const settled = await Promise.allSettled([txAttempt(), txAttempt()])
    const fulfilled = settled.filter(r => r.status === 'fulfilled')
    assert.equal(fulfilled.length, 1, 'Exactly one concurrent attendance transaction must succeed')

    // Member CANNOT update or delete existing record
    await expectPermissionDenied(updateDoc(recordRef, { status: 'late' }), 'member update attendance record')
    await expectPermissionDenied(deleteDoc(recordRef), 'member delete attendance record')
  })

  // 4. Learning Center, Answer Keys & Trusted Backend (`submit-quiz.js`)
  await t.test('4. Learning Center rules and trusted Netlify Function submit-quiz end-to-end', async () => {
    await adminDb.collection('quizzes').doc('quiz-cam-1').set({
      title: 'Camera Post-test', divisionId: 'camera', type: 'post_test', isPublished: true,
    })
    await adminDb.collection('quizzes').doc('quiz-cam-1').collection('questions').doc('q1').set({
      order: 1, prompt: 'Check tripod?', options: ['No', 'Yes', 'Later'], points: 1,
    })
    await adminDb.collection('quizzes').doc('quiz-cam-1').collection('answer_keys').doc('q1').set({
      correctOptionIndex: 2, points: 1,
    })

    // Member CANNOT read answer_keys
    await expectPermissionDenied(
      getDoc(doc(memberClient.db, 'quizzes', 'quiz-cam-1', 'answer_keys', 'q1')),
      'member read answer_keys',
    )

    // Member CANNOT write directly to quiz_attempts or leaderboards
    await expectPermissionDenied(
      setDoc(doc(memberClient.db, 'quiz_attempts', `quiz-cam-1_${activeMember.uid}`), {
        quizId: 'quiz-cam-1', userId: activeMember.uid, score: 100, submittedAt: serverTimestamp(),
      }),
      'member direct write quiz_attempts',
    )
    await expectPermissionDenied(
      setDoc(doc(memberClient.db, 'leaderboards', '2026', 'entries', activeMember.uid), {
        userId: activeMember.uid, totalScore: 999,
      }),
      'member direct write leaderboard',
    )

    // Trusted backend: missing Bearer token -> 401
    const noAuthRes = await submitQuizHandler({
      httpMethod: 'POST', headers: {}, body: JSON.stringify({ quizId: 'quiz-cam-1', answers: { q1: 2 } }),
    })
    assert.equal(noAuthRes.statusCode, 401)

    // Trusted backend: inactive member -> 403
    const inactiveToken = await inactiveClient.auth.currentUser.getIdToken()
    const inactiveRes = await submitQuizHandler({
      httpMethod: 'POST',
      headers: { authorization: `Bearer ${inactiveToken}` },
      body: JSON.stringify({ quizId: 'quiz-cam-1', answers: { q1: 2 } }),
    })
    assert.equal(inactiveRes.statusCode, 403)

    // Trusted backend: active member submits valid answer -> 200 & score 100
    const memberToken = await memberClient.auth.currentUser.getIdToken()
    const okRes = await submitQuizHandler({
      httpMethod: 'POST',
      headers: { authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ quizId: 'quiz-cam-1', answers: { q1: 2 }, score: 9999 }),
    })
    assert.equal(okRes.statusCode, 200)
    const okBody = JSON.parse(okRes.body)
    assert.equal(okBody.score, 100)
    assert.equal(okBody.correctCount, 1)

    // Second attempt rejected with 409 Conflict
    const dupRes = await submitQuizHandler({
      httpMethod: 'POST',
      headers: { authorization: `Bearer ${memberToken}` },
      body: JSON.stringify({ quizId: 'quiz-cam-1', answers: { q1: 2 } }),
    })
    assert.equal(dupRes.statusCode, 409)

    // Member CAN read own attempt, CANNOT read another member's attempt
    const ownAttempt = await getDoc(doc(memberClient.db, 'quiz_attempts', `quiz-cam-1_${activeMember.uid}`))
    assert.equal(ownAttempt.exists(), true)
    assert.equal(ownAttempt.data().score, 100)
    await expectPermissionDenied(
      getDoc(doc(member2Client.db, 'quiz_attempts', `quiz-cam-1_${activeMember.uid}`)),
      'other member read quiz_attempt',
    )

    // Leaderboard entry written atomically for current calendar year
    const currentYear = String(new Date().getUTCFullYear())
    const lbEntry = await getDoc(doc(memberClient.db, 'leaderboards', currentYear, 'entries', activeMember.uid))
    assert.equal(lbEntry.exists(), true)
    assert.equal(lbEntry.data().totalScore, 100)
    assert.equal(lbEntry.data().divisionScores.camera, 100)
  })

  // 5. Super Admin CRUD Rules
  await t.test('5. Super Admin CRUD allowed for active Super Admin, denied for member and inactive Super Admin', async () => {
    await setDoc(doc(adminClient.db, 'divisions', 'camera'), { name: 'Camera', order: 1, isActive: true })
    await setDoc(doc(adminClient.db, 'levels', 'kids'), { name: 'Kids', order: 1, isActive: true })
    await updateDoc(doc(adminClient.db, 'users', activeMember.uid), {
      levelIds: ['kids', 'teens', 'youth'],
      divisionIds: ['camera', 'directing'],
    })

    await expectPermissionDenied(
      setDoc(doc(memberClient.db, 'divisions', 'hacked'), { name: 'Hacked' }),
      'member write divisions',
    )
    await expectPermissionDenied(
      setDoc(doc(inactiveAdminClient.db, 'divisions', 'inactive-write'), { name: 'Nope' }),
      'inactive Super Admin write divisions',
    )
  })
})
