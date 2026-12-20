/**
 * NextGen — Firebase Authentication Foundation Service
 *
 * Provides Email/Password and Google Sign-In helpers plus auth state
 * observation. Authorization (roles, service levels, account deactivation)
 * is enforced separately via Firestore user profile & Security Rules.
 */

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { createFirebaseUnavailableError, getFirebaseAuth } from './app.js'

const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

function requireAuth() {
  const auth = getFirebaseAuth()
  if (!auth) {
    throw createFirebaseUnavailableError('Firebase Authentication')
  }
  return auth
}

export function getCurrentUser() {
  const auth = getFirebaseAuth()
  return auth ? auth.currentUser : null
}

/**
 * Register a new user with Email & Password.
 * Account becomes active in Firebase Auth immediately, while internal access
 * remains locked (`role: 'unassigned'`) until assigned by a Super Admin.
 */
export async function registerWithEmail({ name = '', email, password }) {
  const auth = requireAuth()
  const credential = await createUserWithEmailAndPassword(auth, String(email).trim(), password)
  const displayName = String(name).trim()
  if (displayName) {
    await updateProfile(credential.user, { displayName })
  }
  return credential.user
}

export async function loginWithEmail({ email, password }) {
  const auth = requireAuth()
  const credential = await signInWithEmailAndPassword(auth, String(email).trim(), password)
  return credential.user
}

export async function loginWithGoogle() {
  const auth = requireAuth()
  const credential = await signInWithPopup(auth, googleProvider)
  return credential.user
}

export async function logoutUser() {
  const auth = requireAuth()
  await signOut(auth)
}

/**
 * Observe Firebase Authentication state changes.
 * If Firebase is not configured, invokes `callback(null, error)` once
 * and returns a safe no-op unsubscribe function without crashing.
 */
export function observeAuthState(callback) {
  const auth = getFirebaseAuth()
  if (!auth) {
    callback(null, createFirebaseUnavailableError('Firebase Authentication'))
    return () => {}
  }
  return onAuthStateChanged(auth, user => callback(user, null))
}
