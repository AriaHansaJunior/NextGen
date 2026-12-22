import './index.css'
import { dateAt, stamp, iso, year, levels, divisions, orgDivisions, internal, admin, schemas, seed, resultsSeed, paths, getMonthWeeks } from './nextgen-data'
import { buildWhatsappUrl, fetchExternalPublicData } from './services/firebase/external.js'
import {
  createInitialUserProfile,
  getUserProfile,
  isFirebaseConfigured,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  observeAuthState,
  registerWithEmail,
} from './services/firebase/index.js'
import { fetchInternalData, isAuthorizedForAdmin, isAuthorizedForInternal, resolveRouteAccess } from './services/firebase/internal.js'
import {
  getAllProjects,
  getAllWeeklySchedules,
  getAllWeeklySongs,
  getGuidelinesForUser,
  getPersonalActiveProjects,
  getPersonalUpcomingSchedules,
} from './services/member/personalization.js'
import {
  buildLocalSessionTimestamps,
  encodeQrPayload,
  generateQrToken,
  parseQrPayload,
  summarizeAttendance,
  validateAttendanceCheckIn,
} from './services/attendance/attendance.js'
import { aggregateAnnualLeaderboard, gradeQuizSubmission, validateSingleAttempt } from './services/learning/scoring.js'
import {
  ADMIN_COLLECTION_MAP,
  canDeleteDivision,
  canDeleteLevel,
  deleteAdminDocumentFirestore,
  normalizeContentPublication,
  saveAdminDocumentFirestore,
  validateUserAdminUpdate,
} from './services/admin/admin.js'

let qrModulePromise = null
const loadQrModule = () => (qrModulePromise ??= import('./services/attendance/qr.js'))
const stopQrIfLoaded = () => { if (qrModulePromise) qrModulePromise.then(m => m.stopQrScanner()).catch(() => {}) }

const root = document.querySelector('#root')
const asset = name => `${import.meta.env.BASE_URL}nextgen/${name}.webp`
const clean = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const url = value => /^https:\/\//i.test(value || '') ? clean(value) : ''
const icon = (name, size = 18) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class="shrink-0"><path d="${paths[name] || paths.arrow}"/></svg>`
const logoMarkup = (dark = false) => `<svg class="size-6 shrink-0 sm:size-7" viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M2 26V4h5l12 15V4h5v22h-5L7 11v15H2Z" fill="currentColor"/><path d="M26 4h3v6h-3z" fill="currentColor"/></svg><span class="text-[18px] font-extrabold leading-none tracking-[-.045em] sm:text-[23px]">NEXTGEN<span class="${dark ? 'text-neutral-400' : 'text-neutral-500'}">.</span></span>`
const brand = (dark = false, href = '#/') => `<a href="${href}" class="inline-flex min-h-11 w-fit shrink-0 items-center gap-1.5 sm:gap-2.5" aria-label="NEXTGEN home">${logoMarkup(dark)}</a>`
const text = (s, cls = '', dark = false) => `<p class="leading-relaxed ${dark ? 'text-subtle-dark' : 'text-subtle'} ${cls}">${clean(s)}</p>`
const tag = s => `<span class="badge">${clean(s)}</span>`
const act = (label, action, variant = '', glyph = '') => `<button type="button" class="btn ${variant}" data-act="${clean(action)}">${clean(label)}${glyph ? icon(glyph, 16) : ''}</button>`
const link = (label, href, variant = '', glyph = '') => `<a class="btn ${variant}" href="${href}">${clean(label)}${glyph ? icon(glyph, 16) : ''}</a>`
const external = (label, href, variant = '', glyph = '') => `<a class="btn ${variant}" href="${href}" target="_blank" rel="noopener noreferrer">${clean(label)}${glyph ? icon(glyph, 16) : ''}</a>`
const photo = (src, alt, cls = '', eager = false) => `<div class="photo ${cls}"><span aria-hidden="true">Photo unavailable</span><img src="${clean(src)}" alt="${clean(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}></div>`
const thumbs = ['Worship band on stage', 'Congregation gathered for worship', 'Volunteer operating a sound console']
const thumbnail = (i, cls = 'aspect-[2.12]') => photo(asset(`service-${Number(i) || 0}`), thumbs[Number(i) || 0], cls)
const sectionHead = (label, title, extra = '') => `<div class="mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-9"><div><div class="eyebrow mb-2.5 text-subtle">${clean(label)}</div><h2 class="heading">${clean(title)}</h2></div>${extra}</div>`
const titleBlock = (label, title, description) => `<div class="mb-5"><div class="eyebrow mb-2 text-subtle">${clean(label)}</div><h1 class="heading outline-none focus:outline-none focus-visible:outline-none" tabindex="-1" id="page-heading">${clean(title)}</h1>${description ? text(description, 'mt-2.5') : ''}</div>`
const empty = (label, detail = '') => `<div class="panel col-span-full text-center"><p class="font-bold">${clean(label)}</p>${detail ? text(detail, 'mt-1') : ''}</div>`
const grid = (html, cols = 'md:grid-cols-2 xl:grid-cols-3') => `<div class="grid gap-4 md:gap-5 ${cols}">${html}</div>`
const panel = html => `<section class="panel min-w-0">${html}</section>`
const sub = title => `<h2 class="subheading mb-3">${clean(title)}</h2>`
const normalize = (key, a) => a.map((r, i) => ({
  id: `${key}-${i + 1}`,
  ...r,
  ...(key === 'sessions' && !r.qrToken ? { qrToken: generateQrToken() } : {}),
}))
const db = Object.fromEntries(Object.entries(seed).map(([key, a]) => [key, normalize(key, structuredClone(a))]))
const results = structuredClone(resultsSeed)
const read = key => db[key] || []
const published = key => read(key).filter(r => r.Status === 'Published')
const get = (key, id) => read(key).find(r => r.id === id)
const nameOf = row => row?.Title || row?.Name || row?.Position || 'Untitled'
const member = () => state.firebaseProfile || get('users', state.user)
const initials = value => value?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || 'NG'
const avatar = value => `<span class="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-paper font-mono text-xs font-medium text-ink" aria-hidden="true">${clean(initials(value))}</span>`
const LOCAL_SESSION_KEY = 'nextgen_local_session'
const state = { user: null, firebaseProfile: null, menu: false, sidebarOpen: true, profileMenu: false, notifMenu: false, guidePos: 'assigned', category: 'All', scheduleWeek: 1, adminWeek: 1, docSlide: 0, learning: 'All', annual: year, records: [], query: '', filter: 'All', sort: 'asc', page: 1, drill: null, quiz: null, message: '' }
if (!isFirebaseConfigured()) {
  try {
    const savedId = sessionStorage.getItem(LOCAL_SESSION_KEY)
    const savedUser = savedId ? db.users.find(u => u.id === savedId) : null
    if (savedUser && savedUser.Status !== 'Deactivated') {
      state.user = savedUser.id
    }
  } catch {}
}
const internalState = { source: 'fallback', data: null }

let modalReturn = null
let modalReturnAct = ''
let modalKey = ''
let nextFocus = false
let upload = null
let toastTimer = null

const route = () => location.hash.slice(1).split('?')[0] || '/'
const go = path => { if (route() === path) render(); else location.hash = path }

function scheduleToastDismiss() {
  clearTimeout(toastTimer)
  if (!state.message) return
  toastTimer = setTimeout(() => {
    state.message = ''
    const el = document.querySelector('#toast')
    if (el) el.hidden = true
  }, 4000)
}

const statusText = message => {
  state.message = message
  const el = document.querySelector('#toast')
  if (el) {
    const label = el.querySelector('[data-toast-text]')
    if (label) label.textContent = message
    el.hidden = !message
  }
  scheduleToastDismiss()
}

const formattedTime = value => /^\d\d:\d\d$/.test(value || '') ? new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(`2000-01-01T${value}:00`)) : 'TBA'
const list = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean)
const section = (id, body, cls = '') => `<section id="${id}" class="${cls}"><div class="wrap">${body}</div></section>`
const externalEnvPhones = {
  Penayangan: import.meta.env?.VITE_WHATSAPP_BROADCAST_REQUEST || '6287787512012',
  Pembuatan: import.meta.env?.VITE_WHATSAPP_CREATIVE_REQUEST || '6287787512012',
  'joining the team': import.meta.env?.VITE_WHATSAPP_RECRUITMENT || '6287787512012',
}
const externalState = { source: 'fallback', divisions: null, requestsInfo: null, externalSops: null }
const whatsapp = (category = 'joining the team', phoneOverride = '') => {
  const phone = phoneOverride || externalEnvPhones[category] || ''
  return buildWhatsappUrl(phone, `Hi NEXTGEN Multimedia! I’d like more information about ${category}.`)
}

function restoreFocusAfterRender() {
  if (modalReturnAct) {
    const target = root.querySelector(`[data-act="${CSS.escape(modalReturnAct)}"]`)
    modalReturnAct = ''
    if (target) { target.focus(); return }
  }
  root.querySelector('#page-heading')?.focus({ preventScroll: true })
}

function publicNav(path) {
  const navLink = (label, href, is) => `<a href="${href}" class="inline-flex min-h-11 items-center border-b-2 px-0.5 text-sm font-bold transition-colors ${is ? 'border-ink text-ink' : 'border-transparent text-subtle hover:text-ink'}" ${is ? 'aria-current="page"' : ''}>${label}</a>`
  const workspaceHref = member()?.Role === 'Super Admin' ? '#/admin/overview' : member() ? '#/member/overview' : '#/login'
  const workspaceLabel = member() ? 'My Workspace' : 'Login'
  const isHome = path === '/' || path === '/public/home'
  const isAbout = path === '/about' || path === '/public/about' || path.startsWith('/public/about/')
  return `<header class="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur-xs">
    <div class="wrap grid h-[72px] grid-cols-[1fr_auto] items-center md:grid-cols-[1fr_auto_1fr]">
      ${brand(false, '#/public/home')}
      <nav aria-label="Public navigation" class="hidden h-full items-center gap-9 md:flex">
        ${navLink('Home', '#/public/home', isHome)}
        ${navLink('About Us', '#/public/about', isAbout)}
      </nav>
      <div class="justify-self-end">
        ${link(workspaceLabel, workspaceHref, 'hidden md:inline-flex')}
        <button type="button" class="btn btn-outline !px-3 md:hidden" data-act="menu" aria-label="Toggle public navigation" aria-expanded="${state.menu}" aria-controls="public-menu">${icon(state.menu ? 'close' : 'menu')}</button>
      </div>
    </div>
    ${state.menu ? `<nav id="public-menu" aria-label="Mobile public navigation" class="wrap flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-line bg-surface py-2.5 md:hidden">
      ${navLink('Home', '#/public/home', isHome)}
      ${navLink('About Us', '#/public/about', isAbout)}
      ${navLink(workspaceLabel, workspaceHref, path === '/login')}
    </nav>` : ''}
  </header>`
}

function footer() {
  return `<footer class="mt-auto bg-ink text-white">
    <div class="wrap py-7">
      <div class="border-b border-white/20 pb-4">
        ${brand(true, '#/public/home')}
      </div>
      <div class="flex flex-wrap justify-between gap-2 pt-4 font-mono text-xs text-subtle-dark">
        <span>© ${year} NEXTGEN Multimedia.</span>
        <span>CHURCH MULTIMEDIA DEPARTMENT</span>
      </div>
    </div>
  </footer>`
}

function publicCards(upcoming) {
  const rows = read('sermons')
    .filter(r => r.isPublished === true)
    .filter(r => upcoming ? r.Status === 'Upcoming' && r.Date >= iso() && r.Date <= iso(7) : r.Status === 'Completed' && r.Date >= iso(-7) && r.Date < iso())
    .sort((a, b) => upcoming ? a.Date.localeCompare(b.Date) : b.Date.localeCompare(a.Date))
  return grid(rows.map(r => `<article class="card-media flex flex-col">
    <div class="card-media-thumb relative">
      ${thumbnail(r.Thumbnail)}
      <span class="absolute top-3 left-3 rounded-md border border-line/80 bg-white/95 px-2.5 py-1 font-mono text-xs font-medium uppercase tracking-wider text-ink">${clean(r.Service)}</span>
    </div>
    <div class="flex flex-1 flex-col pt-4">
      <p class="mb-2 font-mono text-xs font-medium uppercase tracking-wide text-subtle">${clean(stamp(r.Date))} · ${formattedTime(r.Time)}</p>
      <h3 class="text-lg font-bold leading-snug tracking-[-.02em]">${clean(r.Title)}</h3>
      <p class="mt-1 text-sm text-subtle">${clean(r.Location)}</p>
      <div class="mt-auto pt-4">${url(r['YouTube URL']) ? external(upcoming ? 'YouTube Premiere' : 'Watch on YouTube', url(r['YouTube URL']), 'btn-youtube') : act(upcoming ? 'YouTube Premiere' : 'Watch replay', `video:${r.id}`, 'btn-youtube')}</div>
    </div>
  </article>`).join('') || empty(upcoming ? 'No upcoming services' : 'No recent replays'), 'sm:grid-cols-2 lg:grid-cols-3')
}

function publicHome() {
  const home = published('content').find(r => r.Section === 'Home')
  const request = published('content').find(r => r.Section === 'External SOP')
  return `<main id="main">
    <section class="relative isolate flex min-h-[500px] items-center overflow-hidden bg-ink text-white lg:min-h-[560px]">
      <div class="absolute inset-0 -z-10">
        ${photo(asset('hero'), 'A church multimedia camera filming a live worship service', '[&_img]:object-[65%_50%]', true)}
        <div class="hero-shade absolute inset-0"></div>
      </div>
      <div class="wrap relative py-16 md:py-20">
        <div class="eyebrow mb-5 text-subtle-dark">NEXTGEN / CHURCH MULTIMEDIA</div>
        <h1 id="page-heading" tabindex="-1" class="display max-w-[740px]">${home?.Title === 'Behind the service.' || !home ? 'Behind the<br>service.' : clean(home.Title)}</h1>
        <p class="mt-5 max-w-[440px] text-base leading-relaxed text-neutral-200 md:text-[17px]">${clean(home?.Description)}</p>
      </div>
    </section>
    ${section('upcoming', sectionHead('WHAT’S NEXT', 'Upcoming Sermon', `<span class="badge">Next 7 Days</span>`) + publicCards(true), 'py-14 lg:py-20')}
    ${section('latest', sectionHead('THE REPLAY', 'Last Sermon') + publicCards(false), 'border-y border-line bg-paper py-14 lg:py-20')}
    ${section('requests', sectionHead('EXTERNAL SOP', request?.Title || 'Media requests.') + text(request?.Description, 'mb-7') + grid([
      ['Penayangan', 'Request to display your materials during a service.', 'Poster · Video · Other media'],
      ['Pembuatan', 'Request help creating materials for your ministry.', 'Poster · Logo · Video · Other media'],
    ].map(([title, desc, items]) => panel(`${sub(title)}${text(desc)}<p class="mt-3 font-mono text-xs uppercase tracking-wide text-subtle">${items}</p><div class="mt-5">${external('Hubungi Lebih Lanjut', whatsapp(title), 'btn-whatsapp')}</div>`)).join(''), 'md:grid-cols-2'), 'py-14 lg:py-20')}
  </main>`
}

const activePositionsForOrgDivision = orgDivName =>
  read('positions').filter(p => p.Status !== 'Inactive' && (p['Org Division'] || 'Live Production') === orgDivName)

