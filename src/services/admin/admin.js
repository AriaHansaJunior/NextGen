/**
 * NextGen — Super Admin Management & Validation Service (S8)
 *
 * Centralizes Super Admin authorization guards, multi-level & multi-division
 * membership validation, referential-integrity delete checks for divisions/levels,
 * publication normalization, and Firestore CRUD helpers.
 *
 * Security note: Client-side checks complement `firestore.rules` (`isSuperAdmin()`).
 * Firebase Admin credentials are NEVER stored or used in frontend code.
 */

import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { getFirebaseFirestore } from '../firebase/app.js'
import { COLLECTIONS, USER_ROLES, USER_STATUS } from '../firebase/firestore.js'
import { isAuthorizedForAdmin } from '../firebase/internal.js'

const VALID_ROLES = new Set([USER_ROLES.unassigned, USER_ROLES.member, USER_ROLES.superAdmin, 'unassigned', 'member', 'super admin'])
const VALID_STATUSES = new Set([USER_STATUS.active, USER_STATUS.inactive, 'active', 'pending', 'deactivated'])

export function assertSuperAdmin(actorProfile) {
  if (!isAuthorizedForAdmin(actorProfile)) {
    const err = new Error('Super Admin authorization is required for this operation.')
    err.code = 'admin/forbidden'
    throw err
  }
}

export function normalizeStringArray(value) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.map(v => String(v ?? '').trim()).filter(Boolean))]
}

/**
 * Validate Super Admin updates to a user's profile, role, status, and
 * many-to-many memberships (`levelIds[]` & `divisionIds[]`).
 */
export function validateUserAdminUpdate({ actorProfile, targetUser, updates = {} }) {
  if (!isAuthorizedForAdmin(actorProfile)) {
    return { ok: false, code: 'forbidden', message: 'Only an active Super Admin can manage accounts.' }
  }
  if (!targetUser) {
    return { ok: false, code: 'not-found', message: 'Target user account was not found.' }
  }

  const actorId = actorProfile.uid ?? actorProfile.id
  const targetId = targetUser.uid ?? targetUser.id

  if (updates.uid !== undefined && updates.uid !== targetUser.uid) {
    return { ok: false, code: 'immutable-uid', message: 'Firebase Authentication UID cannot be modified.' }
  }

  const nextRole = String(updates.role ?? updates.Role ?? targetUser.role ?? targetUser.Role ?? 'unassigned').toLowerCase()
  if (!VALID_ROLES.has(nextRole)) {
    return { ok: false, code: 'invalid-role', message: 'Unsupported role value.' }
  }

  const nextStatus = String(updates.status ?? updates.Status ?? targetUser.status ?? targetUser.Status ?? 'active').toLowerCase()
  if (!VALID_STATUSES.has(nextStatus)) {
    return { ok: false, code: 'invalid-status', message: 'Unsupported account status.' }
  }

  if (actorId === targetId) {
    const stillAdmin = nextRole === USER_ROLES.superAdmin || nextRole === 'super admin'
    const stillActive = nextStatus === USER_STATUS.active
    if (!stillAdmin || !stillActive) {
      return {
        ok: false,
        code: 'self-lockout',
        message: 'You cannot deactivate or demote your own active Super Admin account.',
      }
    }
  }

  const levelIds = updates.levelIds !== undefined
    ? normalizeStringArray(updates.levelIds)
    : normalizeStringArray(updates['Service levels'] ?? targetUser.levelIds ?? targetUser['Service levels'])

  const divisionIds = updates.divisionIds !== undefined
    ? normalizeStringArray(updates.divisionIds)
    : normalizeStringArray(updates.Divisions ?? targetUser.divisionIds ?? targetUser.Divisions)

  return {
    ok: true,
    sanitized: {
      role: nextRole,
      status: nextStatus,
      levelIds,
      divisionIds,
    },
  }
}

/**
 * Prevent deleting a division that is still referenced by users or learning materials.
 */
export function canDeleteDivision({ divisionName, divisionId, users = [], materials = [] }) {
  const keys = new Set([divisionName, divisionId].filter(Boolean).map(v => String(v).toLowerCase()))
  const usedByUsers = users.some(u => {
    const list = normalizeStringArray(u.divisionIds ?? u.Divisions)
    return list.some(d => keys.has(d.toLowerCase()))
  })
  if (usedByUsers) {
    return { ok: false, code: 'in-use-users', message: 'Cannot delete this division because one or more members are assigned to it. Deactivate it instead.' }
  }
  const usedByMaterials = materials.some(m => keys.has(String(m.Division ?? m.divisionId ?? '').toLowerCase()))
  if (usedByMaterials) {
    return { ok: false, code: 'in-use-materials', message: 'Cannot delete this division because learning materials reference it. Deactivate it instead.' }
  }
  return { ok: true }
}

