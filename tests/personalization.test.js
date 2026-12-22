import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getAllProjects,
  getAllWeeklySchedules,
  getAllWeeklySongs,
  getGuidelinesForUser,
  getPersonalActiveProjects,
  getPersonalUpcomingSchedules,
} from '../src/services/member/personalization.js'

const monthWeeks = [
  { week: 1, label: 'Week 1', saturday: '05-12-2026', sunday: '06-12-2026', saturdayIso: '2026-12-05', sundayIso: '2026-12-06' },
  { week: 2, label: 'Week 2', saturday: '12-12-2026', sunday: '13-12-2026', saturdayIso: '2026-12-12', sundayIso: '2026-12-13' },
]

const services = [
  { Name: 'Cornerstone', Day: 'Saturday', Status: 'Active' },
  { Name: 'Teens', Day: 'Sunday', Status: 'Active' },
  { Name: 'Kids - Nginden', Day: 'Sunday', Status: 'Active' },
]

const crewDirectory = [
  { Name: 'Alex Morgan', userId: 'alex' },
  { Name: 'Jordan Lee', userId: 'jordan' },
  { Name: 'Casey Rivera', userId: 'casey' },
]

const events = [
  {
    id: 'ev-1',
    Title: 'Cornerstone · Week 1 (Sesi 1)',
    Service: 'Cornerstone',
    Week: '1',
    Session: 'Sesi 1',
    Time: '18.00 WIB',
    Crew: 'Alex Morgan | Camera Director\nLipping | Director',
    assignments: [
      { nama: 'Alex Morgan', posisi: 'Camera Director', userId: 'alex' },
      { nama: 'Lipping', posisi: 'Director', userId: '' },
    ],
    assignedUserIds: ['alex'],
    Status: 'Published',
  },
  {
    id: 'ev-2',
    Title: 'Teens · Week 1 (Sesi 1)',
    Service: 'Teens',
    Week: '1',
    Session: 'Sesi 1',
    Time: '09.30 WIB',
    Crew: 'Jordan Lee | Cameramen\nCasey Rivera | Titling',
    assignments: [
      { nama: 'Jordan Lee', posisi: 'Cameramen', userId: 'jordan' },
      { nama: 'Casey Rivera', posisi: 'Titling', userId: 'casey' },
    ],
    assignedUserIds: ['jordan', 'casey'],
    Status: 'Published',
  },
  {
    id: 'ev-3',
    Title: 'Cornerstone · Week 2 (Sesi 1)',
    Service: 'Cornerstone',
    Week: '2',
    Session: 'Sesi 1',
    Time: '18.00 WIB',
    Crew: 'Alex Morgan | Titling\nJordan Lee | Titling',
    assignments: [
      { nama: 'Alex Morgan', posisi: 'Titling', userId: 'alex' },
      { nama: 'Jordan Lee', posisi: 'Titling', userId: 'jordan' },
    ],
    assignedUserIds: ['alex', 'jordan'],
    Status: 'Published',
  },
]

const projects = [
  { id: 'p1', Title: 'Worship Night Recap', Division: 'Production', PIC: 'Alex Morgan', picUserId: 'alex', assignedUserIds: ['alex'], Status: 'In Progress' },
  { id: 'p2', Title: 'Christmas Eve Bumper', Division: 'Production', PIC: 'Jordan Lee', picUserId: 'jordan', assignedUserIds: ['jordan'], Status: 'In Progress' },
  { id: 'p3', Title: 'Completed Archive', Division: 'Production', PIC: 'Alex Morgan', picUserId: 'alex', assignedUserIds: ['alex'], Status: 'Completed' },
]

const songs = [
  { Title: 'Cornerstone', Week: '1', Songs: 'Build My Life\nGoodness of God', Status: 'Published' },
  { Title: 'Teens', Week: '1', Songs: 'Graves Into Gardens', Status: 'Published' },
]