function about() {
  const content = published('content').find(r => r.Section === 'About Us')
  return `<main id="main">
    ${section('about', `<div class="grid items-center gap-8 md:grid-cols-2">${titleBlock('About NEXTGEN', content?.Title || 'The team behind the scenes.', content?.Description || '')}<div class="aspect-[1.65] border border-line">${photo(asset('hero'), 'Production camera documenting a worship service')}</div></div>`, 'border-b border-line bg-paper py-14 lg:py-20')}
    ${section('divisions', sectionHead('HOW WE SERVE', 'Division Overview') + text('Select a division to view its overview and roles.', 'mb-7') + grid(orgDivisions.map(d => {
      const posList = activePositionsForOrgDivision(d.name)
      return `<article class="panel flex flex-col justify-between transition-colors hover:border-ink">
        <div>
          <div class="mb-3 flex items-center justify-between gap-2">
            <span class="badge">${posList.length} ${posList.length === 1 ? 'role' : 'roles'}</span>
          </div>
          <h3 class="subheading mb-2.5">${clean(d.name)}</h3>
          ${text(d.description, 'text-sm')}
        </div>
        <div class="mt-6 border-t border-line pt-4">
          ${link('View division', `#/public/about/divisions/${encodeURIComponent(d.id)}`, 'btn-navy')}
        </div>
      </article>`
    }).join(''), 'md:grid-cols-3'), 'py-14 lg:py-20')}
    ${section('join', sectionHead('JOIN THE TEAM', 'Serve with us.') + text('New volunteers are welcome. Tell us which division and service level you’re interested in, and a team lead can guide you through orientation and a first rehearsal.', 'mb-6') + external('Hubungi Lebih Lanjut', whatsapp(), 'btn-whatsapp'), 'border-t border-line bg-paper py-14 lg:py-20')}
  </main>`
}

function aboutDivisionDetail(divisionId) {
  const div = orgDivisions.find(d => d.id === divisionId)
  if (!div) return notFoundPage('Division not found.', '#/public/about', 'Back to About Us')
  const posList = activePositionsForOrgDivision(div.name)
  return `<main id="main">
    ${section('division-detail', `
      <nav aria-label="Breadcrumb" class="mb-6 flex flex-wrap items-center gap-2 text-sm text-subtle">
        <a href="#/public/about" class="inline-flex min-h-11 items-center font-semibold text-ink hover:underline">About Us</a>
        <span aria-hidden="true" class="font-mono text-xs">/</span>
        <span aria-current="page">${clean(div.name)}</span>
      </nav>
      <div class="mb-7 flex flex-wrap gap-2">
        ${orgDivisions.map(d => `<a href="#/public/about/divisions/${encodeURIComponent(d.id)}" class="btn ${d.id === div.id ? '' : 'btn-soft'}">${clean(d.name)}</a>`).join('')}
      </div>
      <div class="panel mb-8">
        <div class="eyebrow mb-2 text-subtle">Division</div>
        <h1 id="page-heading" tabindex="-1" class="heading">${clean(div.name)}</h1>
        ${text(div.description, 'mt-3 max-w-2xl')}
      </div>
      <div>
        ${sub('Positions in this division')}
        ${posList.length
          ? grid(posList.map(p => `<a href="#/public/about/positions/${encodeURIComponent(p.id)}" class="panel flex items-center justify-between gap-4 transition-colors hover:border-ink">
              <div class="min-w-0">
                <h3 class="text-base font-bold text-ink">${clean(p.Name)}</h3>
                <p class="mt-1 text-xs text-subtle">View position details &amp; job description</p>
              </div>
              <span class="shrink-0 text-subtle" aria-hidden="true">${icon('right', 16)}</span>
            </a>`).join(''), 'sm:grid-cols-2 lg:grid-cols-3')
          : empty('No positions listed under this division yet.')}
      </div>
    `, 'py-12 lg:py-16')}
  </main>`
}

function aboutPositionDetail(positionId) {
  const pos = read('positions').find(p => p.id === positionId && p.Status !== 'Inactive')
  if (!pos) return notFoundPage('Position not found.', '#/public/about', 'Back to About Us')
  const parentDiv = orgDivisions.find(d => d.name === (pos['Org Division'] || 'Live Production')) || orgDivisions[1]
  const jobDesc = String(pos['Job Description'] || '').trim()
  return `<main id="main">
    ${section('position-detail', `
      <nav aria-label="Breadcrumb" class="mb-6 flex flex-wrap items-center gap-2 text-sm text-subtle">
        <a href="#/public/about" class="inline-flex min-h-11 items-center font-semibold text-ink hover:underline">About Us</a>
        <span aria-hidden="true" class="font-mono text-xs">/</span>
        <a href="#/public/about/divisions/${encodeURIComponent(parentDiv.id)}" class="inline-flex min-h-11 items-center font-semibold text-ink hover:underline">${clean(parentDiv.name)}</a>
        <span aria-hidden="true" class="font-mono text-xs">/</span>
        <span aria-current="page">${clean(pos.Name)}</span>
      </nav>
      <article class="panel max-w-3xl">
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <span class="badge">${clean(parentDiv.name)}</span>
        </div>
        <h1 id="page-heading" tabindex="-1" class="heading">${clean(pos.Name)}</h1>
        <div class="mt-6 border-t border-line pt-5">
          ${sub('Job Description')}
          ${jobDesc
            ? `<div class="copy-justify whitespace-pre-line text-sm leading-relaxed text-ink">${clean(jobDesc)}</div>`
            : `<p class="copy-justify text-sm leading-relaxed text-subtle">Official job description for ${clean(pos.Name)} has not been published yet. It will be updated by the department administrator.</p>`}
        </div>
      </article>
    `, 'py-12 lg:py-16')}
  </main>`
}

function notFoundPage(message = 'The page you requested could not be found.', backHref = '#/public/home', backLabel = 'Back to Home') {
  return `<main id="main" class="wrap py-16 md:py-20"><div class="mx-auto max-w-xl">${panel(`${titleBlock('404', 'Page not found.', message)}<div class="mt-5">${link(backLabel, backHref, 'btn-navy')}</div>`)}</div></main>`
}

function auth(path) {
  const signup = path === '/signup'
  return `<main id="main" class="wrap grid min-h-[min(700px,86vh)] items-stretch gap-0 py-6 md:grid-cols-[.95fr_1fr] md:py-10">
    <aside class="relative isolate hidden min-h-[540px] flex-col justify-end overflow-hidden bg-ink p-8 text-white md:flex xl:p-12">
      <div class="absolute inset-0 -z-10">
        ${photo(asset('hero'), 'Camera crew filming in church', '[&_img]:object-right')}
        <div class="absolute inset-0 bg-black/65"></div>
      </div>
      <div class="eyebrow mb-3 text-subtle-dark">NEXTGEN / ACCOUNT ACCESS</div>
      <p class="heading max-w-sm">Serve with purpose.</p>
    </aside>
    <div class="flex items-center justify-center border border-line bg-surface px-5 py-8 md:px-10">
      <div class="w-full max-w-md">
        ${titleBlock('Account access', signup ? 'Create an account.' : 'Welcome back.', signup ? 'Sign up to request access to NEXTGEN.' : 'Sign in to your member workspace or admin console.')}
        <form data-form="${signup ? 'signup' : 'login'}" class="grid gap-3.5">
          ${signup ? field('Name', 'text', '', true, 'autocomplete="name"') : ''}
          ${field('Email', 'email', '', true, 'autocomplete="email"')}
          ${field('Password', 'password', '', true, `minlength="8" autocomplete="${signup ? 'new-password' : 'current-password'}"`)}
          ${signup ? field('Confirm password', 'password', '', true, 'minlength="8" autocomplete="new-password"') : ''}
          <p class="text-sm font-medium text-red-800" data-form-error role="alert"></p>
          <button class="btn">${signup ? 'Create Account' : 'Login'}</button>
        </form>
        <div class="mt-3 grid">${act(signup ? 'Sign Up with Google' : 'Continue with Google', signup ? 'google:signup' : 'google:login', 'btn-soft')}</div>
        <p class="mt-4 text-sm text-subtle">${signup ? 'Already have an account?' : 'New to NEXTGEN?'} <a class="inline-flex min-h-11 items-center font-bold text-ink underline underline-offset-4" href="${signup ? '#/login' : '#/signup'}">${signup ? 'Log in' : 'Sign up'}</a></p>
      </div>
    </div>
  </main>`
}

function pending() {
  return `<main id="main" class="wrap py-16 md:py-20"><div class="mx-auto max-w-xl">${panel(`${titleBlock('Account status', 'Access pending.', `Hi ${member()?.Name || member()?.displayName || 'there'}. Your account is active, and a Super Admin still needs to assign your role and service levels.`)}${tag('Awaiting assignment')}<div class="mt-6 flex flex-wrap gap-2.5">${link('Back to Home', '#/', 'btn-soft')}${act('Sign out', 'logout', 'btn-danger')}</div>`)}</div></main>`
}

const formatClockTime = (d = new Date()) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`

function workspace(area, key, body) {
  const isAdmin = area === 'admin'
  const nav = isAdmin ? admin : internal
  const display = nav.find(([id]) => id === key)?.[1] || 'Overview'
  const homeHref = `#/${area}/overview`
  const sideNav = isAdmin
    ? `<nav aria-label="Admin navigation" class="grid gap-0.5 p-3">${admin.map(([id, label, , group], idx) => {
      const prevGroup = idx > 0 ? admin[idx - 1][3] : null
      const heading = group && group !== prevGroup
        ? `<p class="px-3 ${idx ? 'mt-3 border-t border-line pt-3' : 'pt-2'} pb-1.5 font-mono text-[11px] font-medium uppercase tracking-[.14em] text-subtle">${clean(group)}</p>`
        : ''
      return `${heading}<a href="#/admin/${id}" class="side-link" data-nav-link ${id === key ? 'aria-current="page"' : ''}><span class="truncate">${label}</span></a>`
    }).join('')}</nav>`
    : `<nav aria-label="Member navigation" class="grid gap-0.5 p-3">
    <p class="px-3 py-2 font-mono text-xs font-medium uppercase tracking-[.14em] text-subtle">Workspace</p>
    ${nav.map(([id, label]) => `<a href="#/${area}/${id}" class="side-link" data-nav-link ${id === key ? 'aria-current="page"' : ''}><span class="truncate">${label}</span></a>`).join('')}
  </nav>`

  return `<div class="flex min-h-dvh flex-col bg-canvas">
    <header class="sticky top-0 z-20 h-[68px] shrink-0 border-b border-line bg-surface">
      <div class="flex h-full w-full items-center justify-between gap-2 px-3 sm:px-4 md:px-6">
        <div class="flex min-w-0 items-center gap-2 sm:gap-3">
          <button type="button" class="btn btn-outline !px-2.5 sm:!px-3 lg:hidden" data-act="menu" aria-label="Toggle workspace navigation" aria-expanded="${state.menu}" aria-controls="side">${icon(state.menu ? 'close' : 'menu')}</button>
          <button type="button" class="btn btn-outline hidden !px-3 lg:inline-flex" data-act="toggle-sidebar" aria-label="${state.sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}" aria-expanded="${state.sidebarOpen}" aria-controls="side">${icon('menu')}</button>
          ${brand(false, homeHref)}
          <span class="badge hidden sm:inline-flex">${isAdmin ? 'Admin Console' : 'Member Workspace'}</span>
        </div>
        <div class="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <span data-live-clock aria-label="Local time" class="hidden h-11 w-[84px] shrink-0 items-center justify-center font-mono text-sm font-medium tabular-nums text-ink sm:inline-flex">${formatClockTime()}</span>
          <div class="relative shrink-0" data-dropdown-wrap>
            <button type="button" class="btn btn-outline !px-2.5 sm:!px-3" data-act="notifications" aria-label="Notifications" aria-expanded="${state.notifMenu}">${icon('bell')}</button>
            ${state.notifMenu ? `<div role="menu" class="absolute right-0 mt-2 w-[min(90vw,18rem)] border border-line bg-surface p-4 text-sm shadow-lg"><p class="mb-2 font-mono text-xs font-medium uppercase tracking-wider text-subtle">Notifications</p><p class="leading-relaxed text-ink">Team announcement: Review the run of show before this week’s rehearsal.</p></div>` : ''}
          </div>
          <div class="relative shrink-0" data-dropdown-wrap>
            <button type="button" class="flex min-h-11 items-center gap-1.5 rounded-md px-1.5 text-left transition-colors hover:bg-paper sm:gap-2 sm:px-2" data-act="profile" aria-label="Profile menu" aria-expanded="${state.profileMenu}">
              ${avatar(member()?.Name)}
              <span class="hidden text-sm font-bold text-ink sm:inline">${clean(member()?.Name)}</span>
              ${icon('down', 14)}
            </button>
            ${state.profileMenu ? `<div role="menu" class="absolute right-0 mt-2 w-[min(90vw,16rem)] border border-line bg-surface p-3 shadow-lg">
              <div class="flex items-center gap-2.5 border-b border-line pb-3">
                ${avatar(member()?.Name)}
                <div class="min-w-0">
                  <p class="truncate text-sm font-bold text-ink">${clean(member()?.Name)}</p>
                  <p class="truncate text-xs text-subtle">${clean(member()?.Role)}</p>
                </div>
              </div>
              <div class="pt-3">
                ${act('Sign out', 'logout', 'btn-danger w-full')}
              </div>
            </div>` : ''}
          </div>
        </div>
      </div>
    </header>
    ${state.menu ? `<div class="fixed inset-0 z-30 bg-black/50 transition-opacity duration-300 lg:hidden" data-act="close-menu" aria-hidden="true"></div>` : ''}
    <div id="workspace-shell" class="grid flex-1 transition-[grid-template-columns] duration-300 ease-in-out ${state.sidebarOpen ? 'lg:grid-cols-[244px_minmax(0,1fr)]' : 'lg:grid-cols-[0px_minmax(0,1fr)]'}">
      <aside id="side" class="${state.menu ? 'fixed inset-y-0 left-0 z-40 flex w-[276px] max-w-[85vw] translate-x-0 shadow-2xl' : 'fixed inset-y-0 left-0 z-40 flex w-[276px] max-w-[85vw] -translate-x-full pointer-events-none'} flex-col overflow-x-hidden overflow-y-auto border-r border-line bg-surface transition-[transform,opacity,width] duration-300 ease-in-out lg:sticky lg:top-[68px] lg:z-auto lg:h-[calc(100dvh-68px)] lg:max-w-none lg:translate-x-0 lg:shadow-none ${state.sidebarOpen ? 'lg:pointer-events-auto lg:w-[244px] lg:opacity-100' : 'lg:pointer-events-none lg:w-0 lg:border-r-0 lg:opacity-0'}">
        <div class="flex h-[68px] shrink-0 items-center justify-between border-b border-line px-4 lg:hidden">
          ${brand(false, homeHref)}
          <button type="button" class="btn btn-outline !px-3" data-act="close-menu" aria-label="Close navigation">${icon('close')}</button>
        </div>
        <div class="min-w-[244px] flex-1">${sideNav}</div>
        <div class="mt-auto min-w-[244px] border-t border-line px-5 py-4 font-mono text-[11px] leading-relaxed text-subtle">
          NextGen. v 1.0.<br>All right reserved
        </div>
      </aside>
      <main id="main" class="mx-auto w-full min-w-0 max-w-[1380px] px-4 py-4 sm:px-6 sm:py-5 md:px-8 md:py-6 xl:px-10">
        <nav aria-label="Breadcrumb" class="mb-3 flex flex-wrap items-center gap-2 text-sm text-subtle">
          <a href="${homeHref}" class="inline-flex min-h-11 items-center font-semibold text-ink hover:underline">${isAdmin ? 'Admin' : 'Workspace'}</a>
          <span aria-hidden="true" class="font-mono text-xs">/</span>
          <span aria-current="page" class="text-subtle">${display}</span>
        </nav>
        ${body}
      </main>
    </div>
  </div>`
}

