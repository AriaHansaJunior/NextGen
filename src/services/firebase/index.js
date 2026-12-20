export {
  emulatorConfig,
  firebaseConfig,
  getMissingFirebaseEnvKeys,
  isFirebaseConfigured,
  shouldUseFirebaseEmulator,
} from './config.js'

export {
  createFirebaseUnavailableError,
  getFirebaseApp,
  getFirebaseAuth,
  getFirebaseFirestore,
  getFirebaseStatus,
} from './app.js'

export {
  getCurrentUser,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  observeAuthState,
  registerWithEmail,
} from './auth.js'

export {
  COLLECTIONS,
  USER_ROLES,
  USER_STATUS,
  attendanceRecordPath,
  createInitialUserProfile,
  getUserProfile,
  quizAttemptId,
  requireFirestore,
} from './firestore.js'
