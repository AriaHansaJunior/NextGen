import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveRouteAccess } from '../src/services/firebase/internal.js'

const member = { uid: 'u1', role: 'member', status: 'active' }
const superAdmin = { uid: 'u2', role: 'super_admin', status: 'active' }
const unassigned = { uid: 'u3', role: 'unassigned', status: 'active' }
const inactiveMember = { uid: 'u4', role: 'member', status: 'inactive' }
const inactiveAdmin = { uid: 'u5', role: 'super_admin', status: 'inactive' }

test('Member cannot break into /admin/* URLs and is redirected to /member/overview', () => {
  for (const adminPath of ['/admin/overview', '/admin/users', '/admin/roles', '/admin/divisions', '/admin/guidelines', '/admin/sessions']) {
    const res = resolveRouteAccess(adminPath, member)
    assert.equal(res.allowed, false, `${adminPath} must be blocked for member`)
    assert.equal(res.redirect, '/member/overview')
    assert.equal(res.reason, 'member-cannot-access-admin')
  }
  assert.equal(resolveRouteAccess('/member/overview', member).allowed, true)
  assert.equal(resolveRouteAccess('/member/service-guide', member).allowed, true)
  assert.equal(resolveRouteAccess('/member/schedule', member).allowed, true)
  assert.equal(resolveRouteAccess('/member/attendance', member).allowed, true)
})

test('Super Admin cannot break into /member/* URLs and is redirected to /admin/overview', () => {
  for (const memberPath of ['/member/overview', '/member/home', '/member/attendance', '/member/learning', '/member/service-guide']) {
    const res = resolveRouteAccess(memberPath, superAdmin)
    assert.equal(res.allowed, false, `${memberPath} must be blocked for super_admin`)
    assert.equal(res.redirect, '/admin/overview')
    assert.equal(res.reason, 'admin-cannot-access-member')
  }
  assert.equal(resolveRouteAccess('/admin/overview', superAdmin).allowed, true)
  assert.equal(resolveRouteAccess('/admin/guidelines', superAdmin).allowed, true)
  assert.equal(resolveRouteAccess('/admin/users', superAdmin).allowed, true)
})

test('Unauthenticated, unassigned, and inactive users cannot break into /member/* or /admin/*', () => {
  assert.equal(resolveRouteAccess('/member/overview', null).redirect, '/login')
  assert.equal(resolveRouteAccess('/admin/overview', null).redirect, '/login')

  assert.equal(resolveRouteAccess('/member/overview', unassigned).redirect, '/pending')
  assert.equal(resolveRouteAccess('/admin/overview', unassigned).redirect, '/pending')

  assert.equal(resolveRouteAccess('/member/overview', inactiveMember).redirect, '/login')
  assert.equal(resolveRouteAccess('/admin/overview', inactiveAdmin).redirect, '/login')
})

test('Public routes (including About division/position detail) remain accessible and logged-in users bounce from /login & /signup', () => {
  assert.equal(resolveRouteAccess('/', null).allowed, true)
  assert.equal(resolveRouteAccess('/public/home', null).allowed, true)
  assert.equal(resolveRouteAccess('/public/about', null).allowed, true)
  assert.equal(resolveRouteAccess('/public/about/divisions/live-production', null).allowed, true)
  assert.equal(resolveRouteAccess('/public/about/positions/camera-director', null).allowed, true)
  assert.equal(resolveRouteAccess('/about', null).allowed, true)
  assert.equal(resolveRouteAccess('/', member).allowed, true)
  assert.equal(resolveRouteAccess('/', superAdmin).allowed, true)

  assert.equal(resolveRouteAccess('/login', member).redirect, '/member/overview')
  assert.equal(resolveRouteAccess('/signup', superAdmin).redirect, '/admin/overview')
  assert.equal(resolveRouteAccess('/login', unassigned).redirect, '/pending')
})
