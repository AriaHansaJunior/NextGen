export const today = new Date()
export const dateAt = (offset = 0) => { const d = new Date(today); d.setDate(d.getDate() + offset); return d }
export const stamp = (d, opts = { month: 'short', day: 'numeric', year: 'numeric' }) => new Intl.DateTimeFormat('en', opts).format(new Date(typeof d === 'string' && d.length === 10 ? `${d}T12:00:00` : d))
export const iso = offset => { const d = dateAt(offset); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` }
export const year = today.getFullYear()
const sunday = (7 - today.getDay()) % 7 || 7
export const levels = ['Kids', 'Teens', 'Youth', 'Production']
export const divisions = [
  { name: 'Camera', role: 'Cameraman / Videographer', pic: 'Camera Team Lead', detail: 'Compose steady, intentional frames and capture every part of the service with care.', tasks: ['Set up tripods, lenses and batteries', 'Check framing and white balance', 'Follow the director’s shot calls'], color: '#315d81' },
  { name: 'Titling', role: 'Graphics & Presentation', pic: 'Presentation Team Lead', detail: 'Prepare lyrics, sermon slides and graphics so the congregation can follow along.', tasks: ['Proofread lyrics and slides', 'Load and test media', 'Cue the correct slide during service'], color: '#745084' },
  { name: 'Directing', role: 'Production Director', pic: 'Production Team Lead', detail: 'Coordinate the team and guide camera, sound and visual cues from rehearsal to wrap.', tasks: ['Review the run of show', 'Lead the pre-service briefing', 'Call transitions and review the recording'], color: '#37694d' },
  { name: 'Audio', role: 'Sound & Livestream', pic: 'Audio Team Lead', detail: 'Deliver clear sound in the room and on the livestream.', tasks: ['Check signal routing', 'Run the soundcheck', 'Monitor the stream output'], color: '#946029' },
]
export const orgDivisions = [
  {
    id: 'production',
    name: 'Production',
    description: 'Official division description will be updated by the department administrator.',
  },
  {
    id: 'live-production',
    name: 'Live Production',
    description: 'Divisi Multimedia yang berperan dalam kegiatan live production.',
  },
  {
    id: 'administration',
    name: 'Administration',
    description: 'Official division description will be updated by the department administrator.',
  },
]
export const internal = [
  ['overview','Overview','home'], ['about','About Department','users'], ['service-guide','Service Guide','book'], ['schedule','Schedule & Projects','calendar'], ['attendance','Attendance','scan'], ['sop','SOP','file'], ['learning','Learning Center','play'], ['leaderboard','Leaderboard','chart'],
]
export const admin = [
  ['overview','Dashboard Overview','home','Manage'],
  ['users','User Management','users','Master Data'],
  ['roles','Role & Membership','users','Master Data'],
  ['crew','Crew Directory','users','Master Data'],
  ['positions','Position Management','layers','Master Data'],
  ['divisions','Division Management','layers','Master Data'],
  ['levels','Level Management','layers','Master Data'],
  ['services','Service Locations','location','Master Data'],
  ['song-library','Song Library','music','Master Data'],
  ['structure','Department Structure','layers','Master Data'],
  ['events','Schedule & Events','calendar','Operations'],
  ['projects','Project Management','layers','Operations'],
  ['songs','Song Lists','music','Operations'],
  ['guidelines','Position Guidelines','book','Operations'],
  ['sessions','Attendance Management','scan','Operations'],
  ['procedures','SOP Management','file','Operations'],
  ['content','External Website Content','file','Content & Learning'],
  ['sermons','Sermon Management','play','Content & Learning'],
  ['materials','Learning Materials','book','Content & Learning'],
  ['quizzes','Quiz & Questions','file','Content & Learning'],
  ['ranks','Leaderboard Monitoring','chart','Content & Learning'],
  ['media','Media Management','image','Content & Learning'],
]
export const schemas = {
  users: ['User', ['Name','Email:email','Status:Active|Pending|Deactivated','Role:Member|Super Admin|Unassigned','Service levels:levels','Divisions:divisions','Created:date']],
  roles: ['Role assignment', ['Name','Role:Member|Super Admin|Unassigned','Service levels:levels','Divisions:divisions','Status:Active|Pending|Deactivated']],
  crew: ['Crew member', ['Name','User ID','Default Position:ref:positions','Division:ref:divisions','Status:Active|Inactive']],
  positions: ['Position', ['Name','Org Division:Production|Live Production|Administration','Division:ref:divisions','Job Description:textarea','Status:Active|Inactive']],
  services: ['Service location', ['Name','Day:Saturday|Sunday','Song Category:Cornerstone|Teens|Kids','Status:Active|Inactive']],
  'song-library': ['Song', ['Title','Category:Cornerstone|Teens|Kids','Status:Active|Inactive']],
  divisions: ['Division', ['Name','Role','PIC:ref:person','Color','Overview:textarea','Status:Active|Inactive']],
  levels: ['Level', ['Name','Order','Status:Active|Inactive']],
  structure: ['Position', ['Name:ref:person','Role','Description:textarea','Status:Active|Archived']],
  content: ['Content entry', ['Title','Section:Home|About Us|External SOP','Description:textarea','Status:Published|Draft']],
  sermons: ['Sermon', ['Title','Date:date','Time:time','Service:ref:services','Location','YouTube URL:url','Status:Upcoming|Completed','Thumbnail:0|1|2']],
  events: ['Service Schedule', ['Title','Service:ref:services','Week:1|2|3|4|5','Session','Time:time','Crew:crew','Status:Published|Draft']],
  projects: ['Project', ['Title','Division:Production|Live Production|Administration','PIC:ref:person','Start Date:date','Due Date:date','Description:textarea','Status:Planned|In Progress|Completed']],
  songs: ['Song list', ['Title:Cornerstone|Teens|Kids','Week:1|2|3|4|5','Songs:songlist','Status:Published|Draft']],
  guidelines: ['Position guideline', ['Position:ref:positions','Guidelines:textarea','Notes:textarea','Status:Published|Draft']],
  guides: ['Service guide', ['Title:ref:levels','Preparation:textarea','Practice','Arrival','Responsibilities:textarea','Dress code','Technical requirements:textarea','Status:Published|Draft']],
  sessions: ['Attendance session', ['Title','Service:ref:levels','Date:date','Start:time','End:time','On-time threshold:time','Status:Open|Closed']],
  procedures: ['Procedure', ['Title','Category:Operating rules|Equipment|Procedures|Technical','Audience:internal|external','Do:textarea',"Don't:textarea",'Instructions:textarea','Status:Published|Draft']],
  materials: ['Learning module', ['Title','Division:ref:divisions','Difficulty:Beginner|Intermediate|Advanced','Description:textarea','Instructions:textarea','Status:Published|Draft']],
  quizzes: ['Quiz', ['Title','Module:ref:materials','Division:ref:divisions','Test:Pre-test|Post-test','Questions:textarea','Status:Published|Draft']],
  media: ['Media item', ['Title','Description:textarea','Image:image','Status:Published|Draft']],
}

export const seed = {
  users: [
    { id:'alex', Name:'Alex Morgan', Email:'alex@example.test', Role:'Member', Status:'Active','Service levels':['Kids','Youth'], Divisions:['Camera','Directing'], Created:iso(-120) },
    { id:'jordan', Name:'Jordan Lee', Email:'jordan@example.test', Role:'Member', Status:'Active','Service levels':['Teens'], Divisions:['Camera'], Created:iso(-92) },
    { id:'casey', Name:'Casey Rivera', Email:'casey@example.test', Role:'Member', Status:'Active','Service levels':['Kids','Teens'], Divisions:['Titling','Audio'], Created:iso(-58) },
    { id:'taylor', Name:'Taylor Reed', Email:'taylor@example.test', Role:'Member', Status:'Active','Service levels':['Youth'], Divisions:['Camera'], Created:iso(-20) },
    { id:'sam', Name:'Sam Ellis', Email:'sam@example.test', Role:'Unassigned', Status:'Pending','Service levels':[], Divisions:[], Created:iso(-3) },
    { id:'riley', Name:'Riley Quinn', Email:'riley@example.test', Role:'Super Admin', Status:'Active','Service levels':[], Divisions:['Directing'], Created:iso(-160) },
  ],
  divisions: divisions.map(d => ({ Name: d.name, Role: d.role, PIC: d.pic, Color: d.color, Overview: d.detail, Status: 'Active' })),
  levels: levels.map((Name, i) => ({ Name, Order: String(i + 1), Status: 'Active' })),
  structure: [
    { Name:'Riley Quinn', Role:'Department Coordinator', Description:'Sets direction and supports the division leads.', Status:'Active' },
    { Name:'Jordan Lee', Role:'Camera Lead', Description:'Coordinates camera operators.', Status:'Active' },
    { Name:'Casey Rivera', Role:'Titling Lead', Description:'Coordinates presentation operators.', Status:'Active' },
    { Name:'Taylor Reed', Role:'Directing Lead', Description:'Coordinates the production run of show.', Status:'Active' },
    { Name:'Jamie Cole', Role:'Audio Lead', Description:'Coordinates sound and streaming.', Status:'Active' },
  ],
  content: [
    {Title:'Behind the service.',Section:'Home',Description:'We’re the church multimedia team behind the camera, the screens, and the livestream. Here to serve, one Sunday at a time.',Status:'Published'},
    {Title:'The team behind the scenes.',Section:'About Us',Description:'We’re a team of volunteers serving our church through sound, imagery and storytelling. Each division brings a different skill to the same purpose.',Status:'Published'},
    {Title:'Media requests',Section:'External SOP',Description:'Need something displayed during a service or created for your ministry? Find the right request below.',Status:'Published'},
  ],
  sermons: [
    {Title:'Cornerstone Sunday Service',Date:iso(sunday),Time:'09:00',Service:'Cornerstone',Location:'Main Auditorium',Status:'Upcoming',Thumbnail:'0'},
    {Title:'Teens Worship Service',Date:iso(Math.min(sunday,6)),Time:'11:00',Service:'Teens',Location:'Youth Hall',Status:'Upcoming',Thumbnail:'1'},
    {Title:'Kids Sunday Service',Date:iso(sunday),Time:'09:00',Service:'Kids',Location:'Kids Auditorium',Status:'Upcoming',Thumbnail:'2'},
    {Title:'Cornerstone Sunday Replay',Date:iso(sunday-8),Time:'09:00',Service:'Cornerstone',Location:'Main Auditorium',Status:'Completed',Thumbnail:'0'},
    {Title:'Youth Worship Night',Date:iso(-4),Time:'18:00',Service:'Teens',Location:'Youth Hall',Status:'Completed',Thumbnail:'1'},
    {Title:'Weekly Production Practice',Date:iso(-2),Time:'19:00',Service:'Production',Location:'Production Booth',Status:'Completed',Thumbnail:'2'},
  ].map(x=>({...x,'YouTube URL':'',isPublished:true})),
  events: [
    {Title:'Sunday Service Rehearsal',Date:iso(Math.max(0,sunday-1)),Time:'16:00',Location:'Main Auditorium',Description:'Full band and production check. Bring the updated run of show.',Status:'Scheduled'},
    {Title:'Camera Workshop',Date:iso(10),Time:'14:00',Location:'Production Booth',Description:'Hands-on practice with framing, focus, and camera moves.',Status:'Scheduled'},
  ],
  projects: [
    {Title:'Worship Night Recap',Division:'Production',PIC:'Alex Morgan',picUserId:'alex',assignedUserIds:['alex'], 'Start Date':iso(-5), 'Due Date':iso(13), Description:'Edit a two-minute highlight reel for the next gathering.',Timeline:`Due ${stamp(dateAt(13))}`,Team:'Camera + Directing',Status:'In Progress'},
    {Title:'Kids Motion Library',Division:'Production',PIC:'Jevon',picUserId:'',assignedUserIds:[], 'Start Date':iso(0), 'Due Date':iso(21), Description:'Build a reusable set of lyric backgrounds for Kids services.',Timeline:`Due ${stamp(dateAt(21))}`,Team:'Titling',Status:'Planned'},
    {Title:'Christmas Eve Bumper Video',Division:'Production',PIC:'Jordan Lee',picUserId:'jordan',assignedUserIds:['jordan'], 'Start Date':iso(-10), 'Due Date':iso(4), Description:'Produce countdown and opening visual bumper for Christmas Eve.',Timeline:`Due ${stamp(dateAt(4))}`,Team:'Directing + Camera',Status:'In Progress'},
  ],
  songs: [
    {Title:'Cornerstone',Songs:'Build My Life\nGoodness of God\nCornerstone',Status:'Published'},
    {Title:'Teens',Songs:'Graves Into Gardens\nFirm Foundation\nThe Blessing',Status:'Published'},
    {Title:'Kids',Songs:'Every Move I Make\nThis Little Light of Mine\nMy Lighthouse',Status:'Published'},
  ],
  guides: levels.map((Title,i)=>({Title,Preparation:['Lyrics\nMotion background\nPowerPoint\nAudio\nVideo for sermon presentation','Lyrics and worship set\nAnnouncement slides\nPlayback audio','Service rundown\nMotion backgrounds\nLivestream slides','Battery and media cards\nCamera framing and white balance\nSignal and audio checks'][i],Practice:'Saturday · 16:00',Arrival:'45 minutes before service',Responsibilities:'Check in with the lead, test all inputs, follow live cues, and return equipment after service.', 'Dress code':'Plain dark clothing and closed-toe shoes.', 'Technical requirements':'Test media on the service machine and keep a local backup. Confirm output routing before doors open.',Status:'Published'})),
  sessions: [{Title:'Sunday Production Check-in',Service:'Youth',Date:iso(),Start:'08:00',End:'10:00','On-time threshold':'08:30',Status:'Open'}],
  procedures: [
    {Title:'Before you power on',Category:'Operating rules',Audience:'internal',audience:'internal',isPublished:true,Do:'Check cables and check in with the lead.',"Don't":'Disconnect active equipment while a service is live.',Instructions:'Inspect power and signal paths. Power on sources before outputs; reverse the order when shutting down.',Status:'Published'},
    {Title:'Camera setup and teardown',Category:'Equipment',Audience:'internal',audience:'internal',isPublished:true,Do:'Secure the plate and balance the tripod.',"Don't":'Leave a camera unattended with unlocked tripod controls.',Instructions:'Mount the camera, connect power and signal, set white balance, and return equipment to its labeled case after use.',Status:'Published'},
    {Title:'Livestream check',Category:'Procedures',Audience:'internal',audience:'internal',isPublished:true,Do:'Verify audio and video on a separate device.',"Don't":'Go live before the director gives clearance.',Instructions:'Verify the preview, check audio on headphones, and monitor stream health throughout the service.',Status:'Published'},
  ],
  materials: divisions.map((d,i)=>({Title:['Camera Essentials','Titling & Lyric Cues','Calling a Live Service','Soundcheck Basics'][i],Division:d.name,Difficulty:i===2?'Intermediate':'Beginner',Description:d.detail,Instructions:d.tasks.join('\n'),Status:'Published'})),
}
seed.quizzes = seed.materials.flatMap(m => ['Pre-test','Post-test'].map(Test=>({Title:`${m.Title} · ${Test}`,Module:m.Title,Division:m.Division,Test,Status:'Published',Questions:`What should you do before the service starts? | Skip the rehearsal | ${divisions.find(d=>d.name===m.Division).tasks[0]} | Wait until the service begins | 2\nWho should you contact for a change to the run of show? | The production lead | The audience | No one | 1`})))
seed.media = [
  {
    Title: 'Worship on stage',
    Description: 'Live camera framing and lighting coordination during the weekend worship service.',
    Image: `${import.meta.env?.BASE_URL ?? '/'}nextgen/service-0.webp`,
    Status: 'Published',
    Size: 'Sample asset',
  },
  {
    Title: 'Youth worship gathering',
    Description: 'Full-room production coverage capturing worship, congregation moments, and stage visuals.',
    Image: `${import.meta.env?.BASE_URL ?? '/'}nextgen/service-1.webp`,
    Status: 'Published',
    Size: 'Sample asset',
  },
  {
    Title: 'Production booth',
    Description: 'Behind-the-scenes coordination across directing, titling, lighting, and audio consoles.',
    Image: `${import.meta.env?.BASE_URL ?? '/'}nextgen/service-2.webp`,
    Status: 'Published',
    Size: 'Sample asset',
  },
]
export const resultsSeed = [
  {user:'jordan',division:'Camera',score:90,year}, {user:'jordan',division:'Titling',score:55,year}, {user:'jordan',division:'Directing',score:40,year},
  {user:'casey',division:'Titling',score:100,year}, {user:'casey',division:'Audio',score:60,year},
  {user:'alex',division:'Camera',score:80,year}, {user:'alex',division:'Directing',score:45,year},
  {user:'casey',division:'Audio',score:95,year:year-1}, {user:'alex',division:'Camera',score:70,year:year-1},
]

const pad2 = n => String(n).padStart(2, '0')
const formatDmy = d => `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`
const formatIsoDate = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`

export function getMonthWeeks(refDate = today) {
  const y = refDate.getFullYear()
  const m = refDate.getMonth()
  const lastDay = new Date(y, m + 1, 0).getDate()
  const weeks = []
  for (let day = 1; day <= lastDay; day++) {
    const sun = new Date(y, m, day)
    if (sun.getDay() === 0) {
      const sat = new Date(y, m, day - 1)
      weeks.push({
        week: weeks.length + 1,
        label: `Week ${weeks.length + 1}`,
        saturday: formatDmy(sat),
        sunday: formatDmy(sun),
        saturdayIso: formatIsoDate(sat),
        sundayIso: formatIsoDate(sun),
      })
    }
  }
  return weeks
}

export const weeklySongLists = {
  1: {
    Cornerstone: ['Build My Life', 'Goodness of God', 'Cornerstone'],
    Teens: ['Graves Into Gardens', 'Firm Foundation', 'The Blessing'],
    Kids: ['Every Move I Make', 'This Little Light of Mine', 'My Lighthouse'],
  },
  2: {
    Cornerstone: ['Great Are You Lord', 'Way Maker', 'King of Kings'],
    Teens: ['Lion and the Lamb', 'Rattle!', 'Praise'],
    Kids: ['Deep Cries Out', 'Supernatural God', 'Alive'],
  },
  3: {
    Cornerstone: ['What a Beautiful Name', 'O Praise the Name', 'Living Hope'],
    Teens: ['This Is Living', 'Wake', 'Echo'],
    Kids: ['Jesus Loves Me', 'Joy in the House', 'Best Friend'],
  },
  4: {
    Cornerstone: ['Gratitude', 'I Speak Jesus', 'Same God'],
    Teens: ['Good Grace', 'See a Victory', 'Yes I Will'],
    Kids: ['My God Is So Big', 'Trading My Sorrows', 'Happy Day'],
  },
}

export const weeklySchedules = {
  1: [
    {
      service: 'Cornerstone',
      dayKey: 'saturday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '18.00 WIB',
          crew: [
            { nama: 'Lipping', posisi: 'Director' },
            { nama: 'Kevin, Jojo', posisi: 'Titling Animasi' },
            { nama: 'Marjoram, Jojo', posisi: 'Titling YouTube' },
            { nama: 'Kristian', posisi: 'Camera 1' },
            { nama: 'Cody', posisi: 'Camera 2' },
            { nama: 'Kenard', posisi: 'Camera 3' },
            { nama: 'Hekhel', posisi: 'Lighting' },
            { nama: 'Vita', posisi: 'Photographer 1' },
          ],
        },
      ],
    },
    {
      service: 'Teens',
      dayKey: 'sunday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '09.30 WIB',
          crew: [
            { nama: 'Primus', posisi: 'Direct' },
            { nama: 'Bayu', posisi: 'Titling' },
            { nama: 'Marvel', posisi: 'Camera 6' },
            { nama: 'Amos (Alford)', posisi: 'Fotografer' },
          ],
        },
        {
          label: 'Sesi 2',
          time: '13.30 WIB',
          crew: [
            { nama: 'Kristian', posisi: 'Direct' },
            { nama: 'Jevon', posisi: 'Titling' },
            { nama: 'James', posisi: 'Camera 6' },
            { nama: 'CJ', posisi: 'Fotografer' },
          ],
        },
        {
          label: 'Sesi 3',
          time: '17.00 WIB',
          crew: [
            { nama: 'Bella', posisi: 'Direct' },
            { nama: 'Nolan (Darien)', posisi: 'Titling' },
            { nama: 'Louise O', posisi: 'Fotografer' },
          ],
        },
      ],
    },
    {
      service: 'Kids - Nginden',
      dayKey: 'sunday',
      sessions: [
        { label: 'Sesi 1', time: '09.30 WIB', crew: [{ nama: 'Jevon', posisi: 'Titling' }] },
        { label: 'Sesi 2', time: '13.30 WIB', crew: [{ nama: 'Nolan', posisi: 'Titling' }] },
        { label: 'Sesi 3', time: '17.00 WIB', crew: [{ nama: 'Primus', posisi: 'Titling' }] },
      ],
    },
    {
      service: 'Kids - Manyar',
      dayKey: 'sunday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '09.30 WIB',
          crew: [
            { nama: 'Sharon', posisi: 'Titling' },
            { nama: 'Mega', posisi: 'Titling Mentor' },
          ],
        },
      ],
    },
    {
      service: 'Kids - Citraland',
      dayKey: 'sunday',
      sessions: [
        { label: 'Sesi 1', time: '09.30 WIB', crew: [{ nama: 'Steve', posisi: 'Titling' }] },
      ],
    },
  ],
  2: [
    {
      service: 'Cornerstone',
      dayKey: 'saturday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '18.00 WIB',
          crew: [
            { nama: 'Primus', posisi: 'Director' },
            { nama: 'Kevin', posisi: 'Titling Animasi' },
            { nama: 'Jevon', posisi: 'Titling YouTube' },
            { nama: 'Kristian', posisi: 'Camera 1' },
            { nama: 'Cody', posisi: 'Camera 2' },
            { nama: 'Adel', posisi: 'Lighting' },
            { nama: 'Lipping', posisi: 'Photographer 1' },
          ],
        },
      ],
    },
    {
      service: 'Teens',
      dayKey: 'sunday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '09.30 WIB',
          crew: [
            { nama: 'Primus', posisi: 'Direct' },
            { nama: 'Marjoram (Louis)', posisi: 'Titling' },
            { nama: 'Marvel', posisi: 'Camera 6' },
            { nama: 'Kristian', posisi: 'Camera 7' },
            { nama: 'CJ', posisi: 'Fotografer' },
          ],
        },
        {
          label: 'Sesi 2',
          time: '13.30 WIB',
          crew: [
            { nama: 'Kristian', posisi: 'Direct' },
            { nama: 'Juan', posisi: 'Titling' },
            { nama: 'Revan', posisi: 'Camera 6' },
            { nama: 'Amos (Philip)', posisi: 'Fotografer' },
          ],
        },
        {
          label: 'Sesi 3',
          time: '17.00 WIB',
          crew: [
            { nama: 'Lipping', posisi: 'Direct' },
            { nama: 'Samuel L', posisi: 'Titling' },
            { nama: 'Louise O', posisi: 'Fotografer' },
          ],
        },
      ],
    },
    {
      service: 'Kids - Nginden',
      dayKey: 'sunday',
      sessions: [
        { label: 'Sesi 1', time: '09.30 WIB', crew: [{ nama: 'Nolan', posisi: 'Titling' }] },
        { label: 'Sesi 2', time: '13.30 WIB', crew: [{ nama: 'Yoga', posisi: 'Titling' }] },
        { label: 'Sesi 3', time: '17.00 WIB', crew: [{ nama: 'Jevon', posisi: 'Titling' }] },
      ],
    },
    {
      service: 'Kids - Manyar',
      dayKey: 'sunday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '09.30 WIB',
          crew: [
            { nama: 'Angel', posisi: 'Titling' },
            { nama: 'Mega', posisi: 'Titling Mentor' },
          ],
        },
      ],
    },
    {
      service: 'Kids - Citraland',
      dayKey: 'sunday',
      sessions: [
        { label: 'Sesi 1', time: '09.30 WIB', crew: [{ nama: 'Steven', posisi: 'Titling' }] },
      ],
    },
  ],
  3: [
    {
      service: 'Cornerstone',
      dayKey: 'saturday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '18.00 WIB',
          crew: [
            { nama: 'Lipping', posisi: 'Director' },
            { nama: 'Kristian', posisi: 'Switcher' },
            { nama: 'Marjoram', posisi: 'Titling Animasi' },
            { nama: 'Primus', posisi: 'Titling YouTube' },
            { nama: 'Daniel K.Y', posisi: 'Camera 1' },
            { nama: 'Cody', posisi: 'Camera 2' },
            { nama: 'Hekhel', posisi: 'Lighting' },
            { nama: 'Amos', posisi: 'Photographer 1' },
          ],
        },
      ],
    },
    {
      service: 'Teens',
      dayKey: 'sunday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '09.30 WIB',
          crew: [
            { nama: 'Primus', posisi: 'Direct' },
            { nama: 'Bayu', posisi: 'Titling' },
            { nama: 'Revan', posisi: 'Camera 6' },
            { nama: 'Amos (Kenzo)', posisi: 'Fotografer' },
          ],
        },
        {
          label: 'Sesi 2',
          time: '13.30 WIB',
          crew: [
            { nama: 'Kristian', posisi: 'Direct' },
            { nama: 'Nolan (Jason)', posisi: 'Titling' },
            { nama: 'James', posisi: 'Camera 6' },
            { nama: 'Amos (Yeny)', posisi: 'Fotografer' },
          ],
        },
        {
          label: 'Sesi 3',
          time: '17.00 WIB',
          crew: [
            { nama: 'Lipping', posisi: 'Direct' },
            { nama: 'Juan', posisi: 'Titling' },
            { nama: 'Marvel', posisi: 'Camera 6' },
            { nama: 'Kristian', posisi: 'Camera 7' },
            { nama: 'Louise O', posisi: 'Fotografer' },
          ],
        },
      ],
    },
    {
      service: 'Kids - Nginden',
      dayKey: 'sunday',
      sessions: [
        { label: 'Sesi 1', time: '09.30 WIB', crew: [{ nama: 'Yoga', posisi: 'Titling' }] },
        { label: 'Sesi 2', time: '13.30 WIB', crew: [{ nama: 'Primus', posisi: 'Titling' }] },
        { label: 'Sesi 3', time: '17.00 WIB', crew: [{ nama: 'Primus', posisi: 'Titling' }] },
      ],
    },
    {
      service: 'Kids - Manyar',
      dayKey: 'sunday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '09.30 WIB',
          crew: [
            { nama: 'Sharon', posisi: 'Titling' },
            { nama: 'Mega', posisi: 'Titling Mentor' },
          ],
        },
      ],
    },
    {
      service: 'Kids - Citraland',
      dayKey: 'sunday',
      sessions: [
        { label: 'Sesi 1', time: '09.30 WIB', crew: [{ nama: 'Steve', posisi: 'Titling' }] },
      ],
    },
  ],
  4: [
    {
      service: 'Cornerstone',
      dayKey: 'saturday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '18.00 WIB',
          crew: [
            { nama: 'Primus', posisi: 'Director' },
            { nama: 'Kevin', posisi: 'Titling Animasi' },
            { nama: 'Kristian', posisi: 'Camera 1' },
          ],
        },
      ],
    },
    {
      service: 'Teens',
      dayKey: 'sunday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '09.30 WIB',
          crew: [
            { nama: 'Lipping', posisi: 'Direct' },
            { nama: 'Bayu', posisi: 'Titling' },
            { nama: 'Marvel', posisi: 'Camera 6' },
          ],
        },
      ],
    },
    {
      service: 'Kids - Nginden',
      dayKey: 'sunday',
      sessions: [
        { label: 'Sesi 1', time: '09.30 WIB', crew: [{ nama: 'Jevon', posisi: 'Titling' }] },
      ],
    },
    {
      service: 'Kids - Manyar',
      dayKey: 'sunday',
      sessions: [
        {
          label: 'Sesi 1',
          time: '09.30 WIB',
          crew: [
            { nama: 'Sharon', posisi: 'Titling' },
            { nama: 'Mega', posisi: 'Titling Mentor' },
          ],
        },
      ],
    },
    {
      service: 'Kids - Citraland',
      dayKey: 'sunday',
      sessions: [
        { label: 'Sesi 1', time: '09.30 WIB', crew: [{ nama: 'Steve', posisi: 'Titling' }] },
      ],
    },
  ],
}

