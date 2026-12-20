import test from 'node:test'
import assert from 'node:assert/strict'
import {
  aggregateAnnualLeaderboard,
  gradeQuizSubmission,
  stripAnswerKeysFromQuestions,
  validateSingleAttempt,
} from '../src/services/learning/scoring.js'

const activeMember = { uid: 'u-alex', role: 'member', status: 'active', displayName: 'Alex Morgan' }

test('stripAnswerKeysFromQuestions removes all answer key fields before client delivery', () => {
  const safe = stripAnswerKeysFromQuestions([
    { id: 'q1', prompt: 'What is white balance?', options: ['A', 'B', 'C'], correctOptionIndex: 2, answerKey: 2, correctAnswer: 'B' },
  ])
  assert.equal(safe.length, 1)
  assert.equal(safe[0].prompt, 'What is white balance?')
  assert.equal('correctOptionIndex' in safe[0], false)
  assert.equal('answerKey' in safe[0], false)
  assert.equal('correctAnswer' in safe[0], false)
})

test('gradeQuizSubmission computes 100%, partial, 0%, and weighted scores accurately', () => {
  const keys = [
    { id: 'q1', correctOptionIndex: 2, points: 1 },
    { id: 'q2', correctOptionIndex: 1, points: 1 },
  ]
  assert.deepEqual(
    gradeQuizSubmission({ answerKeys: keys, submittedAnswers: { q1: 2, q2: 1 } }),
    { correctCount: 2, totalQuestions: 2, earnedPoints: 2, maxPoints: 2, score: 100 },
  )
  assert.deepEqual(
    gradeQuizSubmission({ answerKeys: keys, submittedAnswers: { q1: 2, q2: 3 } }),
    { correctCount: 1, totalQuestions: 2, earnedPoints: 1, maxPoints: 2, score: 50 },
  )
  assert.deepEqual(
    gradeQuizSubmission({ answerKeys: keys, submittedAnswers: {} }),
    { correctCount: 0, totalQuestions: 2, earnedPoints: 0, maxPoints: 2, score: 0 },
  )

  const weighted = gradeQuizSubmission({
    answerKeys: [
      { id: 'q1', correctOptionIndex: 1, points: 3 },
      { id: 'q2', correctOptionIndex: 2, points: 1 },
    ],
    submittedAnswers: { q1: 1, q2: 3 },
  })
  assert.equal(weighted.score, 75)
})

test('validateSingleAttempt enforces active internal membership and rejects second attempts', () => {
  const ok = validateSingleAttempt({ quizId: 'quiz-1', userProfile: activeMember, existingAttempt: null })
  assert.equal(ok.ok, true)
  assert.equal(ok.attemptId, 'quiz-1_u-alex')

  assert.equal(
    validateSingleAttempt({ quizId: 'quiz-1', userProfile: activeMember, existingAttempt: { score: 80 } }).code,
    'already-attempted',
  )
  assert.equal(
    validateSingleAttempt({ quizId: 'quiz-1', userProfile: null, existingAttempt: null }).code,
    'unauthenticated',
  )
  assert.equal(
    validateSingleAttempt({ quizId: 'quiz-1', userProfile: { uid: 'u2', role: 'unassigned', status: 'active' }, existingAttempt: null }).code,
    'unauthorized',
  )
  assert.equal(
    validateSingleAttempt({ quizId: 'quiz-1', userProfile: { uid: 'u3', role: 'member', status: 'inactive' }, existingAttempt: null }).code,
    'unauthorized',
  )
})

test('aggregateAnnualLeaderboard separates calendar years, ranks accurately, and excludes inactive users', () => {
  const divisionsList = [{ name: 'Camera' }, { name: 'Titling' }, { name: 'Audio' }]
  const usersById = {
    u1: { id: 'u1', Name: 'Jordan Lee', Status: 'Active' },
    u2: { id: 'u2', Name: 'Casey Rivera', Status: 'Active' },
    u3: { id: 'u3', Name: 'Inactive User', Status: 'Deactivated' },
  }
  const attempts = [
    { user: 'u1', division: 'Camera', type: 'pre_test', score: 90, year: 2026 },
    { user: 'u1', division: 'Titling', type: 'post_test', score: 50, year: 2026 },
    { user: 'u2', division: 'Audio', type: 'post_test', score: 100, year: 2026 },
    { user: 'u3', division: 'Camera', type: 'post_test', score: 100, year: 2026 },
    { user: 'u2', division: 'Audio', type: 'pre_test', score: 95, year: 2025 },
  ]

  const rank2026 = aggregateAnnualLeaderboard({ attempts, usersById, divisionsList, year: 2026 })
  assert.equal(rank2026.length, 2)
  assert.equal(rank2026[0].userId, 'u1')
  assert.equal(rank2026[0].totalScore, 140)
  assert.equal(rank2026[0].divisionScores.Camera, 90)
  assert.equal(rank2026[0].divisionScores.Titling, 50)
  assert.equal(rank2026[1].userId, 'u2')
  assert.equal(rank2026[1].totalScore, 100)

  const rank2025 = aggregateAnnualLeaderboard({ attempts, usersById, divisionsList, year: 2025 })
  assert.equal(rank2025.length, 1)
  assert.equal(rank2025[0].userId, 'u2')
  assert.equal(rank2025[0].totalScore, 95)

  const rank2027 = aggregateAnnualLeaderboard({ attempts, usersById, divisionsList, year: 2027 })
  assert.equal(rank2027.length, 0)
})
