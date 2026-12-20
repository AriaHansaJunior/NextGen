import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assertSuperAdmin,
  canDeleteDivision,
  canDeleteLevel,
  normalizeContentPublication,
  validateUserAdminUpdate,
} from '../src/services/admin/admin.js'

const superAdmin = { uid: 'admin-1', role: 'super_admin', status: 'active' }
const regularMember = { uid: 'mem-1', role: 'member', status: 'active' }
const inactiveAdmin = { uid: 'admin-2', role: 'super_admin', status: 'inactive' }
const targetMember = { uid: 'mem-2', role: 'member', status: 'active', levelIds: ['Kids'], divisionIds: ['Camera'] }

test('assertSuperAdmin allows active Super Admin and rejects member or inactive admin', () => {
  assert.doesNotThrow(() => assertSuperAdmin(superAdmin))
  assert.throws(() => assertSuperAdmin(regularMember), { code: 'admin/forbidden' })
  assert.throws(() => assertSuperAdmin(inactiveAdmin), { code: 'admin/forbidden' })
  assert.throws(() => assertSuperAdmin(null), { code: 'admin/forbidden' })
})

test('validateUserAdminUpdate supports multi-level and multi-division updates by Super Admin', () => {
  const res = validateUserAdminUpdate({
    actorProfile: superAdmin,
    targetUser: targetMember,
    updates: {
      role: 'member',
      status: 'active',
      levelIds: ['Kids', 'Teens', 'Youth', 'Kids'],
      divisionIds: ['Camera', 'Titling', 'Camera'],
    },
  })
  assert.equal(res.ok, true)
  assert.deepEqual(res.sanitized.levelIds, ['Kids', 'Teens', 'Youth'])
  assert.deepEqual(res.sanitized.divisionIds, ['Camera', 'Titling'])
})

test('validateUserAdminUpdate rejects member escalation, UID change, and self-lockout', () => {
  assert.equal(
    validateUserAdminUpdate({ actorProfile: regularMember, targetUser: regularMember, updates: { role: 'super_admin' } }).code,
    'forbidden',
  )
  assert.equal(
    validateUserAdminUpdate({ actorProfile: superAdmin, targetUser: targetMember, updates: { uid: 'other-uid' } }).code,
    'immutable-uid',
  )
  assert.equal(
    validateUserAdminUpdate({ actorProfile: superAdmin, targetUser: superAdmin, updates: { status: 'inactive' } }).code,
    'self-lockout',
  )
  assert.equal(
    validateUserAdminUpdate({ actorProfile: superAdmin, targetUser: superAdmin, updates: { role: 'member' } }).code,
    'self-lockout',
  )
  assert.equal(
    validateUserAdminUpdate({ actorProfile: superAdmin, targetUser: targetMember, updates: { role: 'owner' } }).code,
    'invalid-role',
  )
})

test('canDeleteDivision and canDeleteLevel block deleting referenced entities', () => {
  assert.equal(
    canDeleteDivision({ divisionName: 'Camera', users: [targetMember], materials: [] }).code,
    'in-use-users',
  )
  assert.equal(
    canDeleteDivision({ divisionName: 'Audio', users: [targetMember], materials: [{ Division: 'Audio' }] }).code,
    'in-use-materials',
  )
  assert.equal(
    canDeleteDivision({ divisionName: 'Lighting', users: [targetMember], materials: [] }).ok,
    true,
  )

  assert.equal(
    canDeleteLevel({ levelName: 'Kids', users: [targetMember], guides: [] }).code,
    'in-use-users',
  )
  assert.equal(
    canDeleteLevel({ levelName: 'Youth', users: [targetMember], guides: [{ Title: 'Youth' }] }).code,
    'in-use-guides',
  )
  assert.equal(
    canDeleteLevel({ levelName: 'Special', users: [targetMember], guides: [] }).ok,
    true,
  )
})

test('normalizeContentPublication enforces explicit isPublished and internal SOP default', () => {
  assert.equal(normalizeContentPublication({ Title: 'Draft SOP', Status: 'Draft' }, 'procedures').isPublished, false)
  assert.equal(normalizeContentPublication({ Title: 'Draft SOP', Status: 'Draft' }, 'procedures').audience, 'internal')
  assert.equal(normalizeContentPublication({ Title: 'Public SOP', Status: 'Published', Audience: 'external' }, 'procedures').audience, 'external')
  assert.equal(normalizeContentPublication({ Title: 'Public SOP', Status: 'Published', Audience: 'external' }, 'procedures').isPublished, true)
})