seed.services = [
  { Name: 'Cornerstone', Day: 'Saturday', 'Song Category': 'Cornerstone', Status: 'Active' },
  { Name: 'Teens', Day: 'Sunday', 'Song Category': 'Teens', Status: 'Active' },
  { Name: 'Kids - Nginden', Day: 'Sunday', 'Song Category': 'Kids', Status: 'Active' },
  { Name: 'Kids - Manyar', Day: 'Sunday', 'Song Category': 'Kids', Status: 'Active' },
  { Name: 'Kids - Citraland', Day: 'Sunday', 'Song Category': 'Kids', Status: 'Active' },
]

const inferDivisionFromPosition = pos => {
  const p = String(pos || '').toLowerCase()
  if (p.includes('titling') || p.includes('lyric') || p.includes('slide')) return 'Titling'
  if (p.includes('director') || p.includes('switcher') || p.includes('lighting')) return 'Directing'
  if (p.includes('audio') || p.includes('sound')) return 'Audio'
  return 'Camera'
}

const toSlug = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const inferOrgDivisionFromPosition = pos => {
  const p = String(pos || '').toLowerCase()
  if (p.includes('photo') || p.includes('video') || p.includes('editor') || p.includes('design')) return 'Production'
  if (p.includes('admin') || p.includes('coord') || p.includes('schedule')) return 'Administration'
  return 'Live Production'
}

