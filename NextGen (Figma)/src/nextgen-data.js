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
export const internal = [
  ['home','Overview','home'], ['department','About Department','users'], ['guide','Service Guide','book'], ['schedule','Schedule & Projects','calendar'], ['attendance','Attendance','scan'], ['sop','SOP','file'], ['learning','Learning Center','play'], ['leaderboard','Leaderboard','chart'],
]
export const admin = [
  ['overview','Dashboard Overview','home'], ['users','User Management','users'], ['roles','Role & Membership','users'], ['structure','Department Structure','layers'], ['content','External Website Content','file'], ['sermons','Sermon Management','play'], ['events','Schedule & Events','calendar'], ['projects','Project Management','layers'], ['songs','Song Lists','music'], ['guides','Service Guides','book'], ['sessions','Attendance Management','scan'], ['procedures','SOP Management','file'], ['materials','Learning Materials','book'], ['quizzes','Quiz & Questions','file'], ['ranks','Leaderboard Monitoring','chart'], ['media','Media Management','image'],
]
export const schemas = {
  users: ['User', ['Name','Email:email','Status:Active|Pending|Deactivated','Role:Member|Super Admin|Unassigned','Service levels:levels','Created:date']],
  roles: ['Role assignment', ['Name','Role:Member|Super Admin|Unassigned','Service levels:levels','Status:Active|Pending|Deactivated']],
  structure: ['Position', ['Name','Role','Description:textarea','Status:Active|Archived']],
  content: ['Content entry', ['Title','Section:Home|About Us|External SOP','Description:textarea','Status:Published|Draft']],
  sermons: ['Sermon', ['Title','Date:date','Time:time','Service:Cornerstone|Teens|Kids|Production','Location','YouTube URL:url','Status:Upcoming|Completed','Thumbnail:0|1|2']],
  events: ['Event', ['Title','Date:date','Time:time','Location','Description:textarea','Status:Scheduled|Completed']],
  projects: ['Project', ['Title','Description:textarea','Timeline','Team','Status:Planned|In Progress|Completed']],
  songs: ['Song list', ['Title:Cornerstone|Teens|Kids','Songs:textarea','Status:Published|Draft']],
  guides: ['Service guide', ['Title:Kids|Teens|Youth|Production','Preparation:textarea','Practice','Arrival','Responsibilities:textarea','Dress code','Technical requirements:textarea','Status:Published|Draft']],
  sessions: ['Attendance session', ['Title','Service:Kids|Teens|Youth|Production','Date:date','Start:time','End:time','On-time threshold:time','Status:Open|Closed']],
  procedures: ['Procedure', ['Title','Category:Operating rules|Equipment|Procedures|Technical','Do:textarea',"Don't:textarea",'Instructions:textarea','Status:Published|Draft']],
  materials: ['Learning module', ['Title','Division:Camera|Titling|Directing|Audio','Difficulty:Beginner|Intermediate|Advanced','Description:textarea','Instructions:textarea','Status:Published|Draft']],
  quizzes: ['Quiz', ['Title','Module','Division:Camera|Titling|Directing|Audio','Test:Pre-test|Post-test','Questions:textarea','Status:Published|Draft']],
  media: ['Media item', ['Title','Image:image','Status:Published|Draft']],
}

