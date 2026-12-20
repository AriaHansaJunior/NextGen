import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveRouteAccess } from '../src/services/firebase/internal.js'

const member = { uid: 'u1', role: 'member', status: 'active' }
const superAdmin = { uid: 'u2', role: 'super_admin', status: 'active' }
const unassigned = { uid: 'u3', role: 'unassigned', status: 'active' }
const inactiveMember = { uid: 'u4', role: 'member', status: 'inactive' }
const inactiveAdmin = { uid: 'u5', role: 'super_admin', status: 'inactive' }

test('Member cannot break into /admin/* URLs and is redirected to /member/home', () => {
  for (const adminPath of ['/admin/overview', '/admin/users', '/admin/roles', '/admin/divisions', '/admin/sessions']) {
    const res = resolveRouteAccess(adminPath, member)
    assert.equal(res.allowed, false, `${adminPath} must be blocked for member`)
    assert.equal(res.redirect, '/member/home')
    assert.equal(res.reason, 'member-cannot-access-admin')
  }
  assert.equal(resolveRouteAccess('/member/home', member).allowed, true)
  assert.equal(resolveRouteAccess('/member/attendance', member).allowed, true)
})

test('Super Admin cannot break into /member/* URLs and is redirected to /admin/overview', () => {
  for (const memberPath of ['/member/home', '/member/attendance', '/member/learning', '/member/guide']) {
    const res = resolveRouteAccess(memberPath, superAdmin)
    assert.equal(res.allowed, false, `${memberPath} must be blocked for super_admin`)
    assert.equal(res.redirect, '/admin/overview')
    assert.equal(res.reason, 'admin-cannot-access-member')
  }
  assert.equal(resolveRouteAccess('/admin/overview', superAdmin).allowed, true)
  assert.equal(resolveRouteAccess('/admin/users', superAdmin).allowed, true)
})

test('Unauthenticated, unassigned, and inactive users cannot break into /member/* or /admin/*', () => {
  assert.equal(resolveRouteAccess('/member/home', null).redirect, '/login')
  assert.equal(resolveRouteAccess('/admin/overview', null).redirect, '/login')

  assert.equal(resolveRouteAccess('/member/home', unassigned).redirect, '/pending')
  assert.equal(resolveRouteAccess('/admin/overview', unassigned).redirect, '/pending')

  assert.equal(resolveRouteAccess('/member/home', inactiveMember).redirect, '/login')
  assert.equal(resolveRouteAccess('/admin/overview', inactiveAdmin).redirect, '/login')
})

test('Public routes remain accessible to all users and logged-in users bounce from /login & /signup', () => {
  assert.equal(resolveRouteAccess('/', null).allowed, true)
  assert.equal(resolveRouteAccess('/about', null).allowed, true)
  assert.equal(resolveRouteAccess('/', member).allowed, true)
  assert.equal(resolveRouteAccess('/', superAdmin).allowed, true)

  assert.equal(resolveRouteAccess('/login', member).redirect, '/member/home')
  assert.equal(resolveRouteAccess('/signup', superAdmin).redirect, '/admin/overview')
  assert.equal(resolveRouteAccess('/login', unassigned).redirect, '/pending')
})
