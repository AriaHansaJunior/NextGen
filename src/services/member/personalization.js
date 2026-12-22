/**
 * NextGen — Member Personalization, Full Schedule Queries, and Position Guidelines Service
 *
 * Strictly separates:
 * 1. Member Overview personalized queries (Upcoming Schedule & Active Projects by stable UID)
 * 2. Schedule & Projects full-roster queries (all schedules, all crew, all songs, all projects)
 * 3. Position-based Service Guidelines (`User -> Schedule/Project -> Position -> Guidelines`)
 */

const toLines = value => String(value ?? '').split('\n').map(x => x.trim()).filter(Boolean)

const toLocalIso = date => {
  const d = date instanceof Date ? date : new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Resolve which week of the month `now` falls into using `getMonthWeeks()` output.
 * A week spans from the Monday preceding `saturdayIso` through `sundayIso`.
 */
export function getCurrentWeekOfMonth(monthWeeks = [], now = new Date()) {
  if (!monthWeeks.length) return null
  const todayIso = toLocalIso(now)
  for (const w of monthWeeks) {
    if (w.sundayIso && todayIso <= w.sundayIso) {
      return w
    }
  }
  return monthWeeks[monthWeeks.length - 1]
}

/**
 * Resolve stable user ID and explicitly linked crew records (`crew.userId === uid`).
 * Never guesses by loose display name when a stable UID is available.
 */
export function resolveUserAssignmentKeys(user, crewDirectory = []) {
  const uid = String(user?.uid ?? user?.id ?? '').trim()
  const linkedCrewNames = new Set()
  if (uid) {
    crewDirectory.forEach(c => {
      const crewUid = String(c.userId ?? c['User ID'] ?? '').trim()
      if (crewUid && crewUid === uid && c.Name) {
        linkedCrewNames.add(String(c.Name).trim().toLowerCase())
      }
    })
  }
  return { uid, linkedCrewNames }
}

/**
 * Parse an event's crew assignments into structured `{ userId, nama, posisi }` objects.
 * Supports both Firestore-native `event.assignments[]` and `event.Crew` (`Nama | Posisi`).
 */
export function parseEventAssignments(event, crewDirectory = []) {
  const crewByName = new Map()
  crewDirectory.forEach(c => {
    const key = String(c.Name ?? '').trim().toLowerCase()
    if (key) crewByName.set(key, String(c.userId ?? c['User ID'] ?? '').trim())
  })

  if (Array.isArray(event?.assignments) && event.assignments.length) {
    return event.assignments.map(a => ({
      userId: String(a.userId ?? '').trim() || crewByName.get(String(a.nama ?? a.name ?? '').trim().toLowerCase()) || '',
      nama: String(a.nama ?? a.name ?? '').trim(),
      posisi: String(a.posisi ?? a.position ?? '').trim(),
    })).filter(a => a.nama || a.userId)
  }

  return toLines(event?.Crew).flatMap(line => {
    const [rawNama = '', posisi = ''] = line.split('|').map(x => x.trim())
    const people = rawNama.split(',').map(x => x.trim()).filter(Boolean)
    if (!people.length) return []
    return people.map(nama => ({
      userId: crewByName.get(nama.toLowerCase()) || '',
      nama,
      posisi,
    }))
  })
}

function isAssignmentForUser(assignment, { uid, linkedCrewNames }) {
  if (!uid) return false
  if (assignment.userId && assignment.userId === uid) return true
  const lowerName = String(assignment.nama ?? '').trim().toLowerCase()
  return Boolean(lowerName && linkedCrewNames.has(lowerName))
}

/**
 * Member Overview ONLY:
 * Returns upcoming schedules within the current week that explicitly assign the logged-in user.
 * Never returns other members' schedules or next week's schedules.
 */
export function getPersonalUpcomingSchedules({
  user,
  events = [],
  crewDirectory = [],
  services = [],
  monthWeeks = [],
  now = new Date(),
}) {
  const keys = resolveUserAssignmentKeys(user, crewDirectory)
  if (!keys.uid) return []

  const currentWeek = getCurrentWeekOfMonth(monthWeeks, now)
  if (!currentWeek) return []

  const todayIso = toLocalIso(now)
  const currentWeekStr = String(currentWeek.week)

  const matched = []
  for (const ev of events) {
    if (ev.Status !== 'Published' && ev.isPublished !== true) continue
    if (String(ev.Week ?? '') !== currentWeekStr) continue

    const svcMeta = services.find(s => s.Name === ev.Service)
    const dayKey = svcMeta ? (svcMeta.Day === 'Saturday' ? 'saturday' : 'sunday') : (ev.Service === 'Cornerstone' ? 'saturday' : 'sunday')
    const dateIso = dayKey === 'saturday' ? currentWeek.saturdayIso : currentWeek.sundayIso
    const dateLabel = dayKey === 'saturday' ? currentWeek.saturday : currentWeek.sunday

    // Only include remaining/upcoming days in the current week
    if (dateIso && dateIso < todayIso) continue

    const assignments = parseEventAssignments(ev, crewDirectory)
    const userAssignments = assignments.filter(a => isAssignmentForUser(a, keys))
    const directAssigned = Array.isArray(ev.assignedUserIds) && ev.assignedUserIds.includes(keys.uid)

    if (!userAssignments.length && !directAssigned) continue

    const positions = [...new Set(userAssignments.map(a => a.posisi).filter(Boolean))]
    matched.push({
      id: ev.id,
      title: ev.Title || ev.Service || 'Service Schedule',
      service: ev.Service || ev.Title || 'Service',
      week: currentWeek.week,
      session: ev.Session || 'Sesi 1',
      time: ev.Time || '',
      dayKey,
      dateIso: dateIso || '',
      dateLabel: dateLabel || '',
      positions,
    })
  }

  return matched.sort((a, b) => (a.dateIso || '').localeCompare(b.dateIso || '') || (a.time || '').localeCompare(b.time || ''))
}

/**
 * Member Overview ONLY:
 * Returns active projects explicitly assigning the logged-in user (by stable UID),
 * focusing on Production division projects.
 */
export function getPersonalActiveProjects({ user, projects = [], crewDirectory = [] }) {
  const keys = resolveUserAssignmentKeys(user, crewDirectory)
  if (!keys.uid) return []

  return projects.filter(p => {
    const status = String(p.Status ?? p.status ?? '').toLowerCase()
    if (status === 'completed' || status === 'archived' || status === 'cancelled') return false

    const division = String(p.Division ?? p.division ?? 'Production').trim().toLowerCase()
    if (division && division !== 'production') return false

    const assignedIds = Array.isArray(p.assignedUserIds) ? p.assignedUserIds.map(String) : []
    const picUid = String(p.picUserId ?? '').trim()
    if (assignedIds.includes(keys.uid) || (picUid && picUid === keys.uid)) return true

    const picName = String(p.PIC ?? '').trim().toLowerCase()
    return Boolean(picName && keys.linkedCrewNames.has(picName))
  })
}

/**
 * Schedule & Projects Page ONLY (NOT personalized):
 * Returns ALL published schedules and ALL crew rosters for the selected week.
 */
export function getAllWeeklySchedules({ events = [], services = [], weekObj }) {
  if (!weekObj) return []
  const weekStr = String(weekObj.week)
  const activeServices = services.filter(s => s.Status !== 'Inactive')
  const serviceOrder = activeServices.length
    ? activeServices.map(s => s.Name)
    : ['Cornerstone', 'Teens', 'Kids - Nginden', 'Kids - Manyar', 'Kids - Citraland']

  const weekEventRows = events.filter(r => (r.Status === 'Published' || r.isPublished === true) && String(r.Week) === weekStr)

  return serviceOrder
    .map(service => {
      const rows = weekEventRows.filter(r => r.Service === service)
      if (!rows.length) return null
      const svcMeta = activeServices.find(s => s.Name === service)
      const dayKey = svcMeta ? (svcMeta.Day === 'Saturday' ? 'saturday' : 'sunday') : (service === 'Cornerstone' ? 'saturday' : 'sunday')
      const sessions = rows.map(r => ({
        id: r.id,
        label: r.Session || 'Sesi 1',
        time: r.Time || '',
        crew: toLines(r.Crew).map(line => {
          const [nama, posisi] = line.split('|').map(x => x.trim())
          return { nama: nama || '—', posisi: posisi || '—' }
        }),
      })).filter(s => s.crew.length > 0)
      return sessions.length ? { service, dayKey, sessions } : null
    })
    .filter(Boolean)
}

/**
 * Schedule & Projects Page ONLY (NOT personalized):
 * Returns ALL published song lists for the selected week & category.
 */
export function getAllWeeklySongs({ songs = [], week, category }) {
  const weekStr = String(week)
  return songs
    .filter(r => (r.Status === 'Published' || r.isPublished === true) && r.Title === category && String(r.Week) === weekStr)
    .flatMap(r => toLines(r.Songs))
}

/**
 * Schedule & Projects Page ONLY (NOT personalized):
 * Returns ALL production projects regardless of logged-in user.
 */
export function getAllProjects({ projects = [] }) {
  return [...projects]
}

/**
 * Position-based Service Guidelines resolver:
 * `User -> Schedule/Project -> Position` and `Position -> Guidelines`.
 * - Two users assigned the same position receive the exact same guidelines.
 * - Multiple assignments with different positions return deduplicated guidelines per position.
 */
export function getGuidelinesForUser({
  user,
  events = [],
  projects = [],
  crewDirectory = [],
  positionGuidelines = [],
}) {
  const keys = resolveUserAssignmentKeys(user, crewDirectory)
  const assignedPositionNames = []
  const seenPos = new Set()

  const addPos = pos => {
    const cleanPos = String(pos ?? '').trim()
    const norm = cleanPos.toLowerCase()
    if (cleanPos && !seenPos.has(norm)) {
      seenPos.add(norm)
      assignedPositionNames.push(cleanPos)
    }
  }

  if (keys.uid) {
    events.forEach(ev => {
      if (ev.Status !== 'Published' && ev.isPublished !== true) return
      const assignments = parseEventAssignments(ev, crewDirectory)
      assignments.forEach(a => {
        if (isAssignmentForUser(a, keys)) addPos(a.posisi)
      })
    })

    projects.forEach(p => {
      const status = String(p.Status ?? p.status ?? '').toLowerCase()
      if (status === 'completed' || status === 'archived') return
      const assignedIds = Array.isArray(p.assignedUserIds) ? p.assignedUserIds.map(String) : []
      if (assignedIds.includes(keys.uid) && p.Position) {
        addPos(p.Position)
      }
    })
  }

  const publishedGuides = positionGuidelines.filter(g => g.Status === 'Published' || g.isPublished === true)

  const matchGuideForPosition = posName => {
    const lower = posName.toLowerCase()
    // Exact match first, then base-position match (e.g., "Camera 1" -> "Cameramen" / "Camera", "Titling Animasi" -> "Titling")
    return (
      publishedGuides.find(g => String(g.Position ?? g.position ?? '').trim().toLowerCase() === lower) ||
      publishedGuides.find(g => {
        const gPos = String(g.Position ?? g.position ?? '').trim().toLowerCase()
        if (!gPos) return false
        return lower.startsWith(gPos) || gPos.startsWith(lower.replace(/\s+\d+$/, ''))
      }) ||
      null
    )
  }

  const matchedGuidelines = []
  const seenGuideIds = new Set()

  assignedPositionNames.forEach(posName => {
    const guide = matchGuideForPosition(posName)
    if (guide) {
      const gid = guide.id || String(guide.Position).toLowerCase()
      if (!seenGuideIds.has(gid)) {
        seenGuideIds.add(gid)
        matchedGuidelines.push({
          ...guide,
          matchedForPositions: [posName],
          items: toLines(guide.Guidelines ?? guide.guidelines),
        })
      } else {
        const existing = matchedGuidelines.find(x => (x.id || String(x.Position).toLowerCase()) === gid)
        if (existing && !existing.matchedForPositions.includes(posName)) {
          existing.matchedForPositions.push(posName)
        }
      }
    }
  })

  return {
    assignedPositions: assignedPositionNames,
    matchedGuidelines,
  }
}
