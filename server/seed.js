/**
 * Seed script — populates TinyLeap with realistic test data.
 * Run with: node seed.js
 * WARNING: wipes existing data first. Only use in development.
 */

const Database = require('better-sqlite3')
const bcrypt = require('bcryptjs')
const path = require('path')

const db = new Database(path.join(__dirname, 'tinyleap.db'))

// ── helpers ─────────────────────────────────────────────────────────────────

function daysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().split('T')[0]
}

function dobFromAge(years, months) {
  const d = new Date()
  d.setFullYear(d.getFullYear() - years)
  d.setMonth(d.getMonth() - months)
  return d.toISOString().split('T')[0]
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)] }

// ── wipe existing data ───────────────────────────────────────────────────────

console.log('Clearing existing data...')
db.exec(`
  DELETE FROM payments;
  DELETE FROM food_alerts;
  DELETE FROM meal_logs;
  DELETE FROM checkins;
  DELETE FROM child_batches;
  DELETE FROM activity_plans;
  DELETE FROM meal_menu;
  DELETE FROM messages;
  DELETE FROM photos;
  DELETE FROM daily_notes;
  DELETE FROM milestones;
  DELETE FROM attendance;
  DELETE FROM calendar_events;
  DELETE FROM authorized_pickups;
  DELETE FROM emergency_contacts;
  DELETE FROM parent_child;
  DELETE FROM invite_tokens;
  DELETE FROM children;
  DELETE FROM users;
  DELETE FROM batches;
`)

// ── teacher ──────────────────────────────────────────────────────────────────

console.log('Creating teacher...')
const teacherHash = bcrypt.hashSync('teacher123', 10)
const teacher = db.prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'teacher')`).run('Ms. Anjali Sharma', 'teacher@tinyleap.com', teacherHash)
const teacherId = teacher.lastInsertRowid

// ── parents ──────────────────────────────────────────────────────────────────

console.log('Creating parents...')
const hash = p => bcrypt.hashSync(p, 10)

const parents = [
  { name: 'Priya Patel',     email: 'priya@example.com',   pass: 'parent123' },
  { name: 'Miguel Rodriguez',email: 'miguel@example.com',  pass: 'parent123' },
  { name: 'Ji-Young Kim',    email: 'jiyoung@example.com', pass: 'parent123' },
  { name: 'Marcus Johnson',  email: 'marcus@example.com',  pass: 'parent123' },
  { name: 'Sarah Williams',  email: 'sarah@example.com',   pass: 'parent123' },
  { name: 'Linda Chen',      email: 'linda@example.com',   pass: 'parent123' },
].map(p => {
  const row = db.prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'parent')`).run(p.name, p.email, hash(p.pass))
  return { ...p, id: row.lastInsertRowid }
})

const [priya, miguel, jiyoung, marcus, sarah, linda] = parents

// ── children ─────────────────────────────────────────────────────────────────

console.log('Creating children...')

const insertChild = db.prepare(`
  INSERT INTO children (name, nickname, dob, gender, start_date, classroom, allergies, medical_conditions, medications,
    pediatrician_name, pediatrician_phone, immunization_status, photo_consent, medical_treatment_consent, status, submitted_by, approved_by, approved_at)
  VALUES (?, ?, ?, ?, ?, 'Sunflower Room', ?, ?, ?, ?, ?, 'up_to_date', 1, 1, 'active', ?, ?, datetime('now'))
`)