/**
 * Prevent deleting a service level that is still referenced by users or service guides.
 */
export function canDeleteLevel({ levelName, levelId, users = [], guides = [] }) {
  const keys = new Set([levelName, levelId].filter(Boolean).map(v => String(v).toLowerCase()))
  const usedByUsers = users.some(u => {
    const list = normalizeStringArray(u.levelIds ?? u['Service levels'])
    return list.some(l => keys.has(l.toLowerCase()))
  })
  if (usedByUsers) {
    return { ok: false, code: 'in-use-users', message: 'Cannot delete this level because one or more members belong to it. Deactivate it instead.' }
  }
  const usedByGuides = guides.some(g => keys.has(String(g.Title ?? g.category ?? '').toLowerCase()))
  if (usedByGuides) {
    return { ok: false, code: 'in-use-guides', message: 'Cannot delete this level because a service guide references it. Deactivate it instead.' }
  }
  return { ok: true }
}

/**
 * Ensure `isPublished` strictly reflects explicit publication status and that
 * internal SOPs never default to external/public audience.
 */
export function normalizeContentPublication(record, contentType = 'general') {
  const statusStr = String(record.Status ?? '').toLowerCase()
  const isPublished = record.isPublished === true || statusStr === 'published' || statusStr === 'upcoming' || statusStr === 'completed'
  const out = { ...record, isPublished }
  if (contentType === 'procedures' || contentType === 'sops') {
    const rawAudience = String(record.audience ?? record.Audience ?? 'internal').toLowerCase()
    out.audience = rawAudience === 'external' ? 'external' : 'internal'
    out.isPublished = statusStr === 'published'
  }
  return out
}

export async function updateUserMembershipFirestore({ actorProfile, targetUser, updates }) {
  assertSuperAdmin(actorProfile)
  const db = getFirebaseFirestore()
  if (!db) throw new Error('Firebase is not configured.')

  const check = validateUserAdminUpdate({ actorProfile, targetUser, updates })
  if (!check.ok) {
    const err = new Error(check.message)
    err.code = check.code
    throw err
  }

  const uid = targetUser.uid ?? targetUser.id
  await updateDoc(doc(db, COLLECTIONS.users, uid), {
    role: check.sanitized.role,
    status: check.sanitized.status,
    levelIds: check.sanitized.levelIds,
    divisionIds: check.sanitized.divisionIds,
    updatedAt: serverTimestamp(),
  })

  return check.sanitized
}

export const ADMIN_COLLECTION_MAP = Object.freeze({
  users: COLLECTIONS.users,
  roles: COLLECTIONS.users,
  crew: COLLECTIONS.crewMembers,
  positions: COLLECTIONS.positions,
  divisions: COLLECTIONS.divisions,
  levels: COLLECTIONS.levels,
  services: COLLECTIONS.services,
  'song-library': COLLECTIONS.songLibrary,
  structure: COLLECTIONS.orgStructure,
  content: COLLECTIONS.externalRequestsInfo,
  sermons: COLLECTIONS.sermons,
  events: COLLECTIONS.schedulesEvents,
  projects: COLLECTIONS.projects,
  songs: COLLECTIONS.songLists,
  guides: COLLECTIONS.serviceGuides,
  guidelines: COLLECTIONS.positionGuidelines,
  sessions: COLLECTIONS.attendanceSessions,
  procedures: COLLECTIONS.sops,
  materials: COLLECTIONS.learningMaterials,
  quizzes: COLLECTIONS.quizzes,
})

export async function saveAdminDocumentFirestore({ actorProfile, collectionName, docId, data }) {
  assertSuperAdmin(actorProfile)
  const db = getFirebaseFirestore()
  if (!db) throw new Error('Firebase is not configured.')

  const ref = doc(db, collectionName, docId)
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true })
  return { id: docId, ...data }
}

export async function deleteAdminDocumentFirestore({ actorProfile, collectionName, docId }) {
  assertSuperAdmin(actorProfile)
  const db = getFirebaseFirestore()
  if (!db) throw new Error('Firebase is not configured.')

  await deleteDoc(doc(db, collectionName, docId))
  return { id: docId, deleted: true }
}