export const seed = {
  users: [
    { id:'alex', Name:'Alex Morgan', Email:'alex@example.test', Role:'Member', Status:'Active','Service levels':['Kids','Youth'], Created:iso(-120) },
    { id:'jordan', Name:'Jordan Lee', Email:'jordan@example.test', Role:'Member', Status:'Active','Service levels':['Teens'], Created:iso(-92) },
    { id:'casey', Name:'Casey Rivera', Email:'casey@example.test', Role:'Member', Status:'Active','Service levels':['Kids','Teens'], Created:iso(-58) },
    { id:'sam', Name:'Sam Ellis', Email:'sam@example.test', Role:'Unassigned', Status:'Pending','Service levels':[], Created:iso(-3) },
    { id:'riley', Name:'Riley Quinn', Email:'riley@example.test', Role:'Super Admin', Status:'Active','Service levels':[], Created:iso(-160) },
  ],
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
    {Title:'Media requests.',Section:'External SOP',Description:'Need something displayed during a service or created for your ministry? Find the right request below.',Status:'Published'},
  ],
  sermons: [
    {Title:'Cornerstone Sunday Service',Date:iso(sunday),Time:'09:00',Service:'Cornerstone',Location:'Main Auditorium',Status:'Upcoming',Thumbnail:'0'},
    {Title:'Teens Worship Service',Date:iso(Math.min(sunday,6)),Time:'11:00',Service:'Teens',Location:'Youth Hall',Status:'Upcoming',Thumbnail:'1'},
    {Title:'Kids Sunday Service',Date:iso(sunday),Time:'09:00',Service:'Kids',Location:'Kids Auditorium',Status:'Upcoming',Thumbnail:'2'},
    {Title:'Cornerstone Sunday Replay',Date:iso(sunday-8),Time:'09:00',Service:'Cornerstone',Location:'Main Auditorium',Status:'Completed',Thumbnail:'0'},
    {Title:'Youth Worship Night',Date:iso(-4),Time:'18:00',Service:'Teens',Location:'Youth Hall',Status:'Completed',Thumbnail:'1'},
    {Title:'Weekly Production Practice',Date:iso(-2),Time:'19:00',Service:'Production',Location:'Production Booth',Status:'Completed',Thumbnail:'2'},
  ].map(x=>({...x,'YouTube URL':''})),
  events: [
    {Title:'Sunday Service Rehearsal',Date:iso(Math.max(0,sunday-1)),Time:'16:00',Location:'Main Auditorium',Description:'Full band and production check. Bring the updated run of show.',Status:'Scheduled'},
    {Title:'Camera Workshop',Date:iso(10),Time:'14:00',Location:'Production Booth',Description:'Hands-on practice with framing, focus, and camera moves.',Status:'Scheduled'},
  ],
  projects: [
    {Title:'Worship Night Recap',Description:'Edit a two-minute highlight reel for the next gathering.',Timeline:`Due ${stamp(dateAt(13))}`,Team:'Camera + Directing',Status:'In Progress'},
    {Title:'Kids Motion Library',Description:'Build a reusable set of lyric backgrounds for Kids services.',Timeline:`Due ${stamp(dateAt(21))}`,Team:'Titling',Status:'Planned'},
  ],
  songs: [
    {Title:'Cornerstone',Songs:'Build My Life\nGoodness of God\nCornerstone',Status:'Published'},
    {Title:'Teens',Songs:'Graves Into Gardens\nFirm Foundation\nThe Blessing',Status:'Published'},
    {Title:'Kids',Songs:'Every Move I Make\nThis Little Light of Mine\nMy Lighthouse',Status:'Published'},
  ],
  guides: levels.map((Title,i)=>({Title,Preparation:['Lyrics\nMotion background\nPowerPoint\nAudio\nVideo for sermon presentation','Lyrics and worship set\nAnnouncement slides\nPlayback audio','Service rundown\nMotion backgrounds\nLivestream slides','Battery and media cards\nCamera framing and white balance\nSignal and audio checks'][i],Practice:'Saturday · 16:00',Arrival:'45 minutes before service',Responsibilities:'Check in with the lead, test all inputs, follow live cues, and return equipment after service.', 'Dress code':'Plain dark clothing and closed-toe shoes.', 'Technical requirements':'Test media on the service machine and keep a local backup. Confirm output routing before doors open.',Status:'Published'})),
  sessions: [{Title:'Sunday Production Check-in',Service:'Youth',Date:iso(),Start:'08:00',End:'10:00','On-time threshold':'08:30',Status:'Open'}],
  procedures: [
    {Title:'Before you power on',Category:'Operating rules',Do:'Check cables and check in with the lead.',"Don't":'Disconnect active equipment while a service is live.',Instructions:'Inspect power and signal paths. Power on sources before outputs; reverse the order when shutting down.',Status:'Published'},
    {Title:'Camera setup and teardown',Category:'Equipment',Do:'Secure the plate and balance the tripod.',"Don't":'Leave a camera unattended with unlocked tripod controls.',Instructions:'Mount the camera, connect power and signal, set white balance, and return equipment to its labeled case after use.',Status:'Published'},
    {Title:'Livestream check',Category:'Procedures',Do:'Verify audio and video on a separate device.',"Don't":'Go live before the director gives clearance.',Instructions:'Verify the preview, check audio on headphones, and monitor stream health throughout the service.',Status:'Published'},
  ],
  materials: divisions.map((d,i)=>({Title:['Camera Essentials','Titling & Lyric Cues','Calling a Live Service','Soundcheck Basics'][i],Division:d.name,Difficulty:i===2?'Intermediate':'Beginner',Description:d.detail,Instructions:d.tasks.join('\n'),Status:'Published'})),
}
seed.quizzes = seed.materials.flatMap(m => ['Pre-test','Post-test'].map(Test=>({Title:`${m.Title} · ${Test}`,Module:m.Title,Division:m.Division,Test,Status:'Published',Questions:`What should you do before the service starts? | Skip the rehearsal | ${divisions.find(d=>d.name===m.Division).tasks[0]} | Wait until the service begins | 2\nWho should you contact for a change to the run of show? | The production lead | The audience | No one | 1`})))
seed.media = ['Worship on stage','Youth worship gathering','Production booth'].map((Title,i)=>({Title,Image:`${import.meta.env.BASE_URL}nextgen/service-${i}.webp`,Status:'Published',Size:'Sample asset'}))
export const resultsSeed = [
  {user:'jordan',division:'Camera',score:90,year}, {user:'jordan',division:'Titling',score:55,year}, {user:'jordan',division:'Directing',score:40,year},
  {user:'casey',division:'Titling',score:100,year}, {user:'casey',division:'Audio',score:60,year},
  {user:'alex',division:'Camera',score:80,year}, {user:'alex',division:'Directing',score:45,year},
  {user:'casey',division:'Audio',score:95,year:year-1}, {user:'alex',division:'Camera',score:70,year:year-1},
]