const positionMap = new Map()
;[
  { id: 'camera-director', Name: 'Camera Director', 'Org Division': 'Live Production', Division: 'Directing', 'Job Description': '', Status: 'Active' },
  { id: 'cameramen', Name: 'Cameramen', 'Org Division': 'Live Production', Division: 'Camera', 'Job Description': '', Status: 'Active' },
  { id: 'titling', Name: 'Titling', 'Org Division': 'Live Production', Division: 'Titling', 'Job Description': '', Status: 'Active' },
  { id: 'lighting', Name: 'Lighting', 'Org Division': 'Live Production', Division: 'Directing', 'Job Description': '', Status: 'Active' },
  { id: 'photographer', Name: 'Photographer', 'Org Division': 'Production', Division: 'Camera', 'Job Description': '', Status: 'Active' },
  { id: 'video', Name: 'Video', 'Org Division': 'Production', Division: 'Camera', 'Job Description': '', Status: 'Active' },
  { id: 'department-administration', Name: 'Department Administration', 'Org Division': 'Administration', Division: 'Directing', 'Job Description': '', Status: 'Active' },
].forEach(p => positionMap.set(p.Name, p))

const crewMap = new Map()
;[
  { Name: 'Alex Morgan', 'User ID': 'alex', userId: 'alex', 'Default Position': 'Camera Director', Division: 'Directing', Status: 'Active' },
  { Name: 'Jordan Lee', 'User ID': 'jordan', userId: 'jordan', 'Default Position': 'Cameramen', Division: 'Camera', Status: 'Active' },
  { Name: 'Casey Rivera', 'User ID': 'casey', userId: 'casey', 'Default Position': 'Titling', Division: 'Titling', Status: 'Active' },
].forEach(c => crewMap.set(c.Name, c))

