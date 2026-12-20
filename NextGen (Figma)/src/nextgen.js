import './index.css'
import { dateAt, stamp, iso, year, levels, divisions, internal, admin, schemas, seed, resultsSeed, paths } from './nextgen-data'

const root = document.querySelector('#root')
const asset = name => `${import.meta.env.BASE_URL}nextgen/${name}.webp`
const clean = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const url = value => /^https:\/\//i.test(value || '') ? clean(value) : ''
const icon = (name, size = 18) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class="shrink-0"><path d="${paths[name] || paths.arrow}"/></svg>`
const logo = `<svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M2 26V4h5l12 15V4h5v22h-5L7 11v15H2Z" fill="currentColor"/><path d="M26 4h3v6h-3z" fill="currentColor"/></svg><span class="text-[25px] font-extrabold leading-none tracking-[-.075em]">NEXTGEN<span class="text-neutral-500">.</span></span>`
const brand = () => `<a href="#/" class="inline-flex min-h-11 w-fit items-center gap-2.5" aria-label="NEXTGEN home">${logo}</a>`
const text = (s, cls='') => `<p class="leading-relaxed text-subtle ${cls}">${clean(s)}</p>`
const tag = s => `<span class="badge">${clean(s)}</span>`
const act = (label, action, variant='', glyph='') => `<button type="button" class="btn ${variant}" data-act="${clean(action)}">${clean(label)}${glyph ? icon(glyph) : ''}</button>`
const link = (label, href, variant='', glyph='arrow') => `<a class="btn ${variant}" href="${href}">${clean(label)}${glyph ? icon(glyph) : ''}</a>`
const external = (label, href, variant='', glyph='diagonal') => `<a class="btn ${variant}" href="${href}" target="_blank" rel="noopener noreferrer">${clean(label)}${icon(glyph)}</a>`
const photo = (src, alt, cls='', eager=false) => `<div class="photo ${cls}"><span aria-hidden="true">Photo unavailable</span><img src="${clean(src)}" alt="${clean(alt)}" ${eager?'fetchpriority="high"':'loading="lazy"'}></div>`
const thumbs = ['Worship band on stage','Congregation gathered for worship','Volunteer operating a sound console']
const thumbnail = (i, cls='aspect-[2.12]') => photo(asset(`service-${Number(i) || 0}`), thumbs[Number(i) || 0], cls)
const sectionHead = (label, title, extra='') => `<div class="mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-9"><div><div class="eyebrow mb-3.5 text-subtle">${clean(label)}</div><h2 class="heading">${clean(title)}</h2></div>${extra}</div>`
const titleBlock = (label, title, description) => `<div class="mb-7"><div class="eyebrow mb-3 text-subtle">${clean(label)}</div><h1 class="heading" tabindex="-1" id="page-heading">${clean(title)}</h1>${text(description,'mt-3 max-w-2xl')}</div>`
const empty = (label, detail='') => `<div class="panel col-span-full text-center"><p class="font-extrabold">${clean(label)}</p>${detail ? text(detail,'mt-1') : ''}</div>`
const grid = (html, cols='md:grid-cols-2 xl:grid-cols-3') => `<div class="grid gap-4 ${cols}">${html}</div>`
const panel = html => `<section class="panel min-w-0">${html}</section>`
const sub = title => `<h2 class="subheading mb-3">${clean(title)}</h2>`
const normalize = (key, a) => a.map((r,i)=>({id:`${key}-${i+1}`,...r}))
const db = Object.fromEntries(Object.entries(seed).map(([key,a])=>[key,normalize(key,structuredClone(a))]))
const results = structuredClone(resultsSeed)
const read = key => db[key] || []
const published = key => read(key).filter(r=>r.Status==='Published')
const get = (key,id) => read(key).find(r=>r.id===id)
const nameOf = row => row?.Title || row?.Name || 'Untitled'
const member = () => get('users', state.user)
const initials = value => value?.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase() || 'NG'
const avatar = value => `<span class="grid size-10 shrink-0 place-items-center rounded-full bg-paper font-mono text-sm font-medium text-ink" aria-hidden="true">${clean(initials(value))}</span>`
const state = { user:null, menu:false, guide:'Kids', category:'All', learning:'All', annual:year, checks:new Set(), records:[], query:'', filter:'All', sort:'asc', page:1, drill:null, quiz:null, message:'' }
let modalReturn, modalKey, nextFocus = false, upload = null
const route = () => location.hash.slice(1).split('?')[0] || '/'
const go = path => { if(route()===path) render(); else location.hash=path }
const statusText = message => { state.message = message; const el=document.querySelector('#toast'); if(el){el.textContent=message; el.hidden=!message} }
const formattedTime = value => /^\d\d:\d\d$/.test(value || '') ? new Intl.DateTimeFormat('en',{hour:'numeric',minute:'2-digit'}).format(new Date(`2000-01-01T${value}:00`)) : 'TBA'
const list = s => String(s || '').split('\n').map(x=>x.trim()).filter(Boolean)
const section = (id, body, cls='') => `<section id="${id}" class="${cls}"><div class="wrap">${body}</div></section>`
const whatsapp = (category='joining the team') => `https://wa.me/?text=${encodeURIComponent(`Hi NEXTGEN Multimedia! I’d like more information about ${category}.`)}`