function tabs(items, selected, name) {
  return `<div role="group" aria-label="${clean(name)}" class="mb-6 flex flex-wrap gap-2">${items.map(t => `<button type="button" aria-pressed="${selected === t}" data-act="${name}:${clean(t)}" class="btn ${selected === t ? '' : 'btn-soft'}">${clean(t)}</button>`).join('')}</div>`
}

function memberHome() {
  const currentUser = member()
  const personalSchedules = getPersonalUpcomingSchedules({
    user: currentUser,
    events: read('events'),
    crewDirectory: read('crew'),
    services: read('services'),
    monthWeeks: getMonthWeeks(),
  })
  const personalProjects = getPersonalActiveProjects({
    user: currentUser,
    projects: read('projects'),
    crewDirectory: read('crew'),
  })
  const docs = published('media')
  const slideCount = docs.length
  const slideIdx = slideCount ? ((state.docSlide % slideCount) + slideCount) % slideCount : 0
  const activeDoc = docs[slideIdx] || null

  const entries = [
    ['service-guide', 'Service Guide', 'Review guidelines for your assigned service positions.'],
    ['schedule', 'Upcoming Schedule & Project', 'Review song lists, full service roster, and team projects.'],
    ['learning', 'Learning Center', 'Build practical production skills and complete module tests.'],
  ]

  const upcomingSchedulePanel = panel(`${sub('Upcoming Schedule')}${personalSchedules.length
    ? personalSchedules.map(r => `<div class="border-t border-line py-3 first:border-t-0 first:pt-0">
        <p class="font-mono text-xs uppercase tracking-wide text-subtle">${r.dateLabel ? `${clean(r.dateLabel)} · ` : ''}${clean(r.session)}${r.time ? ` · ${clean(r.time)}` : ''}</p>
        <div class="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p class="font-bold text-ink">${clean(r.service)}</p>
          ${r.positions.length ? `<span class="badge">${clean(r.positions.join(' · '))}</span>` : ''}
        </div>
      </div>`).join('')
    : '<p class="text-sm text-subtle">No upcoming schedule.</p>'}<div class="mt-4">${link('View all schedules', '#/member/schedule', 'btn-soft')}</div>`)

  const activeProjectsPanel = personalProjects.length
    ? panel(`${sub('Active Projects')}${personalProjects.map(r => `<div class="border-t border-line py-3 first:border-t-0 first:pt-0"><div class="flex flex-wrap items-center justify-between gap-2"><p class="font-bold text-ink">${clean(r.Title)}</p>${tag(r.Status)}</div><p class="mt-1 text-sm text-subtle">${clean(r.PIC || '—')} · ${r['Due Date'] ? clean(stamp(r['Due Date'])) : clean(r.Timeline || '')}</p></div>`).join('')}<div class="mt-4">${link('View projects', '#/member/schedule', 'btn-soft')}</div>`)
    : ''

  const documentationShowcase = activeDoc
    ? `<section class="mt-9">
        <div class="panel grid items-center gap-8 p-6 md:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
          <div class="flex flex-col justify-center">
            <div class="eyebrow mb-3 text-subtle">Documentation</div>
            <div class="flex min-h-[calc(clamp(1.95rem,3.8vw,3.35rem)*2.12)] items-center"><h2 class="heading">${clean(activeDoc.Title)}</h2></div>
            ${text(activeDoc.Description || 'Recent NEXTGEN multimedia department activity documentation.', 'copy-justify mt-4 min-h-[3.5rem] text-sm md:text-base')}
          </div>
          <div class="relative min-w-0 select-none ${slideCount > 1 ? 'cursor-grab active:cursor-grabbing' : ''}" data-doc-slider>
            <div class="overflow-hidden rounded-[20px] border border-line/80 bg-surface p-2 shadow-[0_12px_32px_-14px_rgba(20,20,20,0.16)]">
              <div class="pointer-events-none overflow-hidden rounded-[14px]">
                ${photo(activeDoc.Image, activeDoc.Title, 'aspect-[4/3] w-full')}
              </div>
            </div>
            ${slideCount > 1 ? `<div class="absolute right-3.5 bottom-3.5 flex items-center gap-1.5 rounded-full bg-ink/80 px-2.5 py-1.5 backdrop-blur-xs sm:right-5 sm:bottom-5 sm:px-3" role="tablist" aria-label="Documentation slides">
              ${docs.map((d, i) => `<button type="button" role="tab" aria-selected="${i === slideIdx}" aria-label="Slide ${i + 1}: ${clean(d.Title)}" data-act="doc-slide:${i}" class="h-2 rounded-full transition-all ${i === slideIdx ? 'w-5 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'}"></button>`).join('')}
            </div>` : ''}
          </div>
        </div>
      </section>`
    : `<section class="mt-9">${sub('Latest Documentation')}${empty('No documentation yet.')}</section>`

  return `<section class="mb-6 bg-ink px-5 py-7 text-white md:px-8 md:py-9">
    <div class="eyebrow mb-3 text-subtle-dark">Member Overview</div>
    <h1 class="heading" id="page-heading" tabindex="-1">Welcome, ${clean(currentUser?.Name.split(' ')[0])}.</h1>
    <p class="mt-2.5 text-sm text-subtle-dark">${clean(currentUser?.['Service levels']?.join(' · ') || 'Multimedia Team')} · ${clean(stamp(new Date()))}</p>
    <div class="mt-6 flex flex-wrap items-center gap-3 border-t border-white/15 pt-4 text-sm text-neutral-200">
      <span class="border border-white/30 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-white">Announcement</span>
      <span>Review the run of show before this week’s rehearsal.</span>
    </div>
  </section>
  ${grid([
    ['Vision', 'Help our church engage with worship and teaching through thoughtful multimedia.'],
    ['Mission', 'Support every service with reliable production, clear communication, and careful preparation.'],
    ['Values', 'Serve together. Practice consistently. Take care of people and equipment.'],
  ].map(([a, b]) => panel(`${sub(a)}${text(b)}`)).join(''))}
  <section class="mt-9">${personalProjects.length ? grid(upcomingSchedulePanel + activeProjectsPanel, 'md:grid-cols-2') : upcomingSchedulePanel}</section>
  ${documentationShowcase}
  <section class="mt-9">${sub('Explore the workspace')}${grid(entries.map(([id, label, desc]) => `<div class="panel flex flex-col justify-between"><div><h3 class="text-lg font-bold tracking-[-.02em]">${label}</h3>${text(desc, 'mt-2 text-sm')}</div><div class="mt-5">${link('Open', `#/member/${id}`, 'btn-navy')}</div></div>`).join(''))}</section>`
}

function department() {
  const positions = read('structure').filter(r => r.Status === 'Active')
  const divisionList = externalState.divisions || divisions
  const pCard = p => `<div class="relative flex flex-col items-center justify-center gap-2.5 border border-line bg-surface px-4 py-5 text-center">${avatar(p.Name)}<div class="min-w-0 max-w-full"><p class="truncate font-bold">${clean(p.Role)}</p><p class="truncate text-sm text-subtle">${clean(p.Name)}</p></div></div>`
  return titleBlock('Our team', 'About Department', 'Meet the people coordinating NEXTGEN production and its divisions.') +
    `<section class="panel text-center">${sub('Organizational structure')}${positions.length ? `<div class="mx-auto grid max-w-sm">${pCard(positions[0])}</div>${positions.length > 1 ? `<div class="mx-auto h-6 w-px bg-border"></div><div class="mx-auto hidden h-px w-3/4 bg-border xl:block"></div><div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-3">${positions.slice(1).map(p => `<div><div class="mx-auto hidden h-6 w-px bg-border xl:block"></div>${pCard(p)}</div>`).join('')}</div>` : ''}` : empty('No positions assigned')}</section>` +
    `<section class="mt-8">${sub('Divisions & Roles')}${grid(divisionList.map(d => panel(`<div class="badge mb-3" style="border-left:3px solid ${d.color}">${clean(d.name)}</div><h3 class="text-lg font-bold">${clean(d.role)}</h3>${text(d.detail, 'mt-2 text-sm')}<ul class="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">${d.tasks.map(t => `<li>${clean(t)}</li>`).join('')}</ul><div class="mt-4 border-t border-line pt-3 text-sm"><span class="text-subtle">PIC:</span> <strong>${clean(d.pic)}</strong></div>`)).join(''), 'md:grid-cols-2')}</section>`
}

function guide() {
  const allPublished = published('guidelines')
  const { assignedPositions, matchedGuidelines } = getGuidelinesForUser({
    user: member(),
    events: read('events'),
    projects: read('projects'),
    crewDirectory: read('crew'),
    positionGuidelines: allPublished,
  })
  const positionNames = allPublished.map(g => g.Position).filter(Boolean)
  const filterItems = ['assigned', ...positionNames]
  const activeFilter = filterItems.includes(state.guidePos) ? state.guidePos : 'assigned'
  const visibleGuides = activeFilter === 'assigned'
    ? matchedGuidelines
    : allPublished.filter(g => g.Position === activeFilter).map(g => ({ ...g, items: list(g.Guidelines) }))

  const filterBar = `<div role="group" aria-label="Position guidelines filter" class="mb-6 flex flex-wrap gap-2">
    <button type="button" aria-pressed="${activeFilter === 'assigned'}" data-act="guidePos:assigned" class="btn ${activeFilter === 'assigned' ? '' : 'btn-soft'}">My Assigned Positions${assignedPositions.length ? ` (${assignedPositions.length})` : ''}</button>
    ${positionNames.map(pos => `<button type="button" aria-pressed="${activeFilter === pos}" data-act="guidePos:${clean(pos)}" class="btn ${activeFilter === pos ? '' : 'btn-soft'}">${clean(pos)}</button>`).join('')}
  </div>`

  const cards = visibleGuides.length
    ? `<div class="grid gap-5">${visibleGuides.map(g => `<article class="panel">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div>
            <h2 class="subheading">${clean(g.Position)}</h2>
            ${g.matchedForPositions?.length ? `<p class="mt-1 text-xs text-subtle">Assigned role: ${clean(g.matchedForPositions.join(', '))}</p>` : ''}
          </div>
          <span class="badge">Position Guidelines</span>
        </div>
        <ul class="copy-justify space-y-2.5 text-sm leading-relaxed text-ink">
          ${(g.items || list(g.Guidelines)).map(item => `<li class="flex items-start gap-2.5 border-t border-line/70 pt-2.5 first:border-t-0 first:pt-0"><span class="mt-2 size-1.5 shrink-0 rounded-full bg-ink" aria-hidden="true"></span><span>${clean(item)}</span></li>`).join('')}
        </ul>
        ${g.Notes ? `<div class="copy-justify mt-5 border-t border-line pt-3.5 text-sm text-subtle"><strong class="text-ink">Notes:</strong> ${clean(g.Notes)}</div>` : ''}
      </article>`).join('')}</div>`
    : empty(
      activeFilter === 'assigned' ? 'No assigned position guidelines yet.' : 'No guidelines published for this position.',
      activeFilter === 'assigned'
        ? 'Once you are assigned to a service schedule or project, the guidelines for your position will appear here automatically. You can also browse guidelines by position above.'
        : 'Select another position above.',
    )

  return titleBlock('Prepare & serve', 'Service Guide', 'Position-based service guidelines. Your guidelines update automatically based on your assigned position.') + filterBar + cards
}

function schedule() {
  const songCategories = ['Cornerstone', 'Teens', 'Kids']
  const monthWeeks = getMonthWeeks()
  const activeWeekObj = monthWeeks.find(w => w.week === state.scheduleWeek) || monthWeeks[0]
  const activeWeekNum = activeWeekObj?.week || 1
  const rosterGroups = getAllWeeklySchedules({
    events: read('events'),
    services: read('services'),
    weekObj: activeWeekObj,
  })
  const projects = getAllProjects({ projects: read('projects') })

  const renderServiceRoster = group => {
    const dateLabel = activeWeekObj ? activeWeekObj[group.dayKey] : ''
    const tbody = group.sessions.map((s, sIdx) =>
      s.crew.map((person, pIdx) => {
        const divider = sIdx > 0 && pIdx === 0 ? 'border-t-2 border-border' : 'border-t border-line'
        const sesiCell = pIdx === 0
          ? `<td rowspan="${s.crew.length}" class="border-l border-line bg-paper/45 px-4 py-3 text-center align-middle"><div class="text-base font-extrabold tracking-[-.01em] text-ink">${clean(s.label)}</div><div class="mt-1 font-mono text-sm font-medium text-subtle">${clean(s.time)}</div></td>`
          : ''
        return `<tr class="${divider}"><td class="px-4 py-2.5 font-medium text-ink">${clean(person.nama)}</td><td class="px-4 py-2.5 text-subtle">${clean(person.posisi)}</td>${sesiCell}</tr>`
      }).join(''),
    ).join('')

    return `<div class="mb-6 last:mb-0">
      <div class="mb-2.5 flex flex-wrap items-center gap-2.5">
        <h3 class="text-base font-bold tracking-[-.01em] text-ink">${clean(group.service)}</h3>
        ${dateLabel ? `<span class="badge !px-3 !py-1.5 !text-sm !tracking-normal">${clean(dateLabel)}</span>` : ''}
      </div>
      <div class="overflow-x-auto border border-line bg-surface">
        <table class="w-full border-collapse text-left text-sm">
          <thead class="border-b border-line bg-paper">
            <tr>
              <th scope="col" class="w-[40%] px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-subtle">Nama</th>
              <th scope="col" class="w-[38%] px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-subtle">Posisi</th>
              <th scope="col" class="w-[22%] border-l border-line px-4 py-2.5 text-center font-mono text-xs font-medium uppercase tracking-wider text-subtle">Sesi</th>
            </tr>
          </thead>
          <tbody>${tbody}</tbody>
        </table>
      </div>
    </div>`
  }

  return `<div class="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <div class="eyebrow mb-2.5 text-subtle">Planning</div>
        <h1 class="heading" tabindex="-1" id="page-heading">Upcoming Schedule & Project</h1>
        ${text('Set lists, weekly service roster, and production projects.', 'mt-3')}
      </div>
      <label class="inline-flex shrink-0 items-center gap-2 text-sm font-bold">
        <span class="sr-only">Select week</span>
        ${searchableSelect({ options: monthWeeks.map(w => ({ value: String(w.week), label: w.label })), value: String(activeWeekNum), placeholder: 'Select week…', cls: 'min-w-[150px]', valueAttrs: 'data-input="scheduleWeek"', ariaLabel: 'Select week' })}
      </label>
    </div>` +
    `<section>${sub('Song List')}${grid(songCategories.map(category => {
      const songs = getAllWeeklySongs({ songs: read('songs'), week: activeWeekNum, category })
      return panel(`<h3 class="subheading mb-3">${category}</h3><ol class="list-decimal space-y-2 pl-5 text-sm">${songs.map(s => `<li>${clean(s)}</li>`).join('') || '<li>No songs published for this week.</li>'}</ol>`)
    }).join(''), 'md:grid-cols-3')}</section>` +
    `<section class="mt-9">
      <div class="panel">
        <div class="mb-5 border-b border-line pb-4">
          <h2 class="subheading">Upcoming Events</h2>
        </div>
        <div>
          ${rosterGroups.length ? rosterGroups.map(renderServiceRoster).join('') : empty('No schedule for this week.', 'Select another week to view the service roster.')}
        </div>
      </div>
    </section>` +
    `<section class="mt-9">
      ${sub('Production / Projects')}
      ${projects.length
        ? table(
          ['No', 'Nama Project', 'PIC', 'Start Date', 'Due Date'],
          projects.map((r, i) => [
            `<span class="font-mono text-xs text-subtle">${i + 1}</span>`,
            `<span class="font-bold text-ink">${clean(r.Title)}</span>`,
            clean(r.PIC || r.Team || '—'),
            r['Start Date'] ? clean(stamp(r['Start Date'])) : '—',
            r['Due Date'] ? clean(stamp(r['Due Date'])) : clean(r.Timeline || '—'),
          ]),
        )
        : empty('No production projects yet.')}
    </section>`
}