Object.values(weeklySchedules).forEach(groups => {
  groups.forEach(g => {
    g.sessions.forEach(s => {
      s.crew.forEach(({ nama, posisi }) => {
        const cleanPos = String(posisi || '').trim()
        if (cleanPos && !positionMap.has(cleanPos)) {
          positionMap.set(cleanPos, {
            id: toSlug(cleanPos),
            Name: cleanPos,
            'Org Division': inferOrgDivisionFromPosition(cleanPos),
            Division: inferDivisionFromPosition(cleanPos),
            'Job Description': '',
            Status: 'Active',
          })
        }
        String(nama || '').split(',').map(x => x.trim()).filter(Boolean).forEach(person => {
          if (!crewMap.has(person)) {
            crewMap.set(person, { Name: person, 'User ID': '', userId: '', 'Default Position': cleanPos, Division: inferDivisionFromPosition(cleanPos), Status: 'Active' })
          }
        })
      })
    })
  })
})
seed.positions = [...positionMap.values()]
seed.crew = [...crewMap.values()]

seed.guidelines = [
  {
    id: 'guide-titling',
    Position: 'Titling',
    Guidelines: 'Prepare lyrics for all songs.\nPrepare the presentation for the preacher.\nPrepare motion backgrounds for worship sessions.\nPrepare audio requirements before the service.\nPrepare sermon presentation videos when required.',
    Notes: 'Verify all lyric slides and scripture references before rehearsal starts.',
    Status: 'Published',
  },
  {
    id: 'guide-cameramen',
    Position: 'Cameramen',
    Guidelines: 'Inspect tripod stability, battery levels, and media cards before service.\nCheck camera framing, exposure, and white balance during soundcheck.\nFollow shot transitions and framing calls from the Camera Director throughout the service.\nPower down and return all camera gear to its labeled case after service.',
    Notes: 'Arrive at least 45 minutes before doors open.',
    Status: 'Published',
  },
  {
    id: 'guide-camera-director',
    Position: 'Camera Director',
    Guidelines: 'Review the service rundown and song order before pre-service briefing.\nConfirm intercom communication and tally signals with every camera operator.\nCall clean camera cuts and visual transitions in sync with worship and sermon flow.\nCoordinate with Titling and Lighting before moving between service segments.',
    Notes: 'Lead a brief 5-minute alignment with the live crew before service starts.',
    Status: 'Published',
  },
  {
    id: 'guide-lighting',
    Position: 'Lighting',
    Guidelines: 'Verify all stage lighting presets and console scenes during rehearsal.\nCheck house-to-stage light transitions for worship, sermon, and altar moments.\nCoordinate brightness levels with Camera Director to avoid overexposure on livestream.',
    Notes: 'Save backup lighting cues before doors open.',
    Status: 'Published',
  },
  {
    id: 'guide-photographer',
    Position: 'Photographer',
    Guidelines: 'Check camera batteries, memory cards, and lens cleanliness prior to service.\nCapture worship, preaching, and congregation moments without obstructing stage sightlines.\nBack up and organize selected photos into the department archive after service.',
    Notes: 'Use silent shutter mode during prayer and sermon segments.',
    Status: 'Published',
  },
  {
    id: 'guide-video',
    Position: 'Video',
    Guidelines: 'Confirm recording settings, frame rate, and storage capacity before rehearsal.\nCapture clean B-roll and highlight shots aligned with the production brief.\nOffload raw footage and verify file integrity before leaving the venue.',
    Notes: 'Label folders by service date and event name.',
    Status: 'Published',
  },
]