export const paths = {
  arrow:'M5 12h14m-6-6 6 6-6 6', diagonal:'M6 18 18 6M8 6h10v10', down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6', user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', 
  calendar:'M4 6h16v15H4zM4 10h16M8 3v5m8-5v5', clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-10-6v6l4 2', play:'M8 5v14l12-7z', menu:'M4 6h16M4 12h16M4 18h16', close:'m6 6 12 12M18 6 6 18', home:'m3 10 9-7 9 7v10h-6v-6H9v6H3z', 
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m11-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm9 14v-2a4 4 0 0 0-4-4m-2-12a4 4 0 0 1 0 8', 
  book:'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zM12 6v15', scan:'M8 3H3v5m13-5h5v5m0 8v5h-5m-8 0H3v-5m0-4h18', file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h8', chart:'M4 20h16M6 17v-6m6 6V4m6 13V8', layers:'m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5', music:'M9 18V6l11-2v12M9 18c0 1-1 2-3 2s-3-1-3-2 1-2 3-2 3 1 3 2Zm11-2c0 1-1 2-3 2s-3-1-3-2 1-2 3-2 3 1 3 2Z', image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5m-5-9h.01', plus:'M12 5v14M5 12h14', check:'m4 12 5 5L20 6', bell:'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9m-8 12a2 2 0 0 0 4 0', location:'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z', search:'M16 16l5 5m-3-11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z', camera:'M3 7h5l2-3h4l2 3h5v13H3zm13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
}
