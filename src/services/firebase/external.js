/**
 * NextGen — External Dashboard Public Data Service (S4)
 *
 * Reads ONLY public Firestore collections allowed by `firestore.rules`:
 * - `sermons` (isPublished == true)
 * - `divisions`
 * - `external_requests_info`
 * - `sops` (audience == 'external' && isPublished == true)
 *
 * Never throws or crashes when Firebase is unconfigured; returns
 * `{ source: 'fallback', data: null }` so the caller can fall back
 * transparently to `src/nextgen-data.js`.
 */

import { collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { getFirebaseFirestore } from './app.js'
import { COLLECTIONS } from './firestore.js'

function toIsoDate(value) {
  if (!value) return ''
  if (typeof value === 'string') return value.slice(0, 10)
  const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function toTimeString(value) {
  if (!value) return ''
  if (typeof value === 'string' && /^\d\d:\d\d$/.test(value)) return value
  const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function normalizeSermonDoc(docSnap) {
  const d = docSnap.data()
  const dateStr = toIsoDate(d.serviceDate ?? d.Date)
  const category = String(d.category ?? '').toLowerCase()
  const status = d.Status || (category === 'last' ? 'Completed' : 'Upcoming')
  return {
    id: docSnap.id,
    Title: d.title ?? d.Title ?? 'Untitled Service',
    Date: dateStr,
    Time: d.time ?? toTimeString(d.serviceDate) ?? d.Time ?? '',
    Service: d.service ?? d.Service ?? 'Service',
    Location: d.location ?? d.Location ?? '',
    'YouTube URL': d.youtubeUrl ?? d['YouTube URL'] ?? '',
    Status: status,
    isPublished: d.isPublished === true,
    Thumbnail: String(d.thumbnailIndex ?? d.Thumbnail ?? '0'),
  }
}

function normalizeDivisionDoc(docSnap) {
  const d = docSnap.data()
  return {
    id: docSnap.id,
    name: d.name ?? 'Division',
    role: d.role ?? d.name ?? '',
    pic: d.picName ?? d.pic ?? '',
    detail: d.overview ?? d.detail ?? '',
    tasks: Array.isArray(d.jobDescription) ? d.jobDescription : (Array.isArray(d.tasks) ? d.tasks : []),
    color: d.colorHex ?? d.color ?? '#525252',
    order: Number(d.order ?? 0),
  }
}

export async function fetchExternalPublicData() {
  const db = getFirebaseFirestore()
  if (!db) {
    return {
      source: 'fallback',
      reason: 'Firebase is not configured',
      sermons: null,
      divisions: null,
      requestsInfo: null,
      externalSops: null,
    }
  }

  try {
    const [sermonsSnap, divisionsSnap, requestsSnap, sopsSnap] = await Promise.all([
      getDocs(query(collection(db, COLLECTIONS.sermons), where('isPublished', '==', true))),
      getDocs(query(collection(db, COLLECTIONS.divisions), orderBy('order', 'asc'))),
      getDocs(collection(db, COLLECTIONS.externalRequestsInfo)),
      getDocs(
        query(
          collection(db, COLLECTIONS.sops),
          where('audience', '==', 'external'),
          where('isPublished', '==', true),
          orderBy('order', 'asc'),
        ),
      ),
    ])

    return {
      source: 'firebase',
      reason: null,
      sermons: sermonsSnap.docs.map(normalizeSermonDoc),
      divisions: divisionsSnap.docs.filter(d => d.data().isActive !== false).map(normalizeDivisionDoc),
      requestsInfo: requestsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      externalSops: sopsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
    }
  } catch (err) {
    console.warn('[NextGen External] Falling back to local seed data:', err?.message || err)
    return {
      source: 'fallback',
      reason: err?.message || 'Firestore read failed',
      sermons: null,
      divisions: null,
      requestsInfo: null,
      externalSops: null,
    }
  }
}

/** Build a sanitized WhatsApp URL using an explicit phone number when available. */
export function buildWhatsappUrl(phone, message) {
  const digits = String(phone ?? '').replace(/\D+/g, '')
  const text = encodeURIComponent(String(message ?? '').trim())
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`
}