seed.events = Object.entries(weeklySchedules).flatMap(([week, groups]) =>
  groups.flatMap(g =>
    g.sessions.map((s, sIdx) => {
      const extraCrew = []
      if (g.service === 'Cornerstone' && sIdx === 0) extraCrew.push({ nama: 'Alex Morgan', posisi: 'Camera Director', userId: 'alex' })
      if (g.service === 'Teens' && sIdx === 0) extraCrew.push({ nama: 'Jordan Lee', posisi: 'Cameramen', userId: 'jordan' })
      if (g.service === 'Kids - Nginden' && sIdx === 0) extraCrew.push({ nama: 'Casey Rivera', posisi: 'Titling', userId: 'casey' })
      const allCrew = [...s.crew, ...extraCrew]
      return {
        Title: `${g.service} · Week ${week} (${s.label})`,
        Service: g.service,
        Week: String(week),
        Session: s.label,
        Time: s.time,
        Crew: allCrew.map(c => `${c.nama} | ${c.posisi}`).join('\n'),
        assignments: allCrew.map(c => ({ nama: c.nama, posisi: c.posisi, userId: c.userId || '' })),
        assignedUserIds: extraCrew.map(c => c.userId),
        Status: 'Published',
      }
    }),
  ),
)

const songLibraryMap = new Map()
Object.values(weeklySongLists).forEach(cats => {
  Object.entries(cats).forEach(([Category, songArr]) => {
    songArr.forEach(title => {
      const cleanTitle = String(title || '').trim()
      if (cleanTitle && !songLibraryMap.has(cleanTitle)) {
        songLibraryMap.set(cleanTitle, { Title: cleanTitle, Category, Status: 'Active' })
      }
    })
  })
})
seed['song-library'] = [...songLibraryMap.values()]