function historyTable(rows, showMember = false) {
  return rows.length ? table(['Session', ...(showMember ? ['Member'] : []), 'Date', 'Time', 'Service level', 'Status'], rows.map(r => [clean(r.title), ...(showMember ? [clean(get('users', r.user)?.Name || 'Former member')] : []), clean(stamp(r.date)), clean(r.time), clean(r.service), tag(r.status)])) : empty('No attendance records yet.', 'Completed demo check-ins will appear here.')
}

function attendance() {
  const rows = state.records.filter(r => r.user === state.user)
  const activeSessions = read('sessions').filter(r => r.Status === 'Open')
  const stats = summarizeAttendance(rows)
  const sessionInfo = activeSessions.length
    ? activeSessions.map(s => `<div class="border-t border-line py-3 first:border-t-0 first:pt-0"><div class="flex flex-wrap items-center justify-between gap-2"><p class="font-bold">${clean(s.Title)}</p>${tag(s.Service)}</div><p class="mt-1 font-mono text-xs uppercase tracking-wide text-subtle">${clean(stamp(s.Date))} · ${formattedTime(s.Start)}–${formattedTime(s.End)}</p><p class="mt-1 text-sm text-subtle">On-time deadline: <strong>${formattedTime(s['On-time threshold'])}</strong></p></div>`).join('')
    : text('No active attendance session right now.', 'text-sm')
  return titleBlock('Check in', 'Attendance', 'Scan the session QR displayed at church. Only active, valid session QR codes are accepted.') +
    grid(
      panel(`${sub('Active sessions')}${sessionInfo}<div class="mt-5 flex flex-wrap gap-2">${act('Scan QR Code', 'scanner', 'btn-navy')}</div>`) +
      panel(`${sub('Your attendance')}<div class="grid grid-cols-2 gap-3">${stat('Check-ins', stats.total)}${stat('On Time', stats.onTime)}${stat('Late', stats.late)}${stat('On Time Rate', `${stats.onTimePct}%`)}</div>`),
      'lg:grid-cols-2',
    ) +
    `<section class="mt-9">${sub('Attendance History')}${historyTable(rows)}</section>`
}

function sop() {
  const categories = ['All', 'Operating rules', 'Equipment', 'Procedures', 'Technical']
  const items = read('procedures')
    .filter(r => r.Status === 'Published' && r.isPublished === true && r.audience === 'internal')
    .filter(r => state.category === 'All' || r.Category === state.category)
  return titleBlock('Operations', 'Standard Operating Procedures', 'Quick references for safe, consistent equipment operation.') +
    tabs(categories, state.category, 'category') +
    grid(items.map((r, i) => `<article class="card-media flex flex-col">
      <div class="card-media-thumb">${thumbnail(i % 3)}</div>
      <div class="flex flex-1 flex-col pt-4">
        <div class="mb-3 flex flex-wrap gap-2">${tag(r.Category)}</div>
        <h2 class="subheading">${clean(r.Title)}</h2>
        ${text(r.Instructions, 'copy-justify my-3 text-sm')}
        <div class="mt-auto pt-2">${act('Open SOP', `procedure:${r.id}`, 'btn-navy')}</div>
      </div>
    </article>`).join('') || empty('No procedures in this category.'))
}

const recordQuiz = id => results.find(r => r.user === state.user && r.quiz === id)

function learning() {
  const modules = published('materials')
  const m = modules.find(r => r.id === state.drill)
  if (m) return `${act('Back to Learning Center', 'module:', 'btn-soft')}<div class="mt-5">${titleBlock(m.Division, m.Title, m.Description)}</div>${panel(`${sub('Learning materials & instructions')}<ol class="copy-justify list-decimal space-y-2 pl-5 text-sm">${list(m.Instructions).map(x => `<li>${clean(x)}</li>`).join('')}</ol>`)}<section class="mt-7">${sub('Module tests')}${grid(published('quizzes').filter(q => q.Module === m.Title).map(q => { const r = recordQuiz(q.id); return panel(`<h3 class="text-lg font-bold">${clean(q.Test)}</h3>${text(r ? `Completed · Score: ${r.score}%` : 'One attempt · No time limit', 'my-3 text-sm')}${act(r ? 'View result' : `Start ${q.Test.toLowerCase()}`, `quiz:${q.id}`, r ? 'btn-soft' : 'btn-whatsapp')}`) }).join('') || empty('No tests published.'), 'md:grid-cols-2')}</section>`
  return titleBlock('Skills development', 'Learning Center', 'Explore technical modules, practice practical skills, and track your progress.') + tabs(['All', ...divisions.map(d => d.name)], state.learning, 'learning') + grid(modules.filter(r => state.learning === 'All' || r.Division === state.learning).map((x, i) => `<article class="card-media flex flex-col"><div class="card-media-thumb">${thumbnail(i % 3)}</div><div class="flex flex-1 flex-col pt-4"><div class="mb-3 flex flex-wrap gap-2">${tag(x.Division)}${tag(x.Difficulty)}</div><h2 class="subheading">${clean(x.Title)}</h2>${text(x.Description, 'copy-justify my-3 text-sm')}<div class="mt-auto pt-2">${act('Open module', `module:${x.id}`, 'btn-navy')}</div></div></article>`).join('') || empty('No learning modules in this division.'))
}

function rankings() {
  const usersById = Object.fromEntries(read('users').map(u => [u.id, u]))
  const ranks = aggregateAnnualLeaderboard({
    attempts: results,
    usersById,
    divisionsList: divisions,
    year: state.annual,
  })
  const max = Math.max(100, ...ranks.map(r => r.totalScore))
  return titleBlock('Annual scores', 'Leaderboard', 'Rankings use verified scores from completed tests per calendar year, with each division shown as its own segment.') + `<div class="panel"><div class="mb-5 flex flex-wrap items-center justify-between gap-4"><div class="flex flex-wrap gap-2">${divisions.map(d => `<span class="badge"><span class="size-2.5 shrink-0" style="background:${d.color}"></span>${d.name}</span>`).join('')}</div><label class="inline-flex items-center gap-2 text-sm font-bold">Year ${searchableSelect({ options: [...new Set([year - 2, year - 1, year, year + 1, 2026, 2027])].sort().map(String), value: String(state.annual), placeholder: 'Year…', cls: 'w-[120px]', valueAttrs: 'data-input="annual"', ariaLabel: 'Select year' })}</label></div>
  ${ranks.length ? `<ol class="grid">${ranks.map((r, i) => { const parts = divisions.map(d => r.divisionScores[d.name] || 0); return `<li class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t border-line py-4 md:grid-cols-[36px_minmax(150px,1fr)_minmax(160px,1.3fr)_75px]"><span class="font-mono text-sm text-subtle">${String(i + 1).padStart(2, '0')}</span><div class="flex min-w-0 items-center gap-2.5">${avatar(r.displayName)}<strong class="truncate">${clean(r.displayName)}</strong></div><div class="col-span-full row-start-2 md:col-span-1 md:row-auto"><div class="flex h-3 w-full overflow-hidden border border-line bg-paper" role="img" aria-label="${parts.map((p, j) => `${divisions[j].name}: ${p}`).join(', ')}">${parts.map((p, j) => `<span style="width:${p / max * 100}%;background:${divisions[j].color}" title="${divisions[j].name}: ${p}"></span>`).join('')}</div></div><span class="col-start-3 row-start-1 text-right font-mono text-sm font-medium md:col-start-4 md:row-auto">${r.totalScore} pts</span></li>` }).join('')}</ol>` : empty('No scores for this year.', 'Select a different annual period to see completed results.')}</div>`
}

const memberPages = {
  overview: memberHome,
  home: memberHome,
  about: department,
  department,
  'service-guide': guide,
  guide,
  schedule,
  attendance,
  sop,
  learning,
  leaderboard: rankings,
}

const toTimeInputValue = value => {
  const m = String(value || '').trim().match(/^(\d{1,2})[:.](\d{2})/)
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''
}
const formatWibTime = value => {
  const m = String(value || '').trim().match(/^(\d{1,2})[:.](\d{2})/)
  return m ? `${m[1].padStart(2, '0')}.${m[2]} WIB` : String(value || '').trim()
}
const parseCrewRows = value => {
  const rows = list(value).map(line => {
    const [nama = '', posisi = ''] = line.split('|').map(x => x.trim())
    return { nama, posisi }
  }).filter(r => r.nama || r.posisi)
  return rows.length ? rows : [{ nama: '', posisi: '' }]
}
const masterOptions = refKey => {
  if (refKey === 'crew') {
    const names = read('crew').filter(r => r.Status !== 'Inactive').map(r => r.Name)
    return [...new Set(names.filter(Boolean))].sort((a, b) => a.localeCompare(b))
  }
  if (refKey === 'person') {
    const crewNames = read('crew').filter(r => r.Status !== 'Inactive').map(r => r.Name)
    const userNames = read('users').filter(u => u.Status !== 'Deactivated').map(u => u.Name)
    return [...new Set([...crewNames, ...userNames].filter(Boolean))].sort((a, b) => a.localeCompare(b))
  }
  if (refKey === 'positions') {
    const names = read('positions').filter(r => r.Status !== 'Inactive').map(r => r.Name)
    return [...new Set(names.filter(Boolean))].sort((a, b) => a.localeCompare(b))
  }
  if (refKey === 'divisions') {
    const active = read('divisions').filter(d => d.Status !== 'Inactive').map(d => d.Name)
    return active.length ? active : divisions.map(d => d.name)
  }
  if (refKey === 'levels') {
    const active = read('levels').filter(l => l.Status !== 'Inactive').map(l => l.Name)
    return active.length ? active : levels
  }
  if (refKey === 'services') {
    const active = read('services').filter(s => s.Status !== 'Inactive').map(s => s.Name)
    return active.length ? active : ['Cornerstone', 'Teens', 'Kids - Nginden', 'Kids - Manyar', 'Kids - Citraland']
  }
  if (refKey === 'materials') {
    return read('materials').map(m => m.Title).filter(Boolean)
  }
  if (refKey === 'songs') {
    const names = read('song-library').filter(s => s.Status !== 'Inactive').map(s => s.Title)
    return [...new Set(names.filter(Boolean))].sort((a, b) => a.localeCompare(b))
  }
  return []
}

function searchableSelect({ name = '', options = [], value = '', placeholder = 'Search or select…', required = false, cls = '', valueAttrs = '', ariaLabel = '' }) {
  const normalized = options.map(opt => (typeof opt === 'string' ? { value: opt, label: opt } : { value: String(opt.value), label: String(opt.label) }))
  const strVal = String(value ?? '')
  if (strVal && !normalized.some(o => o.value === strVal)) {
    normalized.unshift({ value: strVal, label: strVal })
  }
  const active = normalized.find(o => o.value === strVal)
  const selectedVal = active ? active.value : ''
  const selectedLabel = active ? active.label : ''
  return `<div class="combo relative ${cls}" data-combo>
    <input type="hidden" ${name ? `name="${clean(name)}"` : ''} value="${clean(selectedVal)}" data-combo-value ${valueAttrs}>
    <input type="text" class="field pr-9" data-combo-input autocomplete="off" value="${clean(selectedLabel)}" placeholder="${clean(placeholder)}" ${required ? 'required' : ''} ${ariaLabel ? `aria-label="${clean(ariaLabel)}"` : ''} role="combobox" aria-autocomplete="list" aria-expanded="false">
    <span class="pointer-events-none absolute inset-y-0 right-0 flex w-9 items-center justify-center text-subtle" aria-hidden="true">${icon('down', 15)}</span>
    <div class="combo-menu fixed z-[100] hidden max-h-56 overflow-y-auto border border-border bg-surface py-1 shadow-xl" data-combo-menu role="listbox">
      ${normalized.map(o => `<button type="button" role="option" class="combo-opt" data-combo-opt data-value="${clean(o.value)}" data-label="${clean(o.label)}" aria-selected="${o.value === selectedVal ? 'true' : 'false'}">${clean(o.label)}</button>`).join('')}
      <div class="combo-empty hidden px-3 py-2 text-xs text-subtle" data-combo-empty>No matching options.</div>
    </div>
  </div>`
}

const crewRowHtml = (nama = '', posisi = '') => {
  const crewOpts = masterOptions('crew')
  const posOpts = masterOptions('positions')
  return `<div class="crew-row grid grid-cols-1 items-center gap-2 border-b border-line/70 pb-2.5 last:border-b-0 last:pb-0 sm:grid-cols-[1fr_1fr_auto] sm:border-b-0 sm:pb-0">
  ${searchableSelect({ name: 'crewNama', options: crewOpts, value: nama, placeholder: 'Cari nama…', valueAttrs: 'data-crew-nama', ariaLabel: 'Nama pelayan' })}
  ${searchableSelect({ name: 'crewPosisi', options: posOpts, value: posisi, placeholder: 'Cari posisi…', valueAttrs: 'data-crew-posisi', ariaLabel: 'Posisi pelayan' })}
  <button type="button" data-act="remove-crew" class="btn btn-outline !min-h-10 justify-self-end !px-3 sm:!min-h-11 sm:justify-self-auto" aria-label="Hapus baris pelayan">${icon('close', 14)}</button>
</div>`
}

const songRowHtml = (songTitle = '') => {
  const songOpts = masterOptions('songs')
  return `<div class="song-row grid grid-cols-[1fr_auto] items-center gap-2">
  ${searchableSelect({ name: 'songItem', options: songOpts, value: songTitle, placeholder: 'Cari lagu…', ariaLabel: 'Judul lagu' })}
  <button type="button" data-act="remove-song" class="btn btn-outline !min-h-11 !px-3" aria-label="Hapus lagu">${icon('close', 14)}</button>
</div>`
}

