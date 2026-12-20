/**
 * NextGen — Centralized Firebase Environment Configuration
 *
 * Reads Vite environment variables (`VITE_*`). Never hardcodes real
 * credentials or throws at module import time when `.env` is missing.
 */

const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
]

const env = import.meta.env ?? {}

export const firebaseConfig = {
  apiKey: String(env.VITE_FIREBASE_API_KEY ?? '').trim(),
  authDomain: String(env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim(),
  projectId: String(env.VITE_FIREBASE_PROJECT_ID ?? '').trim(),
  storageBucket: String(env.VITE_FIREBASE_STORAGE_BUCKET ?? '').trim(),
  messagingSenderId: String(env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim(),
  appId: String(env.VITE_FIREBASE_APP_ID ?? '').trim(),
}

export function getMissingFirebaseEnvKeys() {
  return REQUIRED_ENV_KEYS.filter(key => !String(env[key] ?? '').trim())
}

export function isFirebaseConfigured() {
  return getMissingFirebaseEnvKeys().length === 0
}

/**
 * Emulator is strictly gated to development mode (`import.meta.env.DEV`)
 * AND explicit `VITE_USE_FIREBASE_EMULATOR=true` so production builds
 * can never accidentally connect to a local emulator.
 */
export function shouldUseFirebaseEmulator() {
  return Boolean(env.DEV) && String(env.VITE_USE_FIREBASE_EMULATOR ?? '').toLowerCase() === 'true'
}

export function parseEmulatorHost(rawHost, fallbackHost, fallbackPort) {
  const value = String(rawHost ?? '').trim()
  if (!value) return { host: fallbackHost, port: fallbackPort }

  const sanitized = value.replace(/^https?:\/\//i, '')
  const [host, portStr] = sanitized.split(':')
  const port = Number(portStr)
  return {
    host: host || fallbackHost,
    port: Number.isInteger(port) && port > 0 ? port : fallbackPort,
  }
}

export const emulatorConfig = {
  auth: (() => {
    const { host, port } = parseEmulatorHost(env.VITE_FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1', 9099)
    return { host, port, url: `http://${host}:${port}` }
  })(),
  firestore: parseEmulatorHost(env.VITE_FIREBASE_FIRESTORE_EMULATOR_HOST, '127.0.0.1', 8080),
}