function publicNav(path) {
  const navLink = (label,href,is) => `<a href="${href}" class="inline-flex min-h-11 items-center border-b-2 px-0.5 text-sm font-extrabold ${is?'border-ink text-ink':'border-transparent text-subtle hover:text-ink'}" ${is?'aria-current="page"':''}>${label}</a>`
  return `<header class="relative z-10 border-b border-line bg-white"><div class="wrap grid h-[76px] grid-cols-[1fr_auto] items-center md:grid-cols-[1fr_auto_1fr]">${brand()}<nav aria-label="Public navigation" class="hidden h-full items-center gap-10 md:flex">${navLink('Home','#/',path==='/')}${navLink('About Us','#/about',path==='/about')}</nav><div class="justify-self-end">${link(member()?'My Workspace':'Member Login',member()?.Role==='Super Admin'?'#/admin/overview':member()?'#/member/home':'#/login','btn-outline hidden md:inline-flex','user')}<button class="btn btn-outline md:hidden" data-act="menu" aria-label="Toggle public navigation" aria-expanded="${state.menu}" aria-controls="public-menu">${icon(state.menu?'close':'menu')}</button></div></div>${state.menu?`<nav id="public-menu" aria-label="Mobile public navigation" class="wrap flex gap-5 border-t border-line py-2 md:hidden">${navLink('Home','#/',path==='/')}${navLink('About Us','#/about',path==='/about')}${navLink('Member Login','#/login',path==='/login')}</nav>`:''}</header>`
}
function footer() {
  return `<footer class="bg-ink text-white"><div class="wrap py-11"><div class="flex flex-wrap items-start justify-between gap-5 border-b border-white/25 pb-8"><div>${brand()}<p class="mt-3 max-w-xs leading-relaxed text-neutral-300">Church multimedia. Serving together, behind the scenes.</p></div><nav class="flex flex-wrap gap-5" aria-label="Footer"><a class="inline-flex min-h-11 items-center" href="#/">Home</a><a class="inline-flex min-h-11 items-center" href="#/about">About Us</a><button class="min-h-11 underline-offset-4 hover:underline" data-act="jump:requests">Media Requests</button></nav></div><div class="flex flex-wrap justify-between gap-2 pt-6 font-mono text-sm text-neutral-300"><span>© ${year} NEXTGEN Multimedia.</span><span>BEHIND THE SERVICE / EST. IN COMMUNITY</span></div></div></footer>`
}
function publicCards(upcoming) {
  const rows = read('sermons').filter(r=>upcoming ? r.Status==='Upcoming' && r.Date>=iso() && r.Date<=iso(7) : r.Status==='Completed' && r.Date>=iso(-7) && r.Date<iso()).sort((a,b)=>upcoming?a.Date.localeCompare(b.Date):b.Date.localeCompare(a.Date))
  return grid(rows.map(r=>`<article class="group min-w-0 overflow-hidden border border-line bg-white"><div class="relative">${thumbnail(r.Thumbnail)}<span class="absolute top-3 left-3 bg-white px-2.5 py-1.5 font-mono text-xs font-medium uppercase tracking-wider">${clean(r.Service)}</span></div><div class="p-5"><div class="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-subtle"><span class="inline-flex items-center gap-1.5">${icon('calendar',15)}${clean(stamp(r.Date))}</span><span class="inline-flex items-center gap-1.5">${icon('clock',15)}${formattedTime(r.Time)}</span></div><h3 class="text-[21px] font-extrabold tracking-[-.045em]">${clean(r.Title)}</h3><p class="mt-1 text-sm text-subtle">${clean(r.Location)}</p><div class="mt-4">${url(r['YouTube URL']) ? external(upcoming?'YouTube Premiere':'Watch on YouTube',url(r['YouTube URL']),'btn-outline') : act(upcoming?'YouTube Premiere':'Watch replay',`video:${r.id}`,'btn-outline','play')}</div></div></article>`).join('') || empty(upcoming?'No upcoming services':'No recent replays'), 'sm:grid-cols-2 lg:grid-cols-3')
}
function publicHome() {
  const home = published('content').find(r=>r.Section==='Home')
  const request = published('content').find(r=>r.Section==='External SOP')
  return `<main id="main"><section class="relative isolate flex min-h-[540px] items-center overflow-hidden bg-[#161616] text-white lg:min-h-[558px]">
    <div class="absolute inset-0 -z-10">${photo(asset('hero'),'A church multimedia camera filming a live worship service','[&_img]:object-[65%_50%]',true)}<div class="hero-shade absolute inset-0"></div></div>
    <div class="wrap relative py-22 md:py-20"><div class="eyebrow mb-6 text-neutral-200">NEXTGEN / CHURCH MULTIMEDIA</div><h1 id="page-heading" tabindex="-1" class="display max-w-[780px]">${home?.Title==='Behind the service.'||!home ? 'Behind the<br>service.' : clean(home.Title)}</h1><p class="mt-6 max-w-[410px] text-[16px] leading-relaxed text-neutral-200 md:text-[17px]">${clean(home?.Description)}</p><div class="mt-8 flex flex-wrap gap-3">${act('Explore Next Service','jump:upcoming','btn-white','arrow')}${link('About Us','#/about','!border-white/50 !bg-transparent !text-white hover:!bg-white hover:!text-ink','diagonal')}</div></div>
    <div class="absolute right-6 bottom-6 hidden items-center gap-2 font-mono text-sm tracking-wide text-white md:right-12 md:flex xl:right-16"><span class="h-px w-7 bg-white/80"></span> 01 / BEHIND THE LENS</div>
  </section>
  ${section('upcoming',sectionHead('01 / WHAT’S NEXT','Upcoming Sermon',`<span class="inline-flex min-h-11 items-center gap-2 border border-line px-3 font-mono text-sm text-subtle">${icon('calendar',16)} NEXT 7 DAYS</span>`)+publicCards(true),'py-12 lg:pt-14 lg:pb-17')}
  ${section('latest',sectionHead('02 / THE REPLAY','Last Sermon')+publicCards(false),'border-y border-line bg-paper py-14 lg:py-17')}
  ${section('requests',sectionHead('03 / EXTERNAL SOP',request?.Title || 'Media requests.')+text(request?.Description,'mb-6')+grid([['01','Penayangan','Request to display your materials.', 'Poster · Video · Other media'],['02','Pembuatan','Request help creating materials for your ministry.', 'Poster · Logo · Video · Other media']].map(([num,title,desc,items])=>panel(`<div class="mb-5 font-mono text-sm text-subtle">/ ${num}</div>${sub(title)}${text(desc)}<p class="mt-3 text-sm font-bold">${items}</p><div class="mt-5">${external('Hubungi Lebih Lanjut',whatsapp(title),'btn-outline')}</div>`)).join(''),'md:grid-cols-2'),'py-14 lg:py-17')}</main>`
}
function about() {
  const content=published('content').find(r=>r.Section==='About Us')
  return `<main id="main">${section('about',`<div class="grid items-center gap-8 md:grid-cols-2">${titleBlock('01 / About NEXTGEN',content?.Title || 'The team behind the scenes.',content?.Description || '')}<div class="aspect-[1.65]">${photo(asset('hero'),'Production camera documenting a worship service')}</div></div>`,'bg-paper py-14 lg:py-20')}
  ${section('divisions',sectionHead('02 / HOW WE SERVE','Division Overview')+grid(divisions.map((d,i)=>panel(`<div class="mb-5">${thumbnail(i%3)}</div><div class="badge mb-4" style="border-left:3px solid ${d.color}">${d.name}</div>${sub(d.role)}${text(d.detail)}<ul class="mt-4 list-disc space-y-1 pl-5 text-sm">${d.tasks.map(t=>`<li>${clean(t)}</li>`).join('')}</ul><div class="mt-5 border-t border-line pt-4 text-sm"><strong>PIC:</strong> ${d.pic}</div>`)).join(''),'md:grid-cols-2'),'py-14')}
  ${section('join',sectionHead('03 / JOIN THE TEAM','Serve with us.')+text('New volunteers are welcome. Tell us which division and service level you’re interested in, and a team lead can guide you through orientation and a first rehearsal.','mb-5 max-w-xl')+external('Contact via WhatsApp',whatsapp()),'border-t border-line bg-paper py-14')}</main>`
}

