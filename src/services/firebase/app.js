/**
 * NextGen — Modular Firebase App, Auth & Firestore Initialization
 *
 * Safe lazy initialization:
 * - Does not crash the app when `.env` / Firebase credentials are missing.
 * - Connects to Local Emulator Suite ONLY in development mode when explicitly
 *   enabled (`VITE_USE_FIREBASE_EMULATOR=true`).
 */

import { getApp, getApps, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import {
  emulatorConfig,
  firebaseConfig,
  getMissingFirebaseEnvKeys,
  isFirebaseConfigured,
  shouldUseFirebaseEmulator,
} from './config.js'

let authInstance = null
let firestoreInstance = null
let authEmulatorConnected = false
let firestoreEmulatorConnected = false

export function createFirebaseUnavailableError(context = 'Firebase') {
  const missing = getMissingFirebaseEnvKeys()
  const detail = missing.length
    ? `Missing environment variable(s): ${missing.join(', ')}. Copy .env.example to .env and fill in your Firebase project values.`
    : 'Firebase initialization is not available.'
  const error = new Error(`${context} is not configured. ${detail}`)
  error.code = 'nextgen/firebase-not-configured'
  return error
}

export function getFirebaseApp() {
  if (!isFirebaseConfigured()) return null
  if (getApps().length > 0) return getApp()
  return initializeApp(firebaseConfig)
}

export function getFirebaseAuth() {
  if (authInstance) return authInstance
  const app = getFirebaseApp()
  if (!app) return null

  const auth = getAuth(app)
  if (shouldUseFirebaseEmulator() && !authEmulatorConnected) {
    connectAuthEmulator(auth, emulatorConfig.auth.url, { disableWarnings: true })
    authEmulatorConnected = true
  }

  authInstance = auth
  return authInstance
}

export function getFirebaseFirestore() {
  if (firestoreInstance) return firestoreInstance
  const app = getFirebaseApp()
  if (!app) return null

  const db = getFirestore(app)
  if (shouldUseFirebaseEmulator() && !firestoreEmulatorConnected) {
    connectFirestoreEmulator(db, emulatorConfig.firestore.host, emulatorConfig.firestore.port)
    firestoreEmulatorConnected = true
  }

  firestoreInstance = db
  return firestoreInstance
}

export function getFirebaseStatus() {
  return {
    configured: isFirebaseConfigured(),
    missingEnvKeys: getMissingFirebaseEnvKeys(),
    usingEmulator: shouldUseFirebaseEmulator(),
    authEmulatorUrl: shouldUseFirebaseEmulator() ? emulatorConfig.auth.url : null,
    firestoreEmulatorHost: shouldUseFirebaseEmulator()
      ? `${emulatorConfig.firestore.host}:${emulatorConfig.firestore.port}`
      : null,
  }
}