function field(name, type = 'text', value = '', required = true, attrs = '') {
  const label = `<span class="block text-sm font-bold text-ink">${clean(name)}</span>`
  const base = `name="${clean(name)}" class="field${type === 'password' ? ' pr-11' : ''}" ${required ? 'required' : ''} ${attrs}`
  if (type === 'crew') {
    const rows = parseCrewRows(value)
    return `<fieldset class="grid gap-2 border border-border p-3"><legend class="px-1 text-sm font-bold text-ink">${clean(name)}</legend><div class="hidden grid-cols-[1fr_1fr_auto] gap-2 text-xs font-mono uppercase tracking-wide text-subtle sm:grid"><span>Nama (Crew Directory)</span><span>Posisi (Position Master)</span><span class="w-10"></span></div><div data-crew-list class="grid gap-2.5 sm:gap-2">${rows.map(r => crewRowHtml(r.nama, r.posisi)).join('')}</div><div class="flex flex-wrap items-center justify-between gap-2 pt-1">${act('Add crew member', 'add-crew', 'btn-soft !min-h-9 !px-3 !py-1.5 text-xs')}<span class="text-xs text-subtle">Kelola daftar di Crew Directory &amp; Position Management</span></div></fieldset>`
  }
  if (type === 'songlist') {
    const rows = list(value)
    const items = rows.length ? rows : ['']
    return `<fieldset class="grid gap-2 border border-border p-3"><legend class="px-1 text-sm font-bold text-ink">${clean(name)}</legend><div data-song-list class="grid gap-2">${items.map(s => songRowHtml(s)).join('')}</div><div class="flex flex-wrap items-center justify-between gap-2 pt-1">${act('Add song', 'add-song', 'btn-soft !min-h-9 !px-3 !py-1.5 text-xs')}<span class="text-xs text-subtle">Kelola daftar lagu di Song Library</span></div></fieldset>`
  }
  if (type.startsWith('ref:')) {
    const refKey = type.slice(4)
    const opts = masterOptions(refKey)
    return `<label class="grid gap-1.5">${label}${searchableSelect({ name, options: opts, value: value || '', placeholder: `Cari ${name.toLowerCase()}…`, required })}</label>`
  }
  const inputVal = type === 'time' ? toTimeInputValue(value) : value
  let control = type === 'textarea'
    ? `<textarea rows="3" ${base}>${clean(value)}</textarea>`
    : type.includes('|')
      ? searchableSelect({ name, options: type.split('|'), value: value || type.split('|')[0], placeholder: `Cari ${name.toLowerCase()}…`, required })
      : type === 'password'
        ? `<div class="relative"><input type="password" ${base} value="${clean(value)}"><button type="button" data-act="toggle-pw" aria-label="Show password" aria-pressed="false" class="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-subtle transition-colors hover:text-ink">${icon('eye', 18)}</button></div>`
        : `<input type="${type === 'image' ? 'file' : type}" ${base} ${type === 'image' ? 'accept="image/png,image/jpeg,image/webp" data-upload' : `value="${clean(inputVal)}"`}>`
  if (type === 'levels') {
    const levelNames = read('levels').length ? read('levels').map(l => l.Name) : levels
    return `<fieldset class="border border-border px-3 pb-2"><legend class="px-1 text-sm font-bold text-ink">${clean(name)}</legend><div class="flex flex-wrap gap-x-4">${levelNames.map(x => `<label class="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-black" name="${clean(name)}" value="${clean(x)}" ${value?.includes(x) ? 'checked' : ''}>${clean(x)}</label>`).join('')}</div></fieldset>`
  }
  if (type === 'divisions') {
    const divNames = read('divisions').length ? read('divisions').map(d => d.Name) : divisions.map(d => d.name)
    return `<fieldset class="border border-border px-3 pb-2"><legend class="px-1 text-sm font-bold text-ink">${clean(name)}</legend><div class="flex flex-wrap gap-x-4">${divNames.map(x => `<label class="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-black" name="${clean(name)}" value="${clean(x)}" ${value?.includes(x) ? 'checked' : ''}>${clean(x)}</label>`).join('')}</div></fieldset>`
  }
  return `<label class="grid gap-1.5">${label}${control}</label>`
}

const stat = (label, value) => `<div class="min-w-0 border border-line bg-surface p-4"><p class="text-xs font-mono uppercase tracking-wider text-subtle">${clean(label)}</p><p class="mt-2 text-3xl font-extrabold tracking-tight">${clean(value)}</p></div>`