const childData = [
  { name: 'Arjun Patel',     nick: 'AJ',    dob: dobFromAge(2,3),  gender: 'male',   allergies: 'Peanuts, tree nuts', medical: '',             meds: '',             ped: 'Dr. Kapoor',   pedph: '512-555-0101', parent: priya   },
  { name: 'Meera Patel',     nick: 'Mimi',  dob: dobFromAge(0,9),  gender: 'female', allergies: '',                   medical: '',             meds: '',             ped: 'Dr. Kapoor',   pedph: '512-555-0101', parent: priya   }, // sibling!
  { name: 'Sofia Rodriguez', nick: 'Sofi',  dob: dobFromAge(3,1),  gender: 'female', allergies: '',                   medical: '',             meds: '',             ped: 'Dr. Flores',   pedph: '512-555-0202', parent: miguel  },
  { name: 'Lucas Kim',       nick: 'Luke',  dob: dobFromAge(2,8),  gender: 'male',   allergies: 'Dairy',              medical: '',             meds: '',             ped: 'Dr. Park',     pedph: '512-555-0303', parent: jiyoung },
  { name: 'Amara Johnson',   nick: null,    dob: dobFromAge(4,0),  gender: 'female', allergies: '',                   medical: '',             meds: '',             ped: 'Dr. Williams', pedph: '512-555-0404', parent: marcus  },
  { name: 'Noah Williams',   nick: 'No-No', dob: dobFromAge(1,11), gender: 'male',   allergies: '',                   medical: '',             meds: '',             ped: 'Dr. Brooks',   pedph: '512-555-0505', parent: sarah   },
  { name: 'Emma Chen',       nick: 'Em',    dob: dobFromAge(3,6),  gender: 'female', allergies: '',                   medical: 'Mild asthma', meds: 'Albuterol PRN', ped: 'Dr. Wong',     pedph: '512-555-0606', parent: linda   },
]

const children = childData.map(c => {
  const row = insertChild.run(c.name, c.nick, c.dob, c.gender, daysAgo(90), c.allergies, c.medical, c.meds, c.ped, c.pedph, c.parent.id, teacherId)
  return { ...c, id: row.lastInsertRowid }
})

// ── parent-child links ────────────────────────────────────────────────────────

console.log('Linking parents to children...')
const linkPC = db.prepare('INSERT INTO parent_child (parent_id, child_id, relationship) VALUES (?, ?, ?)')
children.forEach(c => linkPC.run(c.parent.id, c.id, 'parent'))

// ── emergency contacts ────────────────────────────────────────────────────────

console.log('Adding emergency contacts...')
const insertEC = db.prepare('INSERT INTO emergency_contacts (child_id, name, relationship, phone, priority) VALUES (?, ?, ?, ?, ?)')
const insertAP = db.prepare('INSERT INTO authorized_pickups (child_id, name, relationship, phone) VALUES (?, ?, ?, ?)')

const ecData = [
  { child: 'Arjun Patel',     ec: ['Raj Patel', 'Father', '512-555-1001'],     ap: ['Raj Patel', 'Father', '512-555-1001'] },
  { child: 'Meera Patel',     ec: ['Raj Patel', 'Father', '512-555-1001'],     ap: ['Raj Patel', 'Father', '512-555-1001'] },
  { child: 'Sofia Rodriguez', ec: ['Ana Rodriguez', 'Mother', '512-555-1002'], ap: ['Ana Rodriguez', 'Mother', '512-555-1002'] },
  { child: 'Lucas Kim',       ec: ['David Kim', 'Father', '512-555-1003'],     ap: ['David Kim', 'Father', '512-555-1003'] },
  { child: 'Amara Johnson',   ec: ['Tanya Johnson', 'Mother', '512-555-1004'], ap: ['Tanya Johnson', 'Mother', '512-555-1004'] },
  { child: 'Noah Williams',   ec: ['Tom Williams', 'Father', '512-555-1005'],  ap: ['Tom Williams', 'Father', '512-555-1005'] },
  { child: 'Emma Chen',       ec: ['Wei Chen', 'Father', '512-555-1006'],      ap: ['Wei Chen', 'Father', '512-555-1006'] },
]

ecData.forEach(d => {
  const child = children.find(c => c.name === d.child)
  if (!child) return
  insertEC.run(child.id, d.ec[0], d.ec[1], d.ec[2], 1)
  insertAP.run(child.id, d.ap[0], d.ap[1], d.ap[2])
})

// ── attendance — 14 days ──────────────────────────────────────────────────────

console.log('Adding attendance for 14 days...')
const insertAtt = db.prepare('INSERT OR IGNORE INTO attendance (child_id, date, status, logged_by) VALUES (?, ?, ?, ?)')

// Older kids (Amara, Sofia, Emma, Lucas, Arjun) come most days; Noah and baby Meera more variable
const attendancePatterns = {
  'Arjun Patel':     [1,1,1,0,1, 1,1,1,1,0, 1,1,1,1],
  'Meera Patel':     [1,0,1,0,1, 0,1,1,0,1, 0,1,0,1],
  'Sofia Rodriguez': [1,1,1,1,1, 1,0,1,1,1, 1,1,1,1],
  'Lucas Kim':       [1,1,0,1,1, 1,1,1,0,1, 1,0,1,1],
  'Amara Johnson':   [1,1,1,1,1, 0,1,1,1,1, 1,1,1,1],
  'Noah Williams':   [0,1,1,0,1, 1,0,1,1,0, 1,1,0,1],
  'Emma Chen':       [1,1,1,1,0, 1,1,1,1,1, 0,1,1,1],
}