function auth(path) {
  const signup=path==='/signup'
  return `<main id="main" class="wrap grid min-h-[min(720px,87vh)] items-stretch gap-0 py-6 md:grid-cols-[.95fr_1fr] md:py-10"><aside class="relative isolate hidden min-h-[570px] flex-col justify-end overflow-hidden bg-ink p-8 text-white md:flex xl:p-12"><div class="absolute inset-0 -z-10">${photo(asset('hero'),'Camera crew filming in church','[&_img]:object-right')}<div class="absolute inset-0 bg-black/55"></div></div><div class="eyebrow mb-4">NEXTGEN / MEMBER ACCESS</div><p class="heading max-w-sm">Serve with purpose.</p></aside><div class="flex items-center justify-center border border-line bg-white px-5 py-8 md:px-8"><div class="w-full max-w-sm">${titleBlock('Member access',signup?'Create an account.':'Welcome back.',signup?'Sign up to request access to the NEXTGEN workspace.':'Sign in to your NEXTGEN workspace.')}
  <form data-form="${signup?'signup':'login'}" class="grid gap-3">${signup?field('Name','text','',true,'autocomplete="name"'):''}${field('Email','email','',true,'autocomplete="email"')}${field('Password','password','',true,`minlength="8" autocomplete="${signup?'new-password':'current-password'}"`)}${signup?field('Confirm password','password','',true,'minlength="8" autocomplete="new-password"'):''}<p class="text-sm text-red-900" data-form-error role="alert"></p><button class="btn">${signup?'Create Account':'Login'}${icon('arrow')}</button></form>
  <div class="mt-3 grid">${act(signup?'Sign Up with Google':'Continue with Google',signup?'google:signup':'google:login','btn-outline')}</div>
  <p class="mt-4 text-sm">${signup?'Already have an account?':'New to NEXTGEN?'} <a class="inline-flex min-h-11 items-center font-extrabold underline" href="${signup?'#/login':'#/signup'}">${signup?'Log in':'Sign up'}</a></p>
  <div class="mt-4 border-t border-line pt-4"><p class="mb-2 text-sm font-semibold text-subtle">Prototype only. Don’t enter real credentials.</p><div class="flex flex-wrap gap-2">${act('Preview member','demo:alex','btn-outline')}${act('Preview admin','demo:riley','btn-outline')}</div></div></div></div></main>`
}
function pending() {
  return `<main id="main" class="wrap py-20"><div class="mx-auto max-w-xl">${panel(`${titleBlock('Account status','Access pending.',`Hi ${member()?.Name || 'there'}. Your demo account is active, but a Super Admin still needs to assign your role and service levels.`)}${tag('Awaiting assignment')}<div class="mt-5 flex flex-wrap gap-2">${link('Back to Home','#/','btn-outline')}${act('Sign out','logout')}</div>`)}</div></main>`
}