const table = (heads, rows) => `<div class="overflow-x-auto border border-line bg-surface" tabindex="0" role="region" aria-label="Data table"><table class="w-full border-collapse text-left text-sm"><thead class="border-b border-line bg-paper"><tr>${heads.map(h => `<th scope="col" class="px-4 py-3 text-xs font-mono font-medium uppercase tracking-wider text-subtle">${clean(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="border-t border-line transition-colors hover:bg-paper/60">${r.map(v => `<td class="px-4 py-3 align-middle">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`

function overview() {
  const metrics = [
    ['Active users', read('users').filter(x => x.Status === 'Active').length],
    ['Upcoming services', read('sermons').filter(x => x.Date >= iso() && x.Status === 'Upcoming').length],
    ['Open sessions', read('sessions').filter(x => x.Status === 'Open').length],
    ['Recorded scores', results.length],
  ]
  const shortcuts = [
    ['users', 'User Management', 'Manage member accounts, roles, and status.'],
    ['sermons', 'Sermon Management', 'Schedule upcoming sermons and replay links.'],
    ['sessions', 'Attendance Management', 'Create check-in sessions and review logs.'],
    ['quizzes', 'Quiz & Questions', 'Maintain pre-tests, post-tests, and scores.'],
  ]
  return titleBlock('NEXTGEN / Console', 'Dashboard Overview', 'Manage content, support members, and track multimedia operations.') +
    grid(metrics.map(([a, b]) => stat(a, b)).join(''), 'grid-cols-2 xl:grid-cols-4') +
    `<section class="panel mt-6">${sub('Learning scores by division')}${divisions.map(d => { const count = results.filter(r => r.division === d.name).length; return `<div class="mb-3 grid grid-cols-[100px_1fr_36px] items-center gap-3 text-sm"><span class="truncate font-medium">${d.name}</span><div class="h-3 border border-line bg-paper"><div class="h-full" style="background:${d.color};width:${100 * count / Math.max(results.length, 1)}%"></div></div><span class="text-right font-mono text-xs text-subtle">${count}</span></div>` }).join('')}</section>` +
    `<section class="mt-7">${sub('Quick actions')}${grid(shortcuts.map(([id, label, desc]) => `<a class="panel block transition-colors hover:border-ink" href="#/admin/${id}"><h3 class="font-bold">${label}</h3>${text(desc, 'mt-1.5 text-sm')}</a>`).join(''), 'sm:grid-cols-2 xl:grid-cols-4')}</section>`
}

const storeKey = key => key === 'roles' ? 'users' : key

function adminTable(key) {
  const data = read(storeKey(key)), [singular, spec] = schemas[key], headers = spec.map(s => s.split(':')[0])
  const cols = key === 'users' ? headers : key === 'media' ? ['Title', 'Image', 'Size', 'Status'] : headers.filter((_, i) => i < 4 || headers[i] === 'Status').slice(0, 5)
  const options = [...new Set(data.map(r => r.Status).filter(Boolean))]
  const matched = data.filter(r => Object.values(r).join(' ').toLowerCase().includes(state.query.toLowerCase()) && (state.filter === 'All' || r.Status === state.filter)).sort((a, b) => nameOf(a).localeCompare(nameOf(b)) * (state.sort === 'asc' ? 1 : -1))
  const pages = Math.max(1, Math.ceil(matched.length / 5)); state.page = Math.min(state.page, pages)
  const label = admin.find(x => x[0] === key)[1]
  const toolbar = `<div class="mb-4 flex flex-wrap items-end gap-3"><label class="grid min-w-[200px] grow gap-1.5 text-sm font-bold">Search<input class="field" type="search" data-input="search" placeholder="Search records" value="${clean(state.query)}"></label><label class="grid gap-1.5 text-sm font-bold">Status${searchableSelect({ options: ['All', ...options], value: state.filter, placeholder: 'Status…', cls: 'min-w-[140px]', valueAttrs: 'data-input="filter"', ariaLabel: 'Filter by status' })}</label><label class="grid gap-1.5 text-sm font-bold">Sort by name${searchableSelect({ options: [{ value: 'asc', label: 'A–Z' }, { value: 'desc', label: 'Z–A' }], value: state.sort, placeholder: 'Sort…', cls: 'min-w-[120px]', valueAttrs: 'data-input="sort"', ariaLabel: 'Sort by name' })}</label>${key === 'roles' ? '' : act(`Add ${singular.toLowerCase()}`, `edit:${key}`, 'btn-whatsapp')}</div>`
  const isUserTable = key === 'users' || key === 'roles'
  return titleBlock('Administration', label, `${matched.length} matching ${matched.length === 1 ? 'record' : 'records'} · Demo data for this session`) +
    toolbar +
    (matched.length ? table([...cols, 'Actions'], matched.slice((state.page - 1) * 5, state.page * 5).map(r => [...cols.map(c => c === 'Status' ? tag(r[c]) : c === 'Image' && r[c] ? photo(r[c], r.Title, '!h-12 !w-20 border border-line') : clean(Array.isArray(r[c]) ? r[c].join(', ') || '—' : r[c] || '—')), `<div class="flex flex-wrap gap-1.5">${act('View', `view:${key}:${r.id}`, 'btn-soft !min-h-9 !px-3 !py-1.5')}${act('Edit', `edit:${key}:${r.id}`, 'btn-navy !min-h-9 !px-3 !py-1.5')}${isUserTable ? (r.Status === 'Deactivated' ? act('Activate', `activate:${key}:${r.id}`, 'btn-whatsapp !min-h-9 !px-3 !py-1.5') : act('Deactivate', `deactivate:${key}:${r.id}`, 'btn-danger !min-h-9 !px-3 !py-1.5')) : act('Delete', `delete:${key}:${r.id}`, 'btn-danger !min-h-9 !px-3 !py-1.5')}</div>`])) : empty('No matching records.', 'Change your filters or add a record.')) +
    `<div class="mt-4 flex flex-wrap items-center justify-between gap-2"><p class="text-sm font-semibold text-subtle">Page ${state.page} of ${pages}</p><div class="flex gap-2"><button type="button" class="btn btn-soft" data-act="page:${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>Previous</button><button type="button" class="btn btn-soft" data-act="page:${state.page + 1}" ${state.page >= pages ? 'disabled' : ''}>Next</button></div></div>` +
    (key === 'sessions' ? `<section class="mt-8">${sub('Attendance report')}${historyTable(state.records, true)}</section>` : key === 'quizzes' ? `<section class="mt-8">${sub('Participant results')}${table(['Member', 'Division', 'Score', 'Attempt'], results.map(r => [clean(get('users', r.user)?.Name || 'Former member'), clean(r.division), `${r.score}%`, 'Completed']))}</section>` : '')
}

function adminEventsPage() {
  const activeServices = read('services').filter(s => s.Status !== 'Inactive')
  const serviceOrder = activeServices.length
    ? activeServices.map(s => s.Name)
    : ['Cornerstone', 'Teens', 'Kids - Nginden', 'Kids - Manyar', 'Kids - Citraland']
  const songCategories = ['Cornerstone', 'Teens', 'Kids']
  const monthWeeks = getMonthWeeks()
  const activeWeekObj = monthWeeks.find(w => w.week === state.adminWeek) || monthWeeks[0]
  const activeWeekNum = activeWeekObj?.week || 1
  const weekStr = String(activeWeekNum)
  const weekEvents = read('events')
    .filter(r => String(r.Week) === weekStr)
    .sort((a, b) => serviceOrder.indexOf(a.Service) - serviceOrder.indexOf(b.Service) || (a.Session || '').localeCompare(b.Session || ''))
  const weekSongs = read('songs')
    .filter(r => String(r.Week) === weekStr)
    .sort((a, b) => songCategories.indexOf(a.Title) - songCategories.indexOf(b.Title))

  const weekOptions = monthWeeks.map(w => ({ value: String(w.week), label: w.label }))
  const dateHint = activeWeekObj ? `Sabtu: ${activeWeekObj.saturday} · Minggu: ${activeWeekObj.sunday}` : ''

  const scheduleContent = weekEvents.length
    ? `<div class="grid gap-4">${weekEvents.map(r => {
      const crewList = list(r.Crew).map(line => {
        const [nama = '—', posisi = '—'] = line.split('|').map(x => x.trim())
        return { nama, posisi }
      })
      return `<article class="panel">
        <div class="mb-3 flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-base font-bold text-ink">${clean(r.Service || nameOf(r))}</h3>
              <span class="badge">${clean(r.Session || 'Sesi 1')}</span>
              ${r.Time ? `<span class="font-mono text-sm font-medium text-subtle">${clean(r.Time)}</span>` : ''}
              ${tag(r.Status || 'Draft')}
            </div>
            <p class="mt-1 text-xs text-subtle">${clean(r.Title)}</p>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${act('Edit', `edit:events:${r.id}`, 'btn-navy !min-h-9 !px-3 !py-1.5')}
            ${act('Delete', `delete:events:${r.id}`, 'btn-danger !min-h-9 !px-3 !py-1.5')}
          </div>
        </div>
        ${crewList.length ? table(['Nama', 'Posisi'], crewList.map(c => [`<span class="font-medium text-ink">${clean(c.nama)}</span>`, clean(c.posisi)])) : empty('No crew added yet.', 'Click Edit to add crew members.')}
      </article>`
    }).join('')}</div>`
    : empty(`No service schedules for Week ${activeWeekNum}.`, 'Click “Add crew / schedule” to create one for this week.')

  const songsContent = weekSongs.length
    ? grid(weekSongs.map(r => `<article class="panel flex flex-col">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 class="subheading">${clean(r.Title)}</h3>
          ${tag(r.Status || 'Draft')}
        </div>
        <ol class="mb-4 list-decimal space-y-1.5 pl-5 text-sm">
          ${list(r.Songs).map(s => `<li>${clean(s)}</li>`).join('') || '<li>No songs added yet.</li>'}
        </ol>
        <div class="mt-auto flex flex-wrap gap-1.5 border-t border-line pt-3">
          ${act('Edit', `edit:songs:${r.id}`, 'btn-navy !min-h-9 !px-3 !py-1.5')}
          ${act('Delete', `delete:songs:${r.id}`, 'btn-danger !min-h-9 !px-3 !py-1.5')}
        </div>
      </article>`).join(''), 'md:grid-cols-3')
    : empty(`No song lists for Week ${activeWeekNum}.`, 'Click “Add songs” to create a set list for this week.')

  return `<div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <div class="eyebrow mb-2.5 text-subtle">Administration</div>
        <h1 class="heading" tabindex="-1" id="page-heading">Schedule & Events</h1>
        ${text(`Kelola jadwal pelayanan, crew, dan lagu per minggu.${dateHint ? ` ${dateHint}` : ''}`, 'mt-2')}
      </div>
      <div class="flex flex-wrap items-end gap-2.5">
        <label class="grid gap-1 text-xs font-mono uppercase tracking-wider text-subtle">
          Week Filter
          ${searchableSelect({ options: weekOptions, value: String(activeWeekNum), placeholder: 'Select week…', cls: 'min-w-[150px] font-sans text-sm font-bold text-ink', valueAttrs: 'data-input="adminWeek"', ariaLabel: 'Select week' })}
        </label>
        ${act('Add crew / schedule', 'edit:events', 'btn-whatsapp')}
        ${act('Add songs', 'edit:songs', 'btn-navy')}
      </div>
    </div>` +
    `<section class="mb-9">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        ${sub(`Service Schedule & Crew · Week ${activeWeekNum}`)}
        <span class="badge">${weekEvents.length} ${weekEvents.length === 1 ? 'schedule' : 'schedules'}</span>
      </div>
      ${scheduleContent}
    </section>` +
    `<section>
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        ${sub(`Song Lists · Week ${activeWeekNum}`)}
        <span class="badge">${weekSongs.length} ${weekSongs.length === 1 ? 'list' : 'lists'}</span>
      </div>
      ${songsContent}
    </section>`
}

function resolvePublicBody(path) {
  if (path === '/' || path === '/public/home') return publicHome() + footer()
  if (path === '/about' || path === '/public/about') return about() + footer()
  if (path === '/signup' || path === '/login') return auth(path)
  if (path === '/pending') return pending()
  const divMatch = path.match(/^\/public\/about\/divisions\/([^/]+)$/)
  if (divMatch) return aboutDivisionDetail(decodeURIComponent(divMatch[1])) + footer()
  const posMatch = path.match(/^\/public\/about\/positions\/([^/]+)$/)
  if (posMatch) return aboutPositionDetail(decodeURIComponent(posMatch[1])) + footer()
  return notFoundPage() + footer()
}

function render() {
  const path = route()
  const user = member()
  const access = resolveRouteAccess(path, user)
  if (!access.allowed && access.redirect && access.redirect !== path) {
    location.hash = access.redirect
    return
  }
  const [, area, key] = path.split('/')
  let body
  if (area === 'member') {
    const canonicalMap = { home: 'overview', department: 'about', guide: 'service-guide' }
    const resolvedKey = canonicalMap[key] || key || 'overview'
    const pageFn = memberPages[resolvedKey]
    body = workspace(area, resolvedKey, pageFn ? pageFn() : notFoundPage('The member page you requested was not found.', '#/member/overview', 'Back to Overview'))
  } else if (area === 'admin') {
    const resolvedKey = key === 'guides' ? 'guidelines' : (key || 'overview')
    const adminBody = resolvedKey === 'ranks'
      ? rankings()
      : resolvedKey === 'events'
        ? adminEventsPage()
        : resolvedKey === 'overview'
          ? overview()
          : schemas[resolvedKey]
            ? adminTable(resolvedKey)
            : notFoundPage('The admin page you requested was not found.', '#/admin/overview', 'Back to Dashboard')
    body = workspace(area, resolvedKey, adminBody)
  } else {
    body = publicNav(path) + resolvePublicBody(path)
  }

  const prevSideScroll = root.querySelector('#side')?.scrollTop ?? 0
  root.innerHTML = `<a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:border focus:border-ink focus:bg-white focus:px-4 focus:py-2 focus:font-bold" data-act="main">Skip to content</a>${body}<div id="toast" role="status" aria-live="polite" class="fixed right-4 bottom-4 z-50 flex max-w-[90vw] items-center gap-3 border border-white/25 bg-ink px-4 py-3 text-sm font-semibold text-white shadow-lg" ${state.message ? '' : 'hidden'}><span data-toast-text>${clean(state.message)}</span><button type="button" data-act="dismiss-toast" aria-label="Dismiss notification" class="inline-flex size-6 items-center justify-center text-neutral-300 hover:text-white">${icon('close', 14)}</button></div><dialog class="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(92vw,660px)] flex-col overflow-hidden border border-line bg-surface p-0 shadow-2xl open:flex" aria-labelledby="dialog-title"></dialog>`
  const nextSide = root.querySelector('#side')
  if (nextSide && prevSideScroll > 0) nextSide.scrollTop = prevSideScroll
  scheduleToastDismiss()
  if (nextFocus) { nextFocus = false; root.querySelector('#page-heading')?.focus({ preventScroll: true }) }
}

function openDialog(title, body, key = '') {
  const dialog = root.querySelector('dialog')
  if (!dialog.open) {
    modalReturn = document.activeElement
    modalReturnAct = modalReturn?.getAttribute?.('data-act') || ''
  }
  modalKey = key
  dialog.innerHTML = `<div class="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3.5 sm:px-5 sm:py-4 md:px-7"><h2 id="dialog-title" class="subheading" tabindex="-1">${clean(title)}</h2><button type="button" class="btn btn-outline !min-h-9 !px-2.5" data-act="close" aria-label="Close dialog">${icon('close', 16)}</button></div><div class="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5 md:px-7 md:py-6 [&_p]:text-pretty">${body}</div>`
  if (!dialog.open) dialog.showModal()
  dialog.querySelector('h2').focus()
  dialog.onclose = () => {
    stopQrIfLoaded()
    if (modalReturn?.isConnected) modalReturn.focus()
    else if (modalReturnAct) restoreFocusAfterRender()
    modalKey = ''
  }
}

function closeDialog() {
  stopQrIfLoaded()
  root.querySelector('dialog')?.close()
}

function edit(key, id) {
  const [noun, fields] = schemas[key], r = get(storeKey(key), id)
  upload = null
  const defaults = !r && (key === 'events' || key === 'songs') ? { Week: String(state.adminWeek) } : {}
  const src = r || defaults
  openDialog(`${id ? 'Edit' : 'Add'} ${noun.toLowerCase()}`, `<form data-form="edit" data-key="${key}" data-id="${id || ''}" class="grid gap-3.5">${fields.map(f => { const ci = f.indexOf(':'); const n = ci === -1 ? f : f.slice(0, ci); const t = ci === -1 ? 'text' : f.slice(ci + 1); const optional = t === 'url' || t === 'levels' || t === 'divisions' || t === 'crew' || t === 'songlist' || n === 'User ID' || n === 'Job Description' || n === 'Notes' || (key === 'media' && n === 'Description') || (key === 'crew' && t === 'ref:positions') || (t === 'image' && r); return field(n, t, src[n], !optional) }).join('')}${key === 'media' ? `<div id="upload-preview">${r?.Image ? photo(r.Image, r.Title, 'aspect-video') : ''}</div>` : ''}${key === 'guidelines' ? text('Write one guideline instruction per line. All members assigned to this position receive these guidelines.', 'text-xs') : ''}${key === 'quizzes' ? text('One question per line: Prompt | Choice A | Choice B | Choice C | Correct choice number (1–3).', 'text-xs') : ''}<p data-form-error role="alert" class="text-sm font-medium text-red-800"></p><button class="btn">Save ${clean(noun.toLowerCase())}</button></form>`)
}

const quizQuestions = q => list(q?.Questions).map(line => line.split('|').map(x => x.trim())).filter(t => t.length === 5 && /^[1-3]$/.test(t[4]))

function quiz(id) {
  const q = get('quizzes', id), result = recordQuiz(id), questions = quizQuestions(q)
  if (!q) return
  if (result) { openDialog('Test completed', `<div class="panel">${tag('Recorded')}<p class="heading mt-3">${result.score}%</p>${text(q.Title, 'mt-3 font-semibold !text-ink')}${text('Your score has been saved for this prototype session. No retakes.', 'mt-1.5 text-sm')}</div>`); return }
  if (!questions.length) { openDialog(q.Title, empty('No questions have been published.')); return }
  if (state.quiz?.id !== id) state.quiz = { id, index: 0, answers: {} }
  const { index, answers } = state.quiz, question = questions[index]
  openDialog(q.Title, `<p class="mb-4 font-mono text-xs uppercase tracking-wider text-subtle">Question ${index + 1} of ${questions.length} · No time limit</p><form data-form="quiz" class="grid gap-4"><fieldset><legend class="mb-3 text-base font-bold">${clean(question[0])}</legend>${question.slice(1, 4).map((a, i) => `<label class="mb-2 flex min-h-11 items-center gap-3 border border-border px-3 py-2 text-sm transition-colors hover:bg-paper"><input required type="radio" name="answer" value="${i + 1}" class="size-4 accent-black" ${answers[index] === i + 1 ? 'checked' : ''}>${clean(a)}</label>`).join('')}</fieldset><div class="flex flex-wrap gap-2">${index ? act('Previous', 'quiz-back', 'btn-soft') : ''}<button class="btn">${index + 1 === questions.length ? 'Review submission' : 'Next question'}</button></div></form>`, 'quiz')
}

function processScannedToken(rawText) {
  const parsed = parseQrPayload(rawText)
  if (!parsed) {
    scanner('Invalid QR code. Scan the official NEXTGEN session QR.')
    return
  }
  const s = get('sessions', parsed.sessionId)
  if (!s) {
    scanner('Attendance session was not found.')
    return
  }
  const { onTimeDeadline, expiresAt } = buildLocalSessionTimestamps(s.Date, s.Start, s['On-time threshold'], s.End)
  const validation = validateAttendanceCheckIn({
    session: { id: s.id, isActive: s.Status === 'Open', qrToken: s.qrToken, onTimeDeadline, expiresAt },
    expectedToken: s.qrToken,
    submittedToken: parsed.token,
    submittedSessionId: parsed.sessionId,
    userProfile: member(),
    alreadyCheckedIn: state.records.some(r => r.session === s.id && r.user === state.user),
    nowMs: Date.now(),
  })
  if (!validation.ok) {
    scanner(validation.message)
    return
  }
  const statusLabel = validation.status === 'on_time' ? 'On Time' : 'Late'
  const scanTime = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(validation.scannedAtMs))
  state.records.unshift({ session: s.id, user: state.user, title: s.Title, date: s.Date, time: scanTime, service: s.Service, status: statusLabel })
  render()
  scanner(`Attendance recorded! Status: ${statusLabel}.`, false)
  modalReturnAct = 'scanner'
}

function scanner(message = 'Point your camera at the active session QR code.', autoStart = true) {
  const session = read('sessions').find(r => r.Status === 'Open')
  openDialog('Scan attendance QR', `<div class="mb-4 overflow-hidden rounded-[16px] border border-line bg-ink">
      <div id="qr-reader" class="aspect-[4/3] w-full bg-ink text-center text-sm text-neutral-300"></div>
    </div>
    <p id="qr-camera-error" role="alert" class="mb-2 text-sm font-medium text-red-800 empty:hidden"></p>
    <div class="rounded-[12px] border border-line bg-paper/60 px-4 py-3">
      <p role="status" class="text-sm font-bold text-ink">${clean(message)}</p>
      <p class="mt-1 text-xs text-subtle">${session ? `Active session: ${clean(session.Title)} · On-time deadline ${formattedTime(session['On-time threshold'])}` : 'No active attendance session.'}</p>
    </div>`)
  if (autoStart) {
    loadQrModule().then(({ startQrScanner }) =>
      startQrScanner('qr-reader', processScannedToken, err => {
        const target = root.querySelector('#qr-camera-error')
        if (target) target.textContent = err.message
      }),
    ).catch(() => {})
  }
}

function qrSample(id) {
  const n = 21
  const blocks = Array.from({ length: n * n }, (_, i) => {
    const x = i % n, y = Math.floor(i / n)
    const corner = [[0, 0], [14, 0], [0, 14]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7)
    let show
    if (corner) { const a = x - corner[0], b = y - corner[1]; show = a === 0 || b === 0 || a === 6 || b === 6 || (a >= 2 && a <= 4 && b >= 2 && b <= 4) }
    else show = (i * 17 ^ i >> 2 ^ id.length * 7) % 7 < 3
    return show ? `<rect x="${x + 2}" y="${y + 2}" width="1" height="1"/>` : ''
  }).join('')
  return `<svg class="mx-auto size-40 border border-line" viewBox="0 0 25 25" role="img" aria-label="Illustrative session QR code, not scannable"><rect width="25" height="25" fill="white"/>${blocks}</svg>`
}

function login(id) {
  const u = get('users', id)
  state.user = id; state.drill = null; state.quiz = null; statusText('')
  if (!isFirebaseConfigured()) {
    try { sessionStorage.setItem(LOCAL_SESSION_KEY, id) } catch {}
  }
  go(u?.Role === 'Super Admin' ? '/admin/overview' : u?.Role === 'Member' ? '/member/overview' : '/pending')
}

let jumpAfter = ''

root.addEventListener('click', e => {
  const navItem = e.target.closest('[data-nav-link], #public-menu a')
  if (navItem && state.menu) {
    state.menu = false
    const targetHash = navItem.getAttribute('href')
    if (targetHash === location.hash || (targetHash === '#/' && !location.hash)) {
      render()
    }
  }

  if (!e.target.closest('[data-dropdown-wrap]') && (state.profileMenu || state.notifMenu)) {
    state.profileMenu = false
    state.notifMenu = false
    render()
  }

  const b = e.target.closest('[data-act]')
  if (!b) return
  e.preventDefault()
  const [a, k, id] = b.dataset.act.split(':')

  if (a === 'main') { const main = root.querySelector('main'); main.setAttribute('tabindex', '-1'); main.focus(); return }
  if (a === 'menu') { state.menu = !state.menu; render(); root.querySelector('[data-act="menu"]')?.focus(); return }
  if (a === 'toggle-sidebar') {
    state.sidebarOpen = !state.sidebarOpen
    const shell = root.querySelector('#workspace-shell')
    const aside = root.querySelector('#side')
    if (shell && aside) {
      shell.classList.toggle('lg:grid-cols-[244px_minmax(0,1fr)]', state.sidebarOpen)
      shell.classList.toggle('lg:grid-cols-[0px_minmax(0,1fr)]', !state.sidebarOpen)
      aside.classList.toggle('lg:w-[244px]', state.sidebarOpen)
      aside.classList.toggle('lg:opacity-100', state.sidebarOpen)
      aside.classList.toggle('lg:pointer-events-auto', state.sidebarOpen)
      aside.classList.toggle('lg:w-0', !state.sidebarOpen)
      aside.classList.toggle('lg:opacity-0', !state.sidebarOpen)
      aside.classList.toggle('lg:border-r-0', !state.sidebarOpen)
      aside.classList.toggle('lg:pointer-events-none', !state.sidebarOpen)
      b.setAttribute('aria-expanded', String(state.sidebarOpen))
      b.setAttribute('aria-label', state.sidebarOpen ? 'Hide sidebar' : 'Show sidebar')
    } else {
      render()
      root.querySelector('[data-act="toggle-sidebar"]')?.focus()
    }
    return
  }
  if (a === 'toggle-pw') {
    const input = b.parentElement?.querySelector('input')
    if (!input) return
    const show = input.type === 'password'
    input.type = show ? 'text' : 'password'
    b.setAttribute('aria-pressed', String(show))
    b.setAttribute('aria-label', show ? 'Hide password' : 'Show password')
    b.innerHTML = icon(show ? 'eyeOff' : 'eye', 18)
    return
  }
  if (a === 'close-menu') { state.menu = false; render(); root.querySelector('[data-act="menu"]')?.focus(); return }
  if (a === 'dismiss-toast') { statusText(''); return }
  if (a === 'doc-slide') {
    const count = published('media').length
    if (!count) return
    state.docSlide = Number(k) || 0
    resetDocAutoSlide()
    render()
    return
  }
  if (a === 'guidePos') {
    state.guidePos = k || 'assigned'
    render()
    root.querySelector(`[data-act="guidePos:${CSS.escape(state.guidePos)}"]`)?.focus()
    return
  }
  if (a === 'jump') { if (route() !== '/' && route() !== '/public/home') { jumpAfter = k; go('/public/home') } else document.getElementById(k)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); return }
  if (a === 'close') { if (modalKey === 'scan-update') { render() } else closeDialog(); return }
  if (a === 'video') { const r = get('sermons', k); openDialog(r?.Title || 'Service video', text('A YouTube link has not been configured for this sample service. Add a Premiere or replay URL in Sermon Management.', 'text-sm') + `<div class="mt-4">${external('Open YouTube search', `https://www.youtube.com/results?search_query=${encodeURIComponent(`${r?.Title || ''} church worship`)}`, 'btn-youtube')}</div>`); return }
  if (a === 'google') {
    if (!isFirebaseConfigured()) {
      openDialog('Google Sign-In', text('Firebase is not configured yet. Copy .env.example to .env and fill in your Firebase project config to enable Google Sign-In.', 'text-sm'))
      return
    }
    loginWithGoogle()
      .then(async fbUser => {
        await createInitialUserProfile(fbUser)
        const profile = await getUserProfile(fbUser.uid)
        applyAuthenticatedProfile(fbUser, profile)
      })
      .catch(err => {
        openDialog('Google Sign-In failed', text(err?.message || 'Could not complete Google Sign-In.', 'text-sm'))
      })
    return
  }
  if (a === 'logout') {
    state.user = null
    state.firebaseProfile = null
    state.profileMenu = false
    state.notifMenu = false
    internalState.source = 'fallback'
    internalState.data = null
    try { sessionStorage.removeItem(LOCAL_SESSION_KEY) } catch {}
    if (isFirebaseConfigured()) logoutUser().catch(() => {})
    closeDialog()
    go('/')
    return
  }
  if (a === 'profile') {
    state.profileMenu = !state.profileMenu
    state.notifMenu = false
    render()
    root.querySelector('[data-act="profile"]')?.focus()
    return
  }
  if (a === 'notifications') {
    state.notifMenu = !state.notifMenu
    state.profileMenu = false
    render()
    root.querySelector('[data-act="notifications"]')?.focus()
    return
  }
  if (['guide', 'category', 'songCategory', 'learning'].includes(a)) { state[a] = k; render(); [...root.querySelectorAll('[data-act]')].find(x => x.dataset.act === b.dataset.act)?.focus(); return }
  if (a === 'module') { state.drill = k; nextFocus = true; render(); return }
  if (a === 'procedure') {
    const r = get('procedures', k)
    if (!r) return
    openDialog(r.Title, `<div class="mb-4 flex flex-wrap gap-2">${tag(r.Category)}</div><div class="copy-justify mb-4 grid gap-3 rounded-[12px] border border-line bg-paper/60 p-4 text-sm sm:grid-cols-2"><p><strong>Do:</strong> ${clean(r.Do)}</p><p><strong>Don’t:</strong> ${clean(r["Don't"])}</p></div>${text(r.Instructions, 'copy-justify text-sm')}`)
    return
  }
  if (a === 'scanner') { scanner(); return }
  if (a === 'toggle-session') {
    const targetSession = get('sessions', k)
    if (targetSession && isAuthorizedForAdmin(member())) {
      targetSession.Status = targetSession.Status === 'Open' ? 'Closed' : 'Open'
      statusText(`Session "${targetSession.Title}" is now ${targetSession.Status}.`)
      render()
    }
    return
  }
  if (a === 'quiz') { quiz(k); return }
  if (a === 'quiz-back') { state.quiz.index--; quiz(state.quiz.id); return }
  if (a === 'quiz-submit') {
    const q = get('quizzes', k), questions = quizQuestions(q)
    const check = validateSingleAttempt({
      quizId: k,
      userProfile: member(),
      existingAttempt: recordQuiz(k),
    })
    if (!check.ok) {
      openDialog('Submission blocked', text(check.message, 'text-sm'))
      return
    }
    const answerKeys = questions.map((t, i) => ({ id: String(i), correctOptionIndex: Number(t[4]), points: 1 }))
    const submittedAnswers = Object.fromEntries(Object.entries(state.quiz.answers || {}).map(([i, v]) => [String(i), Number(v)]))
    const graded = gradeQuizSubmission({ answerKeys, submittedAnswers })
    results.push({ quiz: k, user: state.user, year, division: q.Division, score: graded.score, correctCount: graded.correctCount, totalQuestions: graded.totalQuestions })
    state.quiz = null; render(); quiz(k); modalReturnAct = `quiz:${k}`; return
  }
  if (a === 'page') { state.page = Number(k); render(); root.querySelector('[data-input="search"]')?.focus(); return }
  if (a === 'edit') { if (!isAuthorizedForAdmin(member())) return; edit(k, id); return }
  if (a === 'add-crew') {
    const listEl = b.closest('fieldset')?.querySelector('[data-crew-list]')
    if (!listEl) return
    listEl.insertAdjacentHTML('beforeend', crewRowHtml())
    listEl.lastElementChild?.querySelector('select, input')?.focus()
    return
  }
  if (a === 'remove-crew') {
    const row = b.closest('.crew-row')
    const listEl = row?.parentElement
    if (!row || !listEl) return
    if (listEl.querySelectorAll('.crew-row').length > 1) row.remove()
    else row.querySelectorAll('select, input').forEach(inp => { inp.value = '' })
    return
  }
  if (a === 'add-song') {
    const listEl = b.closest('fieldset')?.querySelector('[data-song-list]')
    if (!listEl) return
    listEl.insertAdjacentHTML('beforeend', songRowHtml())
    listEl.lastElementChild?.querySelector('[data-combo-input]')?.focus()
    return
  }
  if (a === 'remove-song') {
    const row = b.closest('.song-row')
    const listEl = row?.parentElement
    if (!row || !listEl) return
    if (listEl.querySelectorAll('.song-row').length > 1) row.remove()
    else row.querySelectorAll('input').forEach(inp => { inp.value = '' })
    return
  }
  const r = get(storeKey(k), id)
  if (a === 'activate' && r) {
    if (!isAuthorizedForAdmin(member())) return
    r.Status = 'Active'
    state.message = 'Account activated.'
    render()
    return
  }
  if (a === 'view' && r) {
    const isSession = k === 'sessions'
    const qrBlock = isSession
      ? `<div class="panel mb-4 text-center"><div id="session-qr-target" class="mx-auto flex min-h-44 items-center justify-center"><span class="text-xs text-subtle">Generating QR code...</span></div>${text(`Session status: ${r.Status} · Token protected`, 'mt-2 text-xs')}</div>`
      : ''
    const toggleBtn = isSession && isAuthorizedForAdmin(member())
      ? act(r.Status === 'Open' ? 'Close session' : 'Activate session', `toggle-session:${r.id}`, r.Status === 'Open' ? 'btn-danger' : 'btn-whatsapp')
      : ''
    openDialog(nameOf(r), `<dl class="mb-5 grid gap-3 text-sm">${Object.entries(r).filter(([f]) => f !== 'id' && f !== 'qrToken').map(([f, v]) => `<div><dt class="font-bold text-ink">${clean(f)}</dt><dd class="mt-0.5 whitespace-pre-wrap break-words text-subtle">${f === 'Image' ? photo(v, r.Title, 'aspect-video') : clean(Array.isArray(v) ? v.join(', ') : v)}</dd></div>`).join('')}</dl>${qrBlock}<div class="flex flex-wrap gap-2">${act('Edit', `edit:${k}:${id}`, 'btn-navy')}${toggleBtn}${k === 'users' && r.Status !== 'Deactivated' ? act('Deactivate', `deactivate:${k}:${id}`, 'btn-danger') : ''}</div>`)
    if (isSession) {
      const qrPayload = encodeQrPayload(r.id, r.qrToken || generateQrToken())
      loadQrModule().then(({ renderQrDataUrl }) => renderQrDataUrl(qrPayload)).then(dataUrl => {
        const target = root.querySelector('#session-qr-target')
        if (target) target.innerHTML = `<img src="${dataUrl}" alt="Scannable QR code for ${clean(r.Title)}" class="mx-auto size-52 border border-line bg-white p-1" />`
      }).catch(() => {
        const target = root.querySelector('#session-qr-target')
        if (target) target.innerHTML = text('Failed to generate QR code.', 'text-xs text-red-800')
      })
    }
    return
  }
  if ((a === 'delete' || a === 'deactivate') && r) {
    if (!isAuthorizedForAdmin(member())) return
    if (a === 'delete' && (k === 'users' || k === 'roles')) {
      openDialog('Permanent deletion disabled', text('Permanent account deletion is not enabled. Use Deactivate instead to revoke internal access safely.', 'text-sm'))
      return
    }
    if (a === 'delete' && k === 'divisions') {
      const check = canDeleteDivision({ divisionName: r.Name, divisionId: r.id, users: read('users'), materials: read('materials') })
      if (!check.ok) { openDialog('Cannot delete division', text(check.message, 'text-sm')); return }
    }
    if (a === 'delete' && k === 'levels') {
      const check = canDeleteLevel({ levelName: r.Name, levelId: r.id, users: read('users'), guides: read('guides') })
      if (!check.ok) { openDialog('Cannot delete level', text(check.message, 'text-sm')); return }
    }
    openDialog(`${a === 'delete' ? 'Delete' : 'Deactivate'} ${nameOf(r)}?`, text('This changes the demo data for the current browser session.', 'mb-5 text-sm') + `<div class="flex gap-2">${act('Cancel', 'close', 'btn-soft')}${act(a === 'delete' ? 'Delete record' : 'Deactivate account', `confirm-${a}:${k}:${id}`, 'btn-danger')}</div>`)
    return
  }
  if (a === 'confirm-delete' || a === 'confirm-deactivate') {
    if (!isAuthorizedForAdmin(member())) return
    if (id === state.user) { openDialog('Cannot change this account', text('Sign in as another administrator before removing or deactivating the current account.', 'text-sm')); return }
    if (a === 'confirm-delete') {
      db[storeKey(k)] = read(storeKey(k)).filter(x => x.id !== id)
      if (isFirebaseConfigured() && ADMIN_COLLECTION_MAP[k]) {
        deleteAdminDocumentFirestore({ actorProfile: member(), collectionName: ADMIN_COLLECTION_MAP[k], docId: id }).catch(() => {})
      }
    } else if (r) {
      r.Status = 'Deactivated'
      if (isFirebaseConfigured() && ADMIN_COLLECTION_MAP[k]) {
        saveAdminDocumentFirestore({ actorProfile: member(), collectionName: ADMIN_COLLECTION_MAP[k], docId: id, data: { status: 'inactive', Status: 'Deactivated' } }).catch(() => {})
      }
    }
    state.message = a === 'confirm-delete' ? 'Record deleted.' : 'Account deactivated.'
    render()
    restoreFocusAfterRender()
  }
})

root.addEventListener('submit', async e => {
  const form = e.target.closest('[data-form]')
  if (!form) return
  e.preventDefault()
  const f = new FormData(form), type = form.dataset.form
  const error = s => { const el = form.querySelector('[data-form-error]'); if (el) el.textContent = s }
  if (type === 'signup') {
    const name = String(f.get('Name')).trim()
    const email = String(f.get('Email')).trim()
    const password = String(f.get('Password'))
    if (!name) return error('Enter your name.')
    if (password.length < 8) return error('Password must be at least 8 characters.')
    if (password !== String(f.get('Confirm password'))) return error('Passwords do not match.')

    if (isFirebaseConfigured()) {
      try {
        const fbUser = await registerWithEmail({ name, email, password })
        const profile = await createInitialUserProfile(fbUser)
        applyAuthenticatedProfile(fbUser, profile)
      } catch (err) {
        error(err?.message || 'Could not create account.')
      }
      return
    }

    if (read('users').some(u => u.Email.toLowerCase() === email.toLowerCase())) return error('An account with this email already exists.')
    const id = crypto.randomUUID()
    db.users.push({ id, Name: name, Email: email, Password: password, Role: 'Unassigned', Status: 'Active', 'Service levels': [], Divisions: [], Created: iso() })
    login(id)
  } else if (type === 'login') {
    const email = String(f.get('Email')).trim()
    const password = String(f.get('Password'))
    if (isFirebaseConfigured()) {
      try {
        const fbUser = await loginWithEmail({ email, password })
        const profile = await getUserProfile(fbUser.uid)
        applyAuthenticatedProfile(fbUser, profile)
      } catch (err) {
        error(err?.message || 'Invalid email or password.')
      }
      return
    }

    const u = read('users').find(x => x.Email.toLowerCase() === email.toLowerCase())
    if (!u) return error('Invalid email or password.')
    if (u.Password && u.Password !== password) return error('Invalid email or password.')
    if (u.Status === 'Deactivated' || String(u.status ?? '').toLowerCase() === 'inactive') return error('This account has been deactivated. Contact a Super Admin.')
    login(u.id)
  } else if (type === 'edit') {
    if (!isAuthorizedForAdmin(member())) return error('Super Admin authorization required.')
    const { key, id } = form.dataset, original = get(storeKey(key), id), values = Object.fromEntries(f)
    if (!String(values.Title || values.Name || values.Position || '').trim()) return error('Enter a title, name, or position.')
    if (key === 'sessions' && !(values.Start <= values['On-time threshold'] && values['On-time threshold'] <= values.End && values.Start < values.End)) return error('Set the on-time threshold between the start and end times.')
    if (key === 'quizzes' && (quizQuestions(values).length !== list(values.Questions).length || !quizQuestions(values).length)) return error('Enter valid questions and a correct choice number from 1 to 3.')
    if ('Service levels' in values || key === 'users' || key === 'roles') values['Service levels'] = f.getAll('Service levels')
    if ('Divisions' in values || key === 'users' || key === 'roles') values.Divisions = f.getAll('Divisions')
    if ((key === 'users' || key === 'roles') && original) {
      const check = validateUserAdminUpdate({ actorProfile: member(), targetUser: original, updates: values })
      if (!check.ok) return error(check.message)
    }
    if (key === 'crew') {
      values.userId = String(values['User ID'] || '').trim()
    }
    if (key === 'projects') {
      const picCrew = read('crew').find(c => c.Name === values.PIC)
      const picUser = read('users').find(u => u.Name === values.PIC)
      const resolvedUid = picCrew?.userId || picCrew?.['User ID'] || picUser?.id || ''
      values.picUserId = resolvedUid
      values.assignedUserIds = resolvedUid ? [resolvedUid] : (original?.assignedUserIds || [])
    }
    if (key === 'events') {
      values.Time = formatWibTime(values.Time)
      const names = f.getAll('crewNama').map(x => String(x).trim())
      const roles = f.getAll('crewPosisi').map(x => String(x).trim())
      const crewDir = read('crew')
      const paired = names
        .map((n, i) => ({ nama: n, posisi: roles[i] || '' }))
        .filter(r => r.nama || r.posisi)
      values.Crew = paired.map(r => `${r.nama} | ${r.posisi}`).join('\n')
      values.assignments = paired.map(r => {
        const c = crewDir.find(x => x.Name === r.nama)
        return { nama: r.nama, posisi: r.posisi, userId: c?.userId || c?.['User ID'] || '' }
      })
      values.assignedUserIds = [...new Set(values.assignments.map(a => a.userId).filter(Boolean))]
      delete values.crewNama
      delete values.crewPosisi
    }
    if (key === 'songs') {
      values.Songs = f.getAll('songItem').map(x => String(x).trim()).filter(Boolean).join('\n')
      delete values.songItem
    }
    if (key === 'media') {
      if (!upload && !original) return error('Choose a supported image up to 5 MB and wait for the preview.')
      values.Image = upload?.src || original.Image; values.Size = upload?.size || original.Size
    }
    const normalized = ['sermons', 'procedures', 'content', 'materials', 'quizzes', 'songs', 'guides', 'guidelines', 'events', 'media'].includes(key)
      ? normalizeContentPublication(values, key)
      : values
    let savedId = original?.id
    if (original) {
      Object.assign(original, normalized)
    } else {
      savedId = crypto.randomUUID()
      db[storeKey(key)].push({ ...normalized, id: savedId, ...(key === 'sessions' ? { qrToken: generateQrToken() } : {}) })
    }
    if (isFirebaseConfigured() && ADMIN_COLLECTION_MAP[key] && savedId) {
      saveAdminDocumentFirestore({
        actorProfile: member(),
        collectionName: ADMIN_COLLECTION_MAP[key],
        docId: savedId,
        data: normalized,
      }).catch(() => {})
    }
    state.message = isFirebaseConfigured() ? 'Changes saved.' : 'Changes saved for this session.'
    render()
    restoreFocusAfterRender()
  } else if (type === 'quiz') {
    const q = get('quizzes', state.quiz.id)
    state.quiz.answers[state.quiz.index] = Number(f.get('answer'))
    if (state.quiz.index + 1 < quizQuestions(q).length) { state.quiz.index++; quiz(q.id) }
    else openDialog('Submit this test?', text('You can only submit once. Your score is recorded immediately.', 'mb-5 text-sm') + `<div class="flex flex-wrap gap-2">${act('Review answers', `quiz:${q.id}`, 'btn-soft')}${act('Confirm submission', `quiz-submit:${q.id}`, 'btn-whatsapp')}</div>`)
  }
})

root.addEventListener('change', e => {
  const el = e.target
  if (el.hasAttribute('data-crew-nama')) {
    const posVal = el.closest('.crew-row')?.querySelector('[data-crew-posisi]')
    if (posVal && !posVal.value) {
      const person = read('crew').find(c => c.Name === el.value)
      if (person?.['Default Position']) {
        posVal.value = person['Default Position']
        const posInput = posVal.closest('[data-combo]')?.querySelector('[data-combo-input]')
        if (posInput) posInput.value = person['Default Position']
      }
    }
    return
  }
  if (el.dataset.check) { el.checked ? state.checks.add(el.dataset.check) : state.checks.delete(el.dataset.check); render(); root.querySelector(`[data-check="${el.dataset.check}"]`)?.focus() }
  if (el.dataset.input && el.dataset.input !== 'search') {
    const inputKey = el.dataset.input
    state[inputKey] = (inputKey === 'annual' || inputKey === 'scheduleWeek' || inputKey === 'adminWeek') ? Number(el.value) : el.value
    state.page = 1
    render()
    const nextEl = root.querySelector(`[data-input="${inputKey}"]`)
    const focusTarget = nextEl?.closest('[data-combo]')?.querySelector('[data-combo-input]') || nextEl
    focusTarget?.focus()
  }
  if (el.hasAttribute('data-upload')) {
    const file = el.files[0]; upload = null
    const msg = el.form.querySelector('[data-form-error]')
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { msg.textContent = 'Choose a PNG, JPEG, or WebP image up to 5 MB.'; el.value = ''; return }
    msg.textContent = ''
    const reader = new FileReader()
    reader.onload = () => { const preview = root.querySelector('#upload-preview'); if (!preview) return; upload = { src: reader.result, size: `${Math.max(1, Math.round(file.size / 1024))} KB` }; preview.innerHTML = photo(upload.src, file.name, 'aspect-video') + text(upload.size, 'mt-1 text-xs') }
    reader.readAsDataURL(file)
  }
})

// ---------------------------------------------------------------------------
// Global Searchable Dropdown (Combobox) Interactions
// ---------------------------------------------------------------------------
function closeAllCombos(except = null) {
  root.querySelectorAll('[data-combo]').forEach(combo => {
    if (combo === except) return
    const menu = combo.querySelector('[data-combo-menu]')
    const input = combo.querySelector('[data-combo-input]')
    if (menu && !menu.classList.contains('hidden')) {
      menu.classList.add('hidden')
      input?.setAttribute('aria-expanded', 'false')
    }
  })
}

function positionComboMenu(combo) {
  const input = combo.querySelector('[data-combo-input]')
  const menu = combo.querySelector('[data-combo-menu]')
  if (!input || !menu) return
  const rect = input.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom - 10
  const spaceAbove = rect.top - 10
  const maxW = Math.max(120, window.innerWidth - 16)
  const desiredW = Math.min(Math.max(rect.width, 160), maxW)
  const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - desiredW - 8))
  menu.style.left = `${left}px`
  menu.style.width = `${desiredW}px`
  if (spaceBelow >= 170 || spaceBelow >= spaceAbove) {
    menu.style.top = `${rect.bottom + 2}px`
    menu.style.bottom = 'auto'
    menu.style.maxHeight = `${Math.max(120, Math.min(240, spaceBelow))}px`
  } else {
    menu.style.top = 'auto'
    menu.style.bottom = `${window.innerHeight - rect.top + 2}px`
    menu.style.maxHeight = `${Math.max(120, Math.min(240, spaceAbove))}px`
  }
}

function filterCombo(combo, query) {
  const q = String(query || '').trim().toLowerCase()
  const opts = [...combo.querySelectorAll('[data-combo-opt]')]
  let visible = 0
  opts.forEach(opt => {
    const match = !q || opt.dataset.label.toLowerCase().includes(q)
    opt.hidden = !match
    opt.classList.remove('is-active')
    if (match) visible++
  })
  const emptyEl = combo.querySelector('[data-combo-empty]')
  if (emptyEl) emptyEl.classList.toggle('hidden', visible > 0)
  const firstVisible = opts.find(o => !o.hidden)
  if (firstVisible) firstVisible.classList.add('is-active')
}

function openCombo(combo) {
  closeAllCombos(combo)
  const input = combo.querySelector('[data-combo-input]')
  const menu = combo.querySelector('[data-combo-menu]')
  if (!input || !menu) return
  filterCombo(combo, '')
  menu.classList.remove('hidden')
  input.setAttribute('aria-expanded', 'true')
  positionComboMenu(combo)
}

function selectComboOption(combo, opt) {
  const hidden = combo.querySelector('[data-combo-value]')
  const input = combo.querySelector('[data-combo-input]')
  const menu = combo.querySelector('[data-combo-menu]')
  if (!hidden || !input || !opt) return
  const prev = hidden.value
  hidden.value = opt.dataset.value
  input.value = opt.dataset.label
  combo.querySelectorAll('[data-combo-opt]').forEach(o => o.setAttribute('aria-selected', o === opt ? 'true' : 'false'))
  menu?.classList.add('hidden')
  input.setAttribute('aria-expanded', 'false')
  if (hidden.value !== prev) {
    hidden.dispatchEvent(new Event('change', { bubbles: true }))
  }
}

root.addEventListener('focusin', e => {
  const input = e.target.closest('[data-combo-input]')
  if (!input) return
  const combo = input.closest('[data-combo]')
  openCombo(combo)
  input.select()
})

root.addEventListener('click', e => {
  const input = e.target.closest('[data-combo-input]')
  if (!input) return
  const combo = input.closest('[data-combo]')
  const menu = combo.querySelector('[data-combo-menu]')
  if (menu?.classList.contains('hidden')) openCombo(combo)
})

root.addEventListener('mousedown', e => {
  const opt = e.target.closest('[data-combo-opt]')
  if (!opt) return
  e.preventDefault()
  selectComboOption(opt.closest('[data-combo]'), opt)
})

root.addEventListener('focusout', e => {
  const combo = e.target.closest('[data-combo]')
  if (!combo) return
  setTimeout(() => {
    if (combo.contains(document.activeElement)) return
    const hidden = combo.querySelector('[data-combo-value]')
    const input = combo.querySelector('[data-combo-input]')
    const menu = combo.querySelector('[data-combo-menu]')
    if (!hidden || !input) return
    menu?.classList.add('hidden')
    input.setAttribute('aria-expanded', 'false')
    if (!input.value.trim()) {
      hidden.value = ''
      return
    }
    const matched = [...combo.querySelectorAll('[data-combo-opt]')].find(o => o.dataset.value === hidden.value)
    input.value = matched ? matched.dataset.label : ''
    if (!matched) hidden.value = ''
  }, 0)
})

root.addEventListener('keydown', e => {
  const input = e.target.closest('[data-combo-input]')
  if (!input) return
  const combo = input.closest('[data-combo]')
  const menu = combo.querySelector('[data-combo-menu]')
  if (!menu) return
  const isOpen = !menu.classList.contains('hidden')
  if (e.key === 'Escape' && isOpen) {
    e.preventDefault()
    e.stopPropagation()
    menu.classList.add('hidden')
    input.setAttribute('aria-expanded', 'false')
    return
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    if (!isOpen) openCombo(combo)
    const visible = [...combo.querySelectorAll('[data-combo-opt]')].filter(o => !o.hidden)
    if (!visible.length) return
    const idx = visible.findIndex(o => o.classList.contains('is-active'))
    const nextIdx = e.key === 'ArrowDown' ? (idx + 1) % visible.length : (idx <= 0 ? visible.length - 1 : idx - 1)
    visible.forEach(o => o.classList.remove('is-active'))
    visible[nextIdx].classList.add('is-active')
    visible[nextIdx].scrollIntoView({ block: 'nearest' })
    return
  }
  if (e.key === 'Enter' && isOpen) {
    const activeOpt = combo.querySelector('[data-combo-opt].is-active:not([hidden])') || combo.querySelector('[data-combo-opt]:not([hidden])')
    if (activeOpt) {
      e.preventDefault()
      selectComboOption(combo, activeOpt)
    }
  }
})

window.addEventListener('scroll', e => {
  if (e.target instanceof Element && e.target.matches('[data-combo-menu]')) return
  closeAllCombos()
}, true)
window.addEventListener('resize', () => closeAllCombos())

root.addEventListener('input', e => {
  if (e.target.hasAttribute('data-combo-input')) {
    const combo = e.target.closest('[data-combo]')
    const menu = combo?.querySelector('[data-combo-menu]')
    if (menu?.classList.contains('hidden')) openCombo(combo)
    filterCombo(combo, e.target.value)
    return
  }
  if (e.target.dataset.input !== 'search') return
  state.query = e.target.value; state.page = 1
  const pos = e.target.selectionStart
  render()
  const input = root.querySelector('[data-input="search"]'); input.focus()
  if (pos !== null) input.setSelectionRange(pos, pos)
})

root.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.hidden = true }, true)