const positionGuidelines = [
  { id: 'g-titling', Position: 'Titling', Guidelines: 'Prepare lyrics for all songs.\nPrepare motion backgrounds.', Status: 'Published' },
  { id: 'g-director', Position: 'Camera Director', Guidelines: 'Review the service rundown.\nConfirm intercom communication.', Status: 'Published' },
  { id: 'g-cam', Position: 'Cameramen', Guidelines: 'Inspect tripod stability.\nCheck framing and white balance.', Status: 'Published' },
]

test('Member Overview Upcoming Schedule is strictly personalized to logged-in user and current week', () => {
  const now = new Date('2026-12-03T10:00:00') // Thursday of Week 1

  const alexUpcoming = getPersonalUpcomingSchedules({ user: { uid: 'alex' }, events, crewDirectory, services, monthWeeks, now })
  assert.equal(alexUpcoming.length, 1)
  assert.equal(alexUpcoming[0].service, 'Cornerstone')
  assert.deepEqual(alexUpcoming[0].positions, ['Camera Director'])

  const jordanUpcoming = getPersonalUpcomingSchedules({ user: { uid: 'jordan' }, events, crewDirectory, services, monthWeeks, now })
  assert.equal(jordanUpcoming.length, 1)
  assert.equal(jordanUpcoming[0].service, 'Teens')

  const unassignedUpcoming = getPersonalUpcomingSchedules({ user: { uid: 'no-schedule-user' }, events, crewDirectory, services, monthWeeks, now })
  assert.deepEqual(unassignedUpcoming, [])
})

test('Member Overview Active Projects shows only assigned active Production projects', () => {
  const alexProjects = getPersonalActiveProjects({ user: { uid: 'alex' }, projects, crewDirectory })
  assert.equal(alexProjects.length, 1)
  assert.equal(alexProjects[0].Title, 'Worship Night Recap')

  const caseyProjects = getPersonalActiveProjects({ user: { uid: 'casey' }, projects, crewDirectory })
  assert.deepEqual(caseyProjects, [])
})

test('Schedule & Projects queries remain NON-personalized and return all schedules, crew, songs, and projects', () => {
  const week1Groups = getAllWeeklySchedules({ events, services, weekObj: monthWeeks[0] })
  assert.equal(week1Groups.length, 2) // Both Cornerstone and Teens
  assert.equal(week1Groups[0].sessions[0].crew.length, 2) // All crew members visible
  assert.equal(week1Groups[1].sessions[0].crew.length, 2)

  assert.deepEqual(getAllWeeklySongs({ songs, week: 1, category: 'Cornerstone' }), ['Build My Life', 'Goodness of God'])
  assert.equal(getAllProjects({ projects }).length, 3)
})

test('Service Guide resolves Position-based Guidelines consistently across users without duplicates', () => {
  // Casey is assigned Titling (Week 1), Jordan is assigned Cameramen (Week 1) + Titling (Week 2)
  const caseyGuides = getGuidelinesForUser({ user: { uid: 'casey' }, events, projects, crewDirectory, positionGuidelines })
  assert.deepEqual(caseyGuides.assignedPositions, ['Titling'])
  assert.equal(caseyGuides.matchedGuidelines.length, 1)
  assert.equal(caseyGuides.matchedGuidelines[0].Position, 'Titling')

  // Alex is assigned Camera Director (Week 1) + Titling (Week 2) -> gets both without duplicates
  const alexGuides = getGuidelinesForUser({ user: { uid: 'alex' }, events, projects, crewDirectory, positionGuidelines })
  assert.deepEqual(alexGuides.assignedPositions, ['Camera Director', 'Titling'])
  assert.equal(alexGuides.matchedGuidelines.length, 2)

  // Both Alex and Casey receive the exact same Titling guideline source
  const alexTitling = alexGuides.matchedGuidelines.find(g => g.Position === 'Titling')
  assert.deepEqual(alexTitling.items, caseyGuides.matchedGuidelines[0].items)
})