function workspace(area, key, body) {
  const isAdmin=area==='admin'; const nav=isAdmin?admin:internal
  const display=nav.find(([id])=>id===key)?.[1] || 'Overview'
  return `<div class="min-h-screen bg-paper"><header class="sticky top-0 z-20 border-b border-line bg-white"><div class="flex h-[69px] items-center justify-between gap-2 px-4 md:px-6"><div class="flex min-w-0 items-center gap-3"><button class="btn btn-outline !px-3 lg:hidden" data-act="menu" aria-label="Toggle workspace navigation" aria-expanded="${state.menu}" aria-controls="side">${icon(state.menu?'close':'menu')}</button>${brand()}<span class="badge hidden sm:inline-flex">${isAdmin?'Admin Console':'Member Workspace'}</span></div><div class="flex items-center gap-2"><button class="btn btn-outline !px-3" data-act="notifications" aria-label="Notifications">${icon('bell')}</button><button class="flex min-h-11 items-center gap-2 border border-line pr-2 pl-1.5 text-left hover:bg-paper" data-act="profile" aria-label="Profile menu">${avatar(member()?.Name)}<span class="hidden text-sm font-bold sm:inline">${clean(member()?.Name)}</span>${icon('down',14)}</button></div></div></header>
  <div class="grid lg:grid-cols-[236px_minmax(0,1fr)]"><aside id="side" class="${state.menu?'block':'hidden'} border-b border-line bg-white lg:sticky lg:top-[69px] lg:block lg:h-[calc(100dvh-69px)] lg:overflow-y-auto lg:border-r lg:border-b-0"><nav aria-label="${isAdmin?'Admin':'Member'} navigation" class="grid gap-0.5 p-3"><p class="px-3 py-3 font-mono text-sm uppercase tracking-wide text-subtle">${isAdmin?'Manage':'Workspace'}</p>${nav.map(([id,label,glyph])=>`<a href="#/${area}/${id}" class="side-link" ${id===key?'aria-current="page"':''}>${icon(glyph,17)}${label}</a>`).join('')}<a href="#/" class="side-link mt-3 border-t border-line">${icon('diagonal',16)} Public website</a>${member()?.Role==='Super Admin'?`<a class="side-link" href="#/${isAdmin?'member/home':'admin/overview'}">${icon('layers',16)} ${isAdmin?'Member workspace':'Admin console'}</a>`:''}</nav></aside>
  <main id="main" class="mx-auto w-full min-w-0 max-w-[1380px] p-4 md:p-8 xl:p-10"><nav aria-label="Breadcrumb" class="mb-5 flex flex-wrap items-center gap-2 text-sm text-subtle"><a href="#/${area}/${isAdmin?'overview':'home'}" class="inline-flex min-h-11 items-center font-bold">${isAdmin?'Admin':'Workspace'}</a>${icon('right',14)}<span aria-current="page">${display}</span></nav>${body}</main></div></div>`
}
function tabs(items, selected, name) {
  return `<div role="group" aria-label="${clean(name)}" class="mb-5 flex flex-wrap gap-2">${items.map(t=>`<button type="button" aria-pressed="${selected===t}" data-act="${name}:${clean(t)}" class="btn ${selected===t?'':'btn-outline'}">${clean(t)}</button>`).join('')}</div>`
}
function memberHome() {
  const entries=[['guide','Service Guide','Prepare your materials and track your service checklist.','book'],['schedule','Upcoming Schedule & Project','Review song lists, upcoming events, and team projects.','calendar'],['learning','Learning Center','Build practical production skills and complete module tests.','play']]
  return `<section class="mb-6 bg-ink px-5 py-8 text-white md:px-8 md:py-10"><div class="eyebrow mb-4 text-neutral-300">Member Overview</div><h1 class="heading" id="page-heading" tabindex="-1">Welcome, ${clean(member()?.Name.split(' ')[0])}.</h1><p class="mt-3 text-neutral-300">${clean(member()?.['Service levels']?.join(' · ') || 'Multimedia Team')} / ${clean(stamp(new Date()))}</p><div class="mt-6 flex flex-wrap items-center gap-2">${icon('bell',16)}<span>Team announcement: Review the run of show before this week’s rehearsal.</span></div></section>
  ${grid([['Vision','Help our church engage with worship and teaching through thoughtful multimedia.'],['Mission','Support every service with reliable production, clear communication, and careful preparation.'],['Values','Serve together. Practice consistently. Take care of people and equipment.']].map(([a,b])=>panel(`${sub(a)}${text(b)}`)).join(''))}
  <section class="mt-8">${sub('Latest Documentation')}${grid(published('media').map(m=>`<article class="overflow-hidden border border-line bg-white">${photo(m.Image,m.Title,'aspect-[2]')}<p class="p-4 font-bold">${clean(m.Title)}</p></article>`).join('')||empty('No documentation yet'))}</section>
  <section class="mt-8">${sub('Explore the workspace')}${grid(entries.map(([id,label,desc,glyph])=>`<a class="panel group block hover:border-ink" href="#/member/${id}">${icon(glyph,23)}<h3 class="mt-4 mb-2 font-extrabold">${label}</h3>${text(desc)}<span class="mt-3 inline-flex items-center gap-2 text-sm font-bold">Open ${icon('arrow',16)}</span></a>`).join(''))}</section>`
}
function department() {
  const positions=read('structure').filter(r=>r.Status==='Active')
  const pCard=p=>`<div class="relative flex items-center gap-3 border border-line bg-white p-4 text-left">${avatar(p.Name)}<div><p class="font-extrabold">${clean(p.Role)}</p><p class="text-sm text-subtle">${clean(p.Name)}</p></div></div>`
  return titleBlock('Our team','About Department','Meet the people coordinating NEXTGEN production and its divisions.')+`<section class="panel text-center">${sub('Organizational structure')}${positions.length?`<div class="mx-auto grid max-w-sm">${pCard(positions[0])}</div>${positions.length>1?`<div class="mx-auto h-6 w-px bg-neutral-400"></div><div class="mx-auto hidden h-px w-3/4 bg-neutral-400 xl:block"></div><div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-3">${positions.slice(1).map(p=>`<div><div class="mx-auto hidden h-6 w-px bg-neutral-400 xl:block"></div>${pCard(p)}</div>`).join('')}</div>`:''}`:empty('No positions assigned')}</section>`
}
function guide() {
  const g=published('guides').find(r=>r.Title===state.guide)
  const prep=list(g?.Preparation)
  return titleBlock('Prepare & serve','Service Guide','Select a service level to review its preparation, responsibilities, and technical requirements.')+tabs(levels,state.guide,'guide')+(g?grid(panel(`${sub(`${g.Title} checklist`)}${text(`${prep.filter((_,i)=>state.checks.has(`${g.id}:${i}`)).length} of ${prep.length} tasks complete`, 'mb-4')}<div class="grid">${prep.map((item,i)=>`<label class="flex min-h-11 items-center gap-3 border-t border-line py-2"><input aria-label="${clean(item)}" class="size-5 accent-black" type="checkbox" data-check="${g.id}:${i}" ${state.checks.has(`${g.id}:${i}`)?'checked':''}>${clean(item)}</label>`).join('')}</div>`)+panel(`${sub('Service-day details')}<dl class="grid gap-3">${['Practice','Arrival','Responsibilities','Dress code','Technical requirements'].map(label=>`<div class="border-t border-line pt-3"><dt class="font-extrabold">${label}</dt><dd class="mt-1 text-subtle">${clean(g[label])}</dd></div>`).join('')}</dl>`),'lg:grid-cols-[.85fr_1.15fr]'):empty('No published guide for this level.'))
}
function schedule() {
  const events=read('events').filter(r=>r.Status==='Scheduled' && r.Date>=iso()).sort((a,b)=>a.Date.localeCompare(b.Date))
  return titleBlock('Planning','Upcoming Schedule & Project','Set lists, events and ongoing work for the team.')+`${sub('Song List')}${grid(['Cornerstone','Teens','Kids'].map(category=>panel(`<h3 class="subheading mb-3">${category}</h3><ol class="list-decimal space-y-2 pl-5">${published('songs').filter(r=>r.Title===category).flatMap(r=>list(r.Songs)).map(s=>`<li>${clean(s)}</li>`).join('')||'<li>No songs published.</li>'}</ol>`)).join(''))}
  <div class="mt-8">${sub('Schedule & Event')}${grid(events.map(r=>panel(`${tag(stamp(r.Date))}<h3 class="mt-3 font-extrabold">${clean(r.Title)}</h3>${text(`${formattedTime(r.Time)} · ${r.Location}`,'mt-1')}${text(r.Description,'mt-2')}`)).join('')||empty('No scheduled events'),'md:grid-cols-2')}</div>
  <div class="mt-8">${sub('Projects')}${grid(read('projects').map(r=>panel(`${tag(r.Status)}<h3 class="mt-3 font-extrabold">${clean(r.Title)}</h3>${text(r.Description,'mt-2')}<p class="mt-3 text-sm font-bold">${clean(r.Timeline)} · ${clean(r.Team)}</p>`)).join('')||empty('No projects'),'md:grid-cols-2')}</div>`
}
function historyTable(rows, showMember=false) {
  return rows.length?table(['Session',...(showMember?['Member']:[]),'Date','Time','Service level','Status'],rows.map(r=>[clean(r.title),...(showMember?[clean(get('users',r.user)?.Name || 'Former member')]:[]),clean(stamp(r.date)),clean(r.time),clean(r.service),tag(r.status)])):empty('No attendance records yet.','Completed demo check-ins will appear here.')
}
function attendance() {
  const rows=state.records.filter(r=>r.user===state.user)
  return titleBlock('Check in','Attendance','Scan the session QR displayed at church. Only session QR codes are accepted.')+grid(panel(`${sub('Session QR check-in')}<div class="relative my-4 grid aspect-[1.85] max-h-52 place-items-center bg-ink text-white"><div class="grid size-28 place-items-center border border-white/60">${icon('scan',70)}</div><span class="absolute bottom-3 left-3 font-mono text-sm">SCANNER PREVIEW</span></div>${text('Point your camera at the session QR code. This prototype simulates scans without camera access.','mb-4')}${act('Open QR Scanner','scanner','','scan')}`)+panel(`${sub('Your attendance')}<div class="grid grid-cols-2 gap-3">${stat('Check-ins',rows.length)}${stat('On time',rows.filter(r=>r.status==='On Time').length)}</div>`),'lg:grid-cols-2')+`<section class="mt-8">${sub('Attendance History')}${historyTable(rows)}</section>`
}
function sop() {
  const categories=['All','Operating rules','Equipment','Procedures','Technical']
  const items=published('procedures').filter(r=>state.category==='All'||r.Category===state.category)
  return titleBlock('Operations','Standard Operating Procedures','Quick references for safe, consistent equipment operation.')+tabs(categories,state.category,'category')+(items.map(r=>`<details class="panel mb-3"><summary class="flex min-h-11 items-center justify-between gap-2 font-extrabold"><span>${clean(r.Title)} <span class="ml-1 hidden sm:inline-flex">${tag(r.Category)}</span></span>${icon('down')}</summary><div class="mt-4 grid gap-4"><div class="grid gap-3 sm:grid-cols-2"><p><strong>Do:</strong> ${clean(r.Do)}</p><p><strong>Don’t:</strong> ${clean(r["Don't"])}</p></div>${text(r.Instructions)}<div>${act('Quick reference',`procedure:${r.id}`,'btn-outline','file')}</div></div></details>`).join('')||empty('No procedures in this category.'))
}
const recordQuiz = id => results.find(r=>r.user===state.user && r.quiz===id)
function learning() {
  const modules=published('materials')
  const m=modules.find(r=>r.id===state.drill)
  if(m) return `${act('Back to Learning Center','module:','btn-outline')}<div class="mt-5">${titleBlock(m.Division,m.Title,m.Description)}</div>${panel(`${sub('Learning materials & instructions')}<ol class="list-decimal space-y-2 pl-5">${list(m.Instructions).map(x=>`<li>${clean(x)}</li>`).join('')}</ol>`)}<section class="mt-6">${sub('Module tests')}${grid(published('quizzes').filter(q=>q.Module===m.Title).map(q=>{const r=recordQuiz(q.id);return panel(`<h3 class="font-extrabold">${clean(q.Test)}</h3>${text(r?`Completed · Score: ${r.score}%`:'One attempt · No time limit','my-3')}${act(r?'View result':`Start ${q.Test.toLowerCase()}`,`quiz:${q.id}`,r?'btn-outline':'','arrow')}`)}).join('')||empty('No tests published.'),'md:grid-cols-2')}</section>`
  return titleBlock('Skills development','Learning Center','Explore technical modules, practice practical skills, and track your progress.')+tabs(['All',...divisions.map(d=>d.name)],state.learning,'learning')+grid(modules.filter(r=>state.learning==='All'||r.Division===state.learning).map((x,i)=>`<article class="overflow-hidden border border-line bg-white">${thumbnail(i%3)}<div class="p-5"><div class="mb-3 flex flex-wrap gap-2">${tag(x.Division)}${tag(x.Difficulty)}</div><h2 class="subheading">${clean(x.Title)}</h2>${text(x.Description,'my-3')}${act('Open module',`module:${x.id}`,'btn-outline','arrow')}</div></article>`).join('')||empty('No learning modules in this division.'))
}
function rankings() {
  const eligible=results.filter(r=>r.year===state.annual && get('users',r.user)?.Status==='Active')
  const unique=[...new Set(eligible.map(r=>r.user))]
  const ranks=unique.map(user=>{const parts=divisions.map(d=>eligible.filter(r=>r.user===user&&r.division===d.name).reduce((t,r)=>t+r.score,0));return {user,parts,total:parts.reduce((a,b)=>a+b,0)}}).sort((a,b)=>b.total-a.total)
  const max=Math.max(100,...ranks.map(r=>r.total))
  return titleBlock('Annual scores','Leaderboard','Rankings use combined scores from completed tests, with each division shown as its own segment.')+`<div class="panel"><div class="mb-5 flex flex-wrap items-center justify-between gap-4"><div class="flex flex-wrap gap-2">${divisions.map(d=>`<span class="badge"><span class="size-2.5" style="background:${d.color}"></span>${d.name}</span>`).join('')}</div><label class="inline-flex items-center gap-2 font-bold">Year <select class="field !w-auto" data-input="annual">${[...new Set([year-2,year-1,year,year+1,2026,2027])].sort().map(y=>`<option ${state.annual===y?'selected':''}>${y}</option>`).join('')}</select></label></div>
  ${ranks.length?`<ol class="grid">${ranks.map((r,i)=>`<li class="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 border-t border-line py-4 md:grid-cols-[36px_minmax(150px,1fr)_minmax(160px,1.3fr)_75px]"><span class="font-mono text-sm">${String(i+1).padStart(2,'0')}</span><div class="flex items-center gap-2">${avatar(get('users',r.user)?.Name)}<strong>${clean(get('users',r.user)?.Name)}</strong></div><div class="col-span-full row-start-2 md:col-span-1 md:row-auto"><div class="flex h-3 w-full overflow-hidden bg-paper" role="img" aria-label="${r.parts.map((p,j)=>`${divisions[j].name}: ${p}`).join(', ')}">${r.parts.map((p,j)=>`<span style="width:${p/max*100}%;background:${divisions[j].color}" title="${divisions[j].name}: ${p}"></span>`).join('')}</div></div><span class="col-start-3 row-start-1 text-right font-mono text-sm font-medium md:col-start-4 md:row-auto">${r.total} pts</span></li>`).join('')}</ol>`:empty('No scores for this year.','Select a different annual period to see completed results.')}</div>`
}