window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && (state.menu || state.profileMenu || state.notifMenu)) {
    const restoreProfile = state.profileMenu
    const restoreNotif = state.notifMenu
    state.menu = false
    state.profileMenu = false
    state.notifMenu = false
    render()
    if (restoreProfile) root.querySelector('[data-act="profile"]')?.focus()
    else if (restoreNotif) root.querySelector('[data-act="notifications"]')?.focus()
    else root.querySelector('[data-act="menu"]')?.focus()
  }
})

window.addEventListener('hashchange', () => {
  state.menu = false; state.profileMenu = false; state.notifMenu = false; state.query = ''; state.filter = 'All'; state.sort = 'asc'; state.page = 1; state.message = ''; state.drill = null; nextFocus = true
  render()
  window.scrollTo(0, 0)
  if (jumpAfter) { document.getElementById(jumpAfter)?.scrollIntoView(); jumpAfter = '' }
})

render()

async function hydrateExternalData() {
  const result = await fetchExternalPublicData()
  externalState.source = result.source
  if (result.source !== 'firebase') return
  if (Array.isArray(result.sermons) && result.sermons.length) {
    db.sermons = result.sermons
  }
  if (Array.isArray(result.divisions) && result.divisions.length) {
    externalState.divisions = result.divisions
  }
  if (Array.isArray(result.requestsInfo)) {
    externalState.requestsInfo = result.requestsInfo
  }
  if (Array.isArray(result.externalSops)) {
    externalState.externalSops = result.externalSops
  }
  const current = route()
  if (current === '/' || current === '/about') {
    render()
  }
}

