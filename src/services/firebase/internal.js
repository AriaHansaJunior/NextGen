/**
 * NextGen — Internal Dashboard Data & Authorization Helper Service (S5)
 *
 * Reuses S3 Firebase modules (`app.js`, `firestore.js`) without duplicating
 * Firebase initialization. Frontend authorization checks here complement —
 * and do NOT replace — `firestore.rules`.
 */

import { collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { getFirebaseFirestore } from './app.js'
import { COLLECTIONS, USER_ROLES, USER_STATUS } from './firestore.js'

/**
 * Determine whether a Firestore user profile (or demo profile) may access
 * protected internal routes. Strictly rejects `unassigned` and inactive users.
 */
export function isAuthorizedForInternal(profile) {
  if (!profile) return false
  const role = String(profile.role ?? profile.Role ?? '').toLowerCase()
  const status = String(profile.status ?? profile.Status ?? '').toLowerCase()
  const isActive = status === USER_STATUS.active
  const hasInternalRole =
    role === USER_ROLES.member ||
    role === USER_ROLES.superAdmin ||
    role === 'super admin'
  return isActive && hasInternalRole
}

export function isAuthorizedForAdmin(profile) {
  if (!isAuthorizedForInternal(profile)) return false
  const role = String(profile.role ?? profile.Role ?? '').toLowerCase()
  return role === USER_ROLES.superAdmin || role === 'super admin'
}

export function isStrictMemberOnly(profile) {
  if (!isAuthorizedForInternal(profile)) return false
  return !isAuthorizedForAdmin(profile)
}

/**
 * Strict route access resolver preventing URL manipulation / role crossing:
 * - Unauthenticated or inactive users cannot access `/member/*` or `/admin/*`.
 * - Unassigned users are locked to `/pending` when attempting protected routes.
 * - Active `member` CANNOT access `/admin/*` (redirected to `/member/home`).
 * - Active `super_admin` CANNOT access `/member/*` (redirected to `/admin/overview`).
 */
export function resolveRouteAccess(path, profile) {
  const cleanPath = String(path || '/').split('?')[0] || '/'
  const [, area] = cleanPath.split('/')
  const status = String(profile?.status ?? profile?.Status ?? '').toLowerCase()
  const isInactive = Boolean(profile) && (status === USER_STATUS.inactive || status === 'deactivated')

  if (area === 'member') {
    if (!profile || isInactive) return { allowed: false, redirect: '/login', reason: 'unauthenticated-or-inactive' }
    if (!isAuthorizedForInternal(profile)) return { allowed: false, redirect: '/pending', reason: 'unassigned' }
    if (isAuthorizedForAdmin(profile)) return { allowed: false, redirect: '/admin/overview', reason: 'admin-cannot-access-member' }
    return { allowed: true, redirect: null, reason: 'ok' }
  }

  if (area === 'admin') {
    if (!profile || isInactive) return { allowed: false, redirect: '/login', reason: 'unauthenticated-or-inactive' }
    if (!isAuthorizedForInternal(profile)) return { allowed: false, redirect: '/pending', reason: 'unassigned' }
    if (!isAuthorizedForAdmin(profile)) return { allowed: false, redirect: '/member/overview', reason: 'member-cannot-access-admin' }
    return { allowed: true, redirect: null, reason: 'ok' }
  }

  if (cleanPath === '/login' || cleanPath === '/signup') {
    if (profile && !isInactive) {
      if (isAuthorizedForAdmin(profile)) return { allowed: false, redirect: '/admin/overview', reason: 'already-logged-in-admin' }
      if (isAuthorizedForInternal(profile)) return { allowed: false, redirect: '/member/overview', reason: 'already-logged-in-member' }
      return { allowed: false, redirect: '/pending', reason: 'already-logged-in-pending' }
    }
  }

  return { allowed: true, redirect: null, reason: 'public' }
}

export async function fetchInternalData(profile) {
  if (!isAuthorizedForInternal(profile)) {
    return {
      source: 'unauthorized',
      reason: 'User is not authorized for internal content',
      data: null,
    }
  }

  const db = getFirebaseFirestore()
  if (!db) {
    return {
      source: 'fallback',
      reason: 'Firebase is not configured',
      data: null,
    }
  }

  try {
    const [
      orgSnap,
      homeSnap,
      guidesSnap,
      songsSnap,
      eventsSnap,
      projectsSnap,
      sopsSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, COLLECTIONS.orgStructure), orderBy('order', 'asc'))),
      getDocs(query(collection(db, COLLECTIONS.internalHomeContent), where('isPublished', '==', true))),
      getDocs(collection(db, COLLECTIONS.serviceGuides)),
      getDocs(collection(db, COLLECTIONS.songLists)),
      getDocs(query(collection(db, COLLECTIONS.schedulesEvents), orderBy('startDate', 'asc'))),
      getDocs(collection(db, COLLECTIONS.projects)),
      getDocs(
        query(
          collection(db, COLLECTIONS.sops),
          where('audience', '==', 'internal'),
          where('isPublished', '==', true),
          orderBy('order', 'asc'),
        ),
      ),
    ])

    return {
      source: 'firebase',
      reason: null,
      data: {
        orgStructure: orgSnap.docs.filter(d => d.data().isActive !== false).map(d => ({ id: d.id, ...d.data() })),
        homeContent: homeSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        serviceGuides: guidesSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        songLists: songsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        events: eventsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        projects: projectsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        internalSops: sopsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      },
    }
  } catch (err) {
    console.warn('[NextGen Internal] Falling back to local seed data:', err?.message || err)
    return {
      source: 'fallback',
      reason: err?.message || 'Firestore read failed',
      data: null,
    }
  }
}