const memberPages={home:memberHome,department,guide,schedule,attendance,sop,learning,leaderboard:rankings}

function field(name,type='text',value='',required=true,attrs=''){
  const label=`<span class="block text-sm font-extrabold">${clean(name)}</span>`
  const base=`name="${clean(name)}" class="field" ${required?'required':''} ${attrs}`
  let control=type==='textarea'?`<textarea rows="3" ${base}>${clean(value)}</textarea>`:type.includes('|')?`<select ${base}>${type.split('|').map(t=>`<option ${t===value?'selected':''}>${clean(t)}</option>`).join('')}</select>`:`<input type="${type==='image'?'file':type}" ${base} ${type==='image'?'accept="image/png,image/jpeg,image/webp" data-upload':`value="${clean(value)}"`}>`
  if(type==='levels') return `<fieldset class="border border-line px-3"><legend class="px-1 text-sm font-extrabold">${clean(name)}</legend><div class="flex flex-wrap gap-x-4">${levels.map(x=>`<label class="inline-flex min-h-11 items-center gap-2"><input type="checkbox" class="size-4 accent-black" name="${clean(name)}" value="${x}" ${value?.includes(x)?'checked':''}>${x}</label>`).join('')}</div></fieldset>`
  return `<label class="grid gap-1.5">${label}${control}</label>`
}
const stat=(label,value)=>`<div class="min-w-0 border border-line bg-white p-4"><p class="text-sm font-bold text-subtle">${clean(label)}</p><p class="mt-2 text-3xl font-extrabold tracking-tight">${clean(value)}</p></div>`
const table=(heads,rows)=>`<div class="overflow-x-auto border border-line bg-white" tabindex="0" role="region" aria-label="Data table"><table class="w-full border-collapse text-left text-sm"><thead class="bg-paper"><tr>${heads.map(h=>`<th scope="col" class="px-4 py-3 font-extrabold">${clean(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr class="border-t border-line">${r.map(v=>`<td class="px-4 py-3 align-middle">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
function overview(){
  const metrics=[['Active users',read('users').filter(x=>x.Status==='Active').length],['Upcoming services',read('sermons').filter(x=>x.Date>=iso()&&x.Status==='Upcoming').length],['Open sessions',read('sessions').filter(x=>x.Status==='Open').length],['Recorded scores',results.length]]
  return titleBlock('NEXTGEN / Console','Dashboard Overview','Manage content, support members, and track multimedia operations.')+grid(metrics.map(([a,b])=>stat(a,b)).join(''),'grid-cols-2 xl:grid-cols-4')+`<section class="panel mt-5">${sub('Learning scores by division')}${divisions.map(d=>{const count=results.filter(r=>r.division===d.name).length;return `<div class="mb-3 grid grid-cols-[83px_1fr_36px] items-center gap-3 text-sm"><span>${d.name}</span><div class="h-3 bg-paper"><div class="h-full" style="background:${d.color};width:${100*count/Math.max(results.length,1)}%"></div></div><span>${count}</span></div>`}).join('')}</section><section class="mt-6">${sub('Manage NEXTGEN')}${grid(admin.slice(1).map(([id,label,glyph])=>`<a class="panel flex items-center gap-3 font-extrabold hover:border-ink" href="#/admin/${id}">${icon(glyph)}${label}${icon('diagonal',15)}</a>`).join(''))}</section>`
}
const storeKey = key => key==='roles'?'users':key
function adminTable(key){
  const data=read(storeKey(key)), [singular,spec]=schemas[key], headers=spec.map(s=>s.split(':')[0])
  const cols=key==='users'?headers:key==='media'?['Title','Image','Size','Status']:headers.filter((_,i)=>i<4||headers[i]==='Status').slice(0,5)
  const options=[...new Set(data.map(r=>r.Status).filter(Boolean))]
  const matched=data.filter(r=>Object.values(r).join(' ').toLowerCase().includes(state.query.toLowerCase())&&(state.filter==='All'||r.Status===state.filter)).sort((a,b)=>nameOf(a).localeCompare(nameOf(b))*(state.sort==='asc'?1:-1))
  const pages=Math.max(1,Math.ceil(matched.length/5)); state.page=Math.min(state.page,pages)
  const label=admin.find(x=>x[0]===key)[1]
  const toolbar=`<div class="mb-4 flex flex-wrap items-end gap-2"><label class="grid grow gap-1.5 text-sm font-bold">Search<input class="field" type="search" data-input="search" placeholder="Search records" value="${clean(state.query)}"></label><label class="grid gap-1.5 text-sm font-bold">Status<select class="field" data-input="filter">${['All',...options].map(s=>`<option ${s===state.filter?'selected':''}>${clean(s)}</option>`).join('')}</select></label><label class="grid gap-1.5 text-sm font-bold">Sort by name<select class="field" data-input="sort"><option value="asc" ${state.sort==='asc'?'selected':''}>A–Z</option><option value="desc" ${state.sort==='desc'?'selected':''}>Z–A</option></select></label>${act(`Add ${singular.toLowerCase()}`,`edit:${key}`,'','plus')}</div>`
  return titleBlock('Administration',label,`${matched.length} matching ${matched.length===1?'record':'records'} · Demo data for this session`)+toolbar+(matched.length?table([...cols,'Actions'],matched.slice((state.page-1)*5,state.page*5).map(r=>[...cols.map(c=>c==='Status'?tag(r[c]):c==='Image'&&r[c]?photo(r[c],r.Title,'!h-12 !w-20'):clean(Array.isArray(r[c])?r[c].join(', ')||'—':r[c]||'—')),`<div class="flex gap-1">${act('View',`view:${key}:${r.id}`,'btn-outline')}${act('Edit',`edit:${key}:${r.id}`,'btn-outline')}${act('Delete',`delete:${key}:${r.id}`,'btn-outline')}</div>`])):empty('No matching records.','Change your filters or add a record.'))+`<div class="mt-4 flex flex-wrap justify-between gap-2"><p class="self-center text-sm font-bold">Page ${state.page} of ${pages}</p><div class="flex gap-2"><button class="btn btn-outline" data-act="page:${state.page-1}" ${state.page<=1?'disabled':''}>Previous</button><button class="btn btn-outline" data-act="page:${state.page+1}" ${state.page>=pages?'disabled':''}>Next</button></div></div>`+(key==='sessions'?`<section class="mt-7">${sub('Attendance report')}${historyTable(state.records,true)}</section>`:key==='quizzes'?`<section class="mt-7">${sub('Participant results')}${table(['Member','Division','Score','Attempt'],results.map(r=>[clean(get('users',r.user)?.Name||'Former member'),clean(r.division),`${r.score}%`,'Completed']))}</section>`:'')
}
function render(){
  const path=route(), [,area,key]=path.split('/')
  const user=member()
  let body
  if(area==='member'||area==='admin'){
    if(!user||user.Status==='Deactivated') body=publicNav('/login')+auth('/login')
    else if(user.Role==='Unassigned'||user.Status==='Pending') body=publicNav('/pending')+pending()
    else if(area==='admin'&&user.Role!=='Super Admin') body=workspace('member','home',empty('Admin access required.', 'Use the member sidebar to return to your workspace.'))
    else if(area==='member') body=workspace(area,key,(memberPages[key]||memberHome)())
    else body=workspace(area,key,key==='ranks'?rankings():schemas[key]?adminTable(key):overview())
  }else body=publicNav(path)+(path==='/about'?about()+footer():path==='/signup'||path==='/login'?auth(path):path==='/pending'?pending():publicHome()+footer())
  root.innerHTML=`<a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-4" data-act="main">Skip to content</a>${body}<div id="toast" role="status" class="fixed right-4 bottom-4 z-30 max-w-[85vw] border border-white bg-ink px-4 py-3 text-sm font-bold text-white" ${state.message?'':'hidden'}>${clean(state.message)}</div><dialog class="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,630px)] overflow-y-auto border border-line bg-white p-5 md:p-7" aria-labelledby="dialog-title"></dialog>`
  if(nextFocus){ nextFocus=false; root.querySelector('#page-heading')?.focus({preventScroll:true}) }
}
function openDialog(title,body,key=''){
  const dialog=root.querySelector('dialog')
  if(!dialog.open) modalReturn=document.activeElement
  modalKey=key
  dialog.innerHTML=`<div class="mb-5 flex items-start justify-between gap-3"><h2 id="dialog-title" class="subheading pt-2" tabindex="-1">${clean(title)}</h2><button type="button" class="btn btn-outline !px-3" data-act="close" aria-label="Close dialog">${icon('close')}</button></div>${body}`
  if(!dialog.open) dialog.showModal()
  dialog.querySelector('h2').focus()
  dialog.onclose=()=>{if(modalReturn?.isConnected)modalReturn.focus();modalKey=''}
}
function closeDialog(){root.querySelector('dialog')?.close()}
function edit(key,id){
  const [noun,fields]=schemas[key], r=get(storeKey(key),id)
  upload=null
  openDialog(`${id?'Edit':'Add'} ${noun.toLowerCase()}`,`<form data-form="edit" data-key="${key}" data-id="${id||''}" class="grid gap-3">${fields.map(f=>{const [n,t]=f.split(':');return field(n,t,r?.[n],!(t==='url'||t==='levels'||(t==='image'&&r)))}).join('')}${key==='media'?`<div id="upload-preview">${r?.Image?photo(r.Image,r.Title,'aspect-video'):''}</div>`:''}${key==='quizzes'?text('One question per line: Prompt | Choice A | Choice B | Choice C | Correct choice number (1–3).') : ''}<p data-form-error role="alert" class="text-sm text-red-900"></p><button class="btn">Save ${clean(noun.toLowerCase())}</button></form>`)
}
const quizQuestions=q=>list(q?.Questions).map(line=>line.split('|').map(x=>x.trim())).filter(t=>t.length===5 && /^[1-3]$/.test(t[4]))
function quiz(id) {
  const q=get('quizzes',id), result=recordQuiz(id), questions=quizQuestions(q)
  if(!q)return
  if(result){openDialog('Test completed',`<div class="panel">${tag('Recorded')}<p class="heading mt-3">${result.score}%</p>${text(q.Title,'mt-3')}${text('Your score has been saved for this prototype session. No retakes.','mt-2')}</div>`);return}
  if(!questions.length){openDialog(q.Title,empty('No questions have been published.'));return}
  if(state.quiz?.id!==id)state.quiz={id,index:0,answers:{}}
  const {index,answers}=state.quiz, question=questions[index]
  openDialog(q.Title,`<p class="mb-4 font-mono text-sm text-subtle">Question ${index+1} of ${questions.length} / No time limit</p><form data-form="quiz" class="grid gap-4"><fieldset><legend class="mb-3 text-lg font-extrabold">${clean(question[0])}</legend>${question.slice(1,4).map((a,i)=>`<label class="mb-2 flex min-h-11 items-center gap-3 border border-line px-3 py-2"><input required type="radio" name="answer" value="${i+1}" class="size-4 accent-black" ${answers[index]===i+1?'checked':''}>${clean(a)}</label>`).join('')}</fieldset><div class="flex flex-wrap gap-2">${index?act('Previous','quiz-back','btn-outline'):''}<button class="btn">${index+1===questions.length?'Review submission':'Next question'}${icon('arrow')}</button></div></form>`,'quiz')
}
function scanner(message='Align the session QR code inside the frame.'){
  const session=read('sessions').find(r=>r.Status==='Open')
  openDialog('Scan attendance QR',`<div class="mb-4 grid aspect-video max-h-52 place-items-center bg-ink text-white">${icon('scan',96)}</div><p role="status" class="mb-2 font-extrabold">${clean(message)}</p>${text(session?`Demo session: ${session.Title}`:'No active demo session.','mb-4')}<div class="flex flex-wrap gap-2">${act('Simulate valid QR','scan:valid')}${act('Invalid QR','scan:invalid','btn-outline')}${act('Expired session','scan:expired','btn-outline')}</div>`)
}
function qrSample(id){
  const n=21
  const blocks=Array.from({length:n*n},(_,i)=>{
    const x=i%n,y=Math.floor(i/n)
    const corner=[[0,0],[14,0],[0,14]].find(([a,b])=>x>=a&&x<a+7&&y>=b&&y<b+7)
    let show
    if(corner){const a=x-corner[0],b=y-corner[1];show=a===0||b===0||a===6||b===6||(a>=2&&a<=4&&b>=2&&b<=4)}
    else show=(i*17 ^ i>>2 ^ id.length*7)%7<3
    return show?`<rect x="${x+2}" y="${y+2}" width="1" height="1"/>`:''
  }).join('')
  return `<svg class="mx-auto size-40 border border-line" viewBox="0 0 25 25" role="img" aria-label="Illustrative session QR code, not scannable"><rect width="25" height="25" fill="white"/>${blocks}</svg>`
}
function login(id){const u=get('users',id);state.user=id;state.drill=null;state.quiz=null;statusText(''); go(u?.Role==='Super Admin'?'/admin/overview':u?.Role==='Member'?'/member/home':'/pending')}
let jumpAfter=''
root.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(!b)return
  e.preventDefault()
  const [a,k,id]=b.dataset.act.split(':')
  if(a==='main'){ const main=root.querySelector('main');main.setAttribute('tabindex','-1');main.focus();return }
  if(a==='menu'){ state.menu=!state.menu;render();root.querySelector('[data-act="menu"]')?.focus();return }
  if(a==='jump'){ if(route()!=='/'){jumpAfter=k;go('/')}else document.getElementById(k)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return }
  if(a==='close'){if(modalKey==='scan-update'){render()}else closeDialog();return}
  if(a==='video'){const r=get('sermons',k);openDialog(r?.Title||'Service video',text('A YouTube link has not been configured for this sample service. Add a Premiere or replay URL in Sermon Management.')+`<div class="mt-4">${external('Open YouTube search',`https://www.youtube.com/results?search_query=${encodeURIComponent(`${r?.Title || ''} church worship`)}`,'btn-outline')}</div>`);return}
  if(a==='demo'){login(k);return}
  if(a==='google'){openDialog('Google sign-in preview',text('Google is not connected in this prototype. Preview the member or administrator experience from the login page.'));return}
  if(a==='logout'){state.user=null;closeDialog();go('/');return}
  if(a==='profile'){openDialog('Your profile',`<div class="flex items-center gap-3">${avatar(member()?.Name)}<div><p class="font-extrabold">${clean(member()?.Name)}</p>${text(member()?.Role)}</div></div><div class="mt-5">${act('Sign out','logout','btn-outline')}</div>`);return}
  if(a==='notifications'){openDialog('Notifications',text('Team announcement: Review the run of show before this week’s rehearsal.'));return}
  if(['guide','category','learning'].includes(a)){state[a]=k;render();[...root.querySelectorAll('[data-act]')].find(x=>x.dataset.act===b.dataset.act)?.focus();return}
  if(a==='module'){state.drill=k;nextFocus=true;render();return}
  if(a==='procedure'){const r=get('procedures',k);openDialog(r.Title,`<p class="mb-3"><strong>Do:</strong> ${clean(r.Do)}</p><p class="mb-3"><strong>Don’t:</strong> ${clean(r["Don't"])}</p>${text(r.Instructions)}`);return}
  if(a==='scanner'){scanner();return}
  if(a==='scan'){
    const s=read('sessions').find(r=>r.Status==='Open')
    if(k==='invalid')scanner('Invalid QR. Scan a NEXTGEN session code.')
    else if(k==='expired'||!s)scanner('This attendance session has expired.')
    else if(state.records.some(r=>r.session===s.id&&r.user===state.user))scanner('Already checked in for this session.')
    else{state.records.unshift({session:s.id,user:state.user,title:s.Title,date:s.Date,time:formattedTime(s.Start),service:s.Service,status:s.Start<=s['On-time threshold']?'On Time':'Late'});render();scanner('Success! Your attendance has been recorded.');modalReturn=root.querySelector('[data-act="scanner"]')}
    return
  }
  if(a==='quiz'){quiz(k);return}
  if(a==='quiz-back'){state.quiz.index--;quiz(state.quiz.id);return}
  if(a==='quiz-submit'){
    const q=get('quizzes',k), questions=quizQuestions(q)
    if(!recordQuiz(k)) results.push({quiz:k,user:state.user,year,division:q.Division,score:Math.round(100*questions.filter((t,i)=>Number(t[4])===state.quiz.answers[i]).length/questions.length)})
    state.quiz=null;render();quiz(k);modalReturn=root.querySelector(`[data-act="quiz:${k}"]`);return
  }
  if(a==='page'){state.page=Number(k);render();root.querySelector('[data-input="search"]')?.focus();return}
  if(a==='edit'){edit(k,id);return}
  const r=get(storeKey(k),id)
  if(a==='view'&&r){openDialog(nameOf(r),`<dl class="mb-5 grid gap-3">${Object.entries(r).filter(([f])=>f!=='id').map(([f,v])=>`<div><dt class="font-bold">${clean(f)}</dt><dd class="whitespace-pre-wrap break-words text-subtle">${f==='Image'?photo(v,r.Title,'aspect-video'):clean(Array.isArray(v)?v.join(', '):v)}</dd></div>`).join('')}</dl>${k==='sessions'?`<div class="panel mb-4">${qrSample(r.id)}${text('Prototype QR preview · not scannable','mt-3 text-center')}</div>`:''}<div class="flex flex-wrap gap-2">${act('Edit',`edit:${k}:${id}`)}${k==='users'&&r.Status!=='Deactivated'?act('Deactivate',`deactivate:${k}:${id}`,'btn-outline'):''}</div>`);return}
  if((a==='delete'||a==='deactivate')&&r){openDialog(`${a==='delete'?'Delete':'Deactivate'} ${nameOf(r)}?`,text('This changes the demo data for the current browser session.','mb-5')+`<div class="flex gap-2">${act('Cancel','close','btn-outline')}${act(a==='delete'?'Delete record':'Deactivate account',`confirm-${a}:${k}:${id}`,'btn-danger')}</div>`);return}
  if(a==='confirm-delete'||a==='confirm-deactivate'){
    if(id===state.user){openDialog('Cannot change this account',text('Sign in as another administrator before removing or deactivating the current account.'));return}
    if(a==='confirm-delete')db[storeKey(k)]=read(storeKey(k)).filter(x=>x.id!==id)
    else if(r)r.Status='Deactivated'
    state.message=a==='confirm-delete'?'Record deleted.':'Account deactivated.';render()
  }
})
root.addEventListener('submit',e=>{
  const form=e.target.closest('[data-form]')
  if(!form)return
  e.preventDefault()
  const f=new FormData(form), type=form.dataset.form
  const error=s=>{form.querySelector('[data-form-error]').textContent=s}
  if(type==='signup'){
    if(!String(f.get('Name')).trim())return error('Enter your name.')
    if(f.get('Password')!==f.get('Confirm password'))return error('Passwords do not match.')
    if(read('users').some(u=>u.Email.toLowerCase()===String(f.get('Email')).toLowerCase()))return error('This email already exists in the demo.')
    const id=crypto.randomUUID()
    db.users.push({id,Name:String(f.get('Name')).trim(),Email:f.get('Email'),Role:'Unassigned',Status:'Active','Service levels':[],Created:iso()})
    login(id)
  }else if(type==='login'){
    const u=read('users').find(x=>x.Email.toLowerCase()===String(f.get('Email')).toLowerCase())
    if(!u||u.Status==='Deactivated')return error('Demo account not available. Use Preview member or Preview admin.')
    login(u.id)
  }else if(type==='edit'){
    const {key,id}=form.dataset, original=get(storeKey(key),id), values=Object.fromEntries(f)
    if(!String(values.Title||values.Name||'').trim())return error('Enter a title or name.')
    if(key==='sessions' && !(values.Start<=values['On-time threshold']&&values['On-time threshold']<=values.End&&values.Start<values.End))return error('Set the on-time threshold between the start and end times.')
    if(key==='quizzes' && (quizQuestions(values).length!==list(values.Questions).length||!quizQuestions(values).length))return error('Enter valid questions and a correct choice number from 1 to 3.')
    if('Service levels' in values||key==='users'||key==='roles')values['Service levels']=f.getAll('Service levels')
    if(key==='media'){
      if(!upload && !original)return error('Choose a supported image up to 5 MB and wait for the preview.')
      values.Image=upload?.src || original.Image;values.Size=upload?.size || original.Size
    }
    if(original)Object.assign(original,values)
    else db[storeKey(key)].push({...values,id:crypto.randomUUID(),...(key==='roles'?{Email:'',Created:iso()}: {})})
    state.message='Changes saved for this session.';render()
  }else if(type==='quiz'){
    const q=get('quizzes',state.quiz.id)
    state.quiz.answers[state.quiz.index]=Number(f.get('answer'))
    if(state.quiz.index+1<quizQuestions(q).length){state.quiz.index++;quiz(q.id)}
    else openDialog('Submit this test?',text('You can only submit once. Your score is recorded immediately.','mb-5')+`<div class="flex flex-wrap gap-2">${act('Review answers',`quiz:${q.id}`,'btn-outline')}${act('Confirm submission',`quiz-submit:${q.id}`)}</div>`)
  }
})
root.addEventListener('change',e=>{
  const el=e.target
  if(el.dataset.check){el.checked?state.checks.add(el.dataset.check):state.checks.delete(el.dataset.check);render();root.querySelector(`[data-check="${el.dataset.check}"]`)?.focus()}
  if(el.dataset.input && el.dataset.input!=='search'){state[el.dataset.input]=el.dataset.input==='annual'?Number(el.value):el.value;state.page=1;render();root.querySelector(`[data-input="${el.dataset.input}"]`)?.focus()}
  if(el.hasAttribute('data-upload')){
    const file=el.files[0];upload=null
    const msg=el.form.querySelector('[data-form-error]')
    if(!file)return
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024){msg.textContent='Choose a PNG, JPEG, or WebP image up to 5 MB.';el.value='';return}
    msg.textContent=''
    const reader=new FileReader()
    reader.onload=()=>{const preview=root.querySelector('#upload-preview');if(!preview)return;upload={src:reader.result,size:`${Math.max(1,Math.round(file.size/1024))} KB`};preview.innerHTML=photo(upload.src,file.name,'aspect-video')+text(upload.size)}
    reader.readAsDataURL(file)
  }
})
root.addEventListener('input',e=>{
  if(e.target.dataset.input!=='search')return
  state.query=e.target.value;state.page=1
  const pos=e.target.selectionStart
  render()
  const input=root.querySelector('[data-input="search"]');input.focus()
  if(pos!==null)input.setSelectionRange(pos,pos)
})
root.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.hidden=true},true)
window.addEventListener('hashchange',()=>{state.menu=false; state.query='';state.filter='All';state.sort='asc';state.page=1;state.message='';state.drill=null;nextFocus=true;render();window.scrollTo(0,0);if(jumpAfter){document.getElementById(jumpAfter)?.scrollIntoView();jumpAfter=''}})
render()