function normalizeAuthProfile(fbUser, profile) {
  const roleRaw = String(profile?.role ?? 'unassigned').toLowerCase()
  const statusRaw = String(profile?.status ?? 'active').toLowerCase()
  const displayRole = roleRaw === 'super_admin' ? 'Super Admin' : roleRaw === 'member' ? 'Member' : 'Unassigned'
  const displayStatus = statusRaw === 'inactive' ? 'Deactivated' : 'Active'
  return {
    id: fbUser.uid,
    uid: fbUser.uid,
    Name: profile?.displayName || fbUser.displayName || fbUser.email || 'Member',
    displayName: profile?.displayName || fbUser.displayName || fbUser.email || 'Member',
    Email: profile?.email || fbUser.email || '',
    Role: displayRole,
    role: roleRaw,
    Status: displayStatus,
    status: statusRaw,
    'Service levels': Array.isArray(profile?.levelIds) ? profile.levelIds : [],
    levelIds: Array.isArray(profile?.levelIds) ? profile.levelIds : [],
    Divisions: Array.isArray(profile?.divisionIds) ? profile.divisionIds : [],
    divisionIds: Array.isArray(profile?.divisionIds) ? profile.divisionIds : [],
  }
}

function applyAuthenticatedProfile(fbUser, profile) {
  if (!fbUser) {
    state.firebaseProfile = null
    state.user = null
    render()
    return
  }
  const normalized = normalizeAuthProfile(fbUser, profile)
  if (normalized.status === 'inactive') {
    state.firebaseProfile = null
    state.user = null
    statusText('This account has been deactivated. Contact a Super Admin.')
    logoutUser().catch(() => {})
    go('/login')
    return
  }
  state.firebaseProfile = normalized
  state.user = normalized.uid
  state.drill = null
  state.quiz = null
  if (isAuthorizedForAdmin(normalized)) go('/admin/overview')
  else if (isAuthorizedForInternal(normalized)) go('/member/overview')
  else go('/pending')
}

hydrateExternalData()

observeAuthState(async (firebaseUser, error) => {
  if (error) return
  if (!firebaseUser) {
    if (state.firebaseProfile) {
      state.firebaseProfile = null
      state.user = null
      internalState.source = 'fallback'
      internalState.data = null
      render()
    }
    return
  }
  try {
    const profile = await getUserProfile(firebaseUser.uid)
    const normalized = normalizeAuthProfile(firebaseUser, profile)
    if (normalized.status === 'inactive') {
      state.firebaseProfile = null
      state.user = null
      logoutUser().catch(() => {})
      go('/login')
      return
    }
    state.firebaseProfile = normalized
    state.user = normalized.uid
    if (isAuthorizedForInternal(normalized)) {
      const result = await fetchInternalData(normalized)
      internalState.source = result.source
      internalState.data = result.data
    } else {
      internalState.source = 'unauthorized'
      internalState.data = null
    }
    render()
  } catch (err) {
    console.warn('[NextGen Auth] Could not load Firestore profile:', err?.message || err)
    internalState.source = 'fallback'
  }
})

// Real-time local clock in Member & Admin headers (updates textContent directly; zero layout shift)
setInterval(() => {
  const clockEl = root?.querySelector('[data-live-clock]')
  if (clockEl) clockEl.textContent = formatClockTime()
}, 1000)

// Latest Documentation slideshow: touch swipe + mouse drag + 7-second idle auto-advance
let docSwipeStartX = null
let docAutoTimer = null

function resetDocAutoSlide() {
  if (docAutoTimer) clearTimeout(docAutoTimer)
  docAutoTimer = setTimeout(() => {
    const onOverview = route() === '/member/overview' || route() === '/member/home'
    const hasOpenDialog = Boolean(root?.querySelector('dialog[open]'))
    const count = published('media').length
    if (onOverview && !hasOpenDialog && count >= 2) {
      state.docSlide = (state.docSlide + 1) % count
      render()
    }
    resetDocAutoSlide()
  }, 7000)
}
resetDocAutoSlide()

function advanceDocSlide(deltaX) {
  if (Math.abs(deltaX) < 40) return
  const count = published('media').length
  if (count < 2) return
  state.docSlide = (state.docSlide + (deltaX < 0 ? 1 : -1) + count) % count
  resetDocAutoSlide()
  render()
}

root.addEventListener('touchstart', e => {
  if (!e.target.closest('[data-doc-slider]') || e.target.closest('[data-act]')) return
  docSwipeStartX = e.changedTouches?.[0]?.clientX ?? null
}, { passive: true })

root.addEventListener('touchend', e => {
  if (docSwipeStartX === null) return
  const endX = e.changedTouches?.[0]?.clientX ?? docSwipeStartX
  const delta = endX - docSwipeStartX
  docSwipeStartX = null
  advanceDocSlide(delta)
}, { passive: true })

root.addEventListener('mousedown', e => {
  if (e.button !== 0 || !e.target.closest('[data-doc-slider]') || e.target.closest('[data-act]')) return
  docSwipeStartX = e.clientX
})

window.addEventListener('mouseup', e => {
  if (docSwipeStartX === null) return
  const delta = e.clientX - docSwipeStartX
  docSwipeStartX = null
  advanceDocSlide(delta)
})