children.forEach(child => {
  const pattern = attendancePatterns[child.name] || []
  for (let i = 0; i < 14; i++) {
    const date = daysAgo(13 - i)
    const status = pattern[i] === 1 ? 'present' : 'absent'
    insertAtt.run(child.id, date, status, teacherId)
  }
})

// ── daily notes — last 7 days for present children ────────────────────────────

console.log('Adding daily notes...')
const insertNote = db.prepare('INSERT OR IGNORE INTO daily_notes (child_id, date, mood, food, nap_minutes, notes, logged_by) VALUES (?, ?, ?, ?, ?, ?, ?)')

const moods = ['😊 Happy', '😐 Okay', '😴 Tired', '😊 Happy', '😊 Happy', '😐 Okay', '🤒 Unwell']
const foods = ['Ate well', 'Ate well', 'Ate some', 'Ate well', 'Ate extra', 'Ate some', 'Ate well']
const naps  = [90, 60, 75, 90, 45, 90, 60]

const noteTemplates = {
  'Arjun Patel':     ['AJ had a fantastic day at the art table — made a painting for Diwali! Remember NO nuts in snacks.', 'AJ practiced counting to 20 today, very proud of himself!', 'Had a slight runny nose but was in good spirits. Checked no fever.', 'Loved storytime. Asked to borrow "The Very Hungry Caterpillar."', 'Great energy today, led the morning circle dance!'],
  'Sofia Rodriguez': ['Sofi is really thriving in the dramatic play area. She organized the whole "restaurant" game!', 'Worked on letter recognition — knows A through M now!', 'A bit clingy at drop-off but settled within 10 min. Played beautifully after.', 'Made a new best friend today — she and Emma were inseparable at recess.', 'Excellent listening skills during group story time.'],
  'Lucas Kim':       ['Luke avoided the milk at snack (dairy allergy) — all clear today.', 'Great progress on his block tower, went up 12 blocks!', 'A little quiet today, might be tired. Napped longer than usual.', 'Luke initiated a game of "dinosaurs" and got 4 other kids to join in.', 'Loved the outdoor sensory bin with water play.'],
  'Amara Johnson':   ['Amara is our classroom helper this week — she takes the job very seriously!', 'Finished a 24-piece puzzle by herself. Very focused child.', 'Taught the younger kids how to fold paper airplanes at free play.', "Amara asked some very thoughtful 'why' questions during science corner.", 'Great day — mentioned she wants to be a doctor when she grows up!'],
  'Noah Williams':   ['Noah took his first steps without holding the shelf! Big milestone!', 'A bit fussy after lunch, may be teething. Soothed with cold teether.', 'Loves the music corner. Bangs the drum with pure joy.', 'Said a new word today: "more" — very clearly during snack!', 'Happy and active. Exploring everything with great curiosity.'],
  'Emma Chen':       ['Emma used her inhaler once in the morning. Felt fine the rest of the day. No issues.', 'Em was the star of puppet show today — very creative story!', 'Worked on scissor skills, cutting along lines. Improving steadily.', 'Emma and Sofia put on a "dance show" for the class. Adorable.', 'Strong writing day — wrote her name independently for the first time!'],
  'Meera Patel':     ['Meera is getting more comfortable with tummy time — held head up for 15 sec!', 'Smiled and babbled at the mirror during sensory play.', 'Had a longer nap today. Woke up happy and hungry.', 'Loves the hanging mobile — tracks the shapes with her eyes.', 'Giggled during peek-a-boo! First real laugh!'],
}

children.forEach(child => {
  const pattern = attendancePatterns[child.name] || []
  const notes = noteTemplates[child.name] || []
  let noteIdx = 0
  for (let i = 7; i < 14; i++) {
    if (pattern[i] !== 1) continue
    const date = daysAgo(13 - i)
    const mood = moods[i % moods.length]
    const food = child.name === 'Meera Patel' ? 'Ate well' : foods[i % foods.length]
    const nap  = naps[i % naps.length]
    const note = notes[noteIdx % notes.length]
    noteIdx++
    insertNote.run(child.id, date, mood, food, nap, note, teacherId)
  }
})