seed.songs = Object.entries(weeklySongLists).flatMap(([week, cats]) =>
  Object.entries(cats).map(([Title, songArr]) => ({
    Title,
    Week: String(week),
    Songs: songArr.join('\n'),
    Status: 'Published',
  })),
)

export const paths = {
  arrow:'M5 12h14m-6-6 6 6-6 6', diagonal:'M6 18 18 6M8 6h10v10', down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6', user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', 
  calendar:'M4 6h16v15H4zM4 10h16M8 3v5m8-5v5', clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-10-6v6l4 2', play:'M8 5v14l12-7z', menu:'M4 6h16M4 12h16M4 18h16', close:'m6 6 12 12M18 6 6 18', home:'m3 10 9-7 9 7v10h-6v-6H9v6H3z', 
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m11-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm9 14v-2a4 4 0 0 0-4-4m-2-12a4 4 0 0 1 0 8', 
  book:'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zM12 6v15', scan:'M8 3H3v5m13-5h5v5m0 8v5h-5m-8 0H3v-5m0-4h18', file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h8', chart:'M4 20h16M6 17v-6m6 6V4m6 13V8', layers:'m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5', music:'M9 18V6l11-2v12M9 18c0 1-1 2-3 2s-3-1-3-2 1-2 3-2 3 1 3 2Zm11-2c0 1-1 2-3 2s-3-1-3-2 1-2 3-2 3 1 3 2Z', image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5m-5-9h.01', plus:'M12 5v14M5 12h14', check:'m4 12 5 5L20 6', bell:'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9m-8 12a2 2 0 0 0 4 0', location:'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z', search:'M16 16l5 5m-3-11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z', camera:'M3 7h5l2-3h4l2 3h5v13H3zm13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  eyeOff:'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.3M6.2 6.2A17.8 17.8 0 0 0 2 12s3.5 7 10 7c1.6 0 3-.4 4.2-1',
}