// ── milestones ────────────────────────────────────────────────────────────────

console.log('Marking milestones...')
const MILESTONES = require('./data/milestones')
const insertMS = db.prepare('INSERT OR IGNORE INTO milestones (child_id, title, category, age_range_months, marked_at, marked_by) VALUES (?, ?, ?, ?, ?, ?)')

function randomPastDate(maxDaysBack = 60) {
  const d = new Date()
  d.setDate(d.getDate() - Math.floor(Math.random() * maxDaysBack))
  return d.toISOString().replace('T', ' ').split('.')[0]
}

function markMilestones(child, skipChance = 0.15) {
  const ageMonths = Math.floor((new Date() - new Date(child.dob)) / (1000 * 60 * 60 * 24 * 30.44))
  MILESTONES.filter(m => m.age_max <= ageMonths).forEach(m => {
    if (Math.random() < skipChance) return
    insertMS.run(child.id, m.title, m.category, `${m.age_min}-${m.age_max}`, randomPastDate(), teacherId)
  })
}

children.forEach(child => markMilestones(child))

// ── calendar events ───────────────────────────────────────────────────────────

console.log('Adding calendar events...')
const insertEv = db.prepare('INSERT INTO calendar_events (title, date, type, created_by) VALUES (?, ?, ?, ?)')

const events = [
  // Past
  { title: 'Show & Tell — Favorite Toy',    date: daysAgo(14), type: 'show_and_tell' },
  { title: 'Eid al-Adha — School Closed',   date: daysAgo(10), type: 'holiday'       },
  { title: 'Show & Tell — Summer Memory',   date: daysAgo(7),  type: 'show_and_tell' },
  { title: 'Outdoor Playdate – Zilker Park', date: daysAgo(5), type: 'playdate'       },
  // Upcoming
  { title: 'Show & Tell — Something Red',   date: daysAgo(-7), type: 'show_and_tell' },
  { title: 'Independence Day — School Closed', date: daysAgo(-9), type: 'holiday'    },
  { title: 'Parent Observation Day',         date: daysAgo(-14), type: 'other'       },
  { title: 'Show & Tell — A Book I Love',   date: daysAgo(-21), type: 'show_and_tell'},
  { title: 'Playdate at Barton Springs',     date: daysAgo(-28), type: 'playdate'    },
  { title: 'Summer Break Begins',            date: daysAgo(-35), type: 'holiday'     },
]
events.forEach(e => insertEv.run(e.title, e.date, e.type, teacherId))

// ── messages ──────────────────────────────────────────────────────────────────

console.log('Adding messages...')
const insertMsg = db.prepare('INSERT INTO messages (sender_id, recipient_id, child_id, body, created_at) VALUES (?, ?, ?, ?, ?)')

const convos = [
  {
    child: 'Arjun Patel', parent: priya,
    thread: [
      { from: 'teacher', body: 'Hi Priya! Just a reminder that tomorrow is Show & Tell. AJ can bring his favorite toy!', daysAgo: 3 },
      { from: 'parent',  body: "Thanks Ms. Sharma! He's already picked out his dinosaur. He's been talking about it all evening 😄", daysAgo: 3 },
      { from: 'teacher', body: 'That sounds perfect! He was so excited today at art class too.', daysAgo: 2 },
      { from: 'parent',  body: 'One quick question — are the peanut-free snacks confirmed for the field trip?', daysAgo: 1 },
      { from: 'teacher', body: 'Yes, absolutely. We have a strict no-nut policy for all outings. You can trust us on that!', daysAgo: 1 },
    ]
  },
  {
    child: 'Emma Chen', parent: linda,
    thread: [
      { from: 'teacher', body: "Hi Linda, just to let you know Emma used her inhaler once this morning before outdoor time. She was fine the rest of the day!", daysAgo: 2 },
      { from: 'parent',  body: 'Thank you for letting me know. Was she coughing or just precautionary?', daysAgo: 2 },
      { from: 'teacher', body: 'Precautionary — she mentioned her chest felt "tight" before running. Better safe!', daysAgo: 2 },
      { from: 'parent',  body: "You're wonderful, thank you. We'll bring an extra inhaler tomorrow.", daysAgo: 2 },
    ]
  },
  {
    child: 'Noah Williams', parent: sarah,
    thread: [
      { from: 'teacher', body: "Sarah! Big news — Noah took 3 steps without holding anything today! We're SO proud 🎉", daysAgo: 1 },
      { from: 'parent',  body: 'OH MY GOD. Are you serious?! I have been waiting for this moment! Did you get a video?!', daysAgo: 1 },
      { from: 'teacher', body: "We tried but he was too fast lol. He'll definitely do it again soon. Such a milestone!", daysAgo: 1 },
      { from: 'parent',  body: 'I am literally crying happy tears right now. Thank you for being there for it ❤️', daysAgo: 0 },
    ]
  },
  {
    child: 'Amara Johnson', parent: marcus,
    thread: [
      { from: 'parent',  body: "Hi Ms. Sharma, Amara mentioned she wants to bring her science kit for show & tell. Is that ok?", daysAgo: 5 },
      { from: 'teacher', body: "Marcus, that would be AMAZING. Amara is already our little scientist — the class will love it!", daysAgo: 5 },
      { from: 'parent',  body: "She'll be thrilled to hear that. See you Friday!", daysAgo: 5 },
    ]
  },
]

convos.forEach(({ child: childName, parent, thread }) => {
  const child = children.find(c => c.name === childName)
  if (!child) return
  thread.forEach(msg => {
    const fromId = msg.from === 'teacher' ? teacherId : parent.id
    const toId   = msg.from === 'teacher' ? parent.id : teacherId
    const ts = new Date(); ts.setDate(ts.getDate() - msg.daysAgo)
    insertMsg.run(fromId, toId, child.id, msg.body, ts.toISOString().replace('T', ' ').split('.')[0])
  })
})

// ── payments ─────────────────────────────────────────────────────────────────

console.log('Creating payment records...')
const insertPayment = db.prepare(`
  INSERT INTO payments (child_id, amount, due_date, paid_date, payment_method, status, notes, logged_by)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`)

const monthStart = (offset = 0) => {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() + offset)
  return d.toISOString().split('T')[0]
}
const monthPaid = (offset = 0) => {
  const d = new Date()
  d.setDate(5)
  d.setMonth(d.getMonth() + offset)
  return d.toISOString().split('T')[0]
}

children.forEach(child => {
  // 2 months ago — paid
  insertPayment.run(child.id, 800, monthStart(-2), monthPaid(-2), 'zelle', 'paid', 'Monthly tuition', teacherId)
  // Last month — paid
  insertPayment.run(child.id, 800, monthStart(-1), monthPaid(-1), 'cash', 'paid', 'Monthly tuition', teacherId)
  // This month — vary by child
  const thisMonth = monthStart(0)
  if (child.name === 'Arjun Patel' || child.name === 'Lucas Kim') {
    // Late — not yet paid
    insertPayment.run(child.id, 800, thisMonth, null, null, 'late', 'Monthly tuition — overdue', teacherId)
  } else if (child.name === 'Emma Chen') {
    // Paid with sibling discount note
    insertPayment.run(child.id, 750, thisMonth, monthPaid(0), 'venmo', 'paid', 'Monthly tuition (sibling discount)', teacherId)
  } else {
    // Paid on time
    insertPayment.run(child.id, 800, thisMonth, monthPaid(0), 'zelle', 'paid', 'Monthly tuition', teacherId)
  }
  // Meera — registration fee (one-time)
  if (child.name === 'Meera Patel') {
    insertPayment.run(child.id, 150, daysAgo(60), daysAgo(58), 'check', 'paid', 'Registration fee', teacherId)
  }
})

// ── summary ───────────────────────────────────────────────────────────────────

console.log('\n✅ Seed complete!')
console.log('─────────────────────────────────────────────')
console.log('Teacher login:  teacher@tinyleap.com / teacher123')
console.log('Parent logins:  priya@example.com / parent123')
console.log('                miguel@example.com / parent123')
console.log('                jiyoung@example.com / parent123')
console.log('                marcus@example.com / parent123')
console.log('                sarah@example.com / parent123')
console.log('                linda@example.com / parent123')
console.log('─────────────────────────────────────────────')
console.log('Children:', children.map(c => c.name).join(', '))
console.log('Arjun & Meera are siblings (both linked to Priya)')
