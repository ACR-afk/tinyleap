const Database = require('better-sqlite3')
const path = require('path')

const db = new Database(path.join(__dirname, 'tinyleap.db'))

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('teacher','parent')),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS invite_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token TEXT UNIQUE NOT NULL,
    parent_email TEXT NOT NULL,
    created_by INTEGER REFERENCES users(id),
    used_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS children (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    -- Basic info
    name TEXT NOT NULL,
    nickname TEXT,
    dob TEXT NOT NULL,
    gender TEXT,
    start_date TEXT,
    classroom TEXT DEFAULT 'Sunflower Room',
    -- Health
    allergies TEXT,
    medical_conditions TEXT,
    medications TEXT,
    pediatrician_name TEXT,
    pediatrician_phone TEXT,
    immunization_status TEXT DEFAULT 'up_to_date',
    -- Consents
    photo_consent INTEGER DEFAULT 1,
    medical_treatment_consent INTEGER DEFAULT 1,
    -- Status
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending','active')),
    submitted_by INTEGER REFERENCES users(id),
    approved_by INTEGER REFERENCES users(id),
    approved_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS parent_child (
    parent_id INTEGER REFERENCES users(id),
    child_id INTEGER REFERENCES children(id),
    relationship TEXT DEFAULT 'parent',
    PRIMARY KEY (parent_id, child_id)
  );

  CREATE TABLE IF NOT EXISTS emergency_contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    name TEXT NOT NULL,
    relationship TEXT NOT NULL,
    phone TEXT NOT NULL,
    priority INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS authorized_pickups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    name TEXT NOT NULL,
    relationship TEXT NOT NULL,
    phone TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('present','absent')),
    logged_by INTEGER REFERENCES users(id),
    UNIQUE(child_id, date)
  );

  CREATE TABLE IF NOT EXISTS batches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    start_time TEXT NOT NULL DEFAULT '09:00',
    end_time TEXT NOT NULL DEFAULT '15:00',
    is_half_day INTEGER NOT NULL DEFAULT 0,
    includes_meals INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS child_batches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    batch_id INTEGER REFERENCES batches(id),
    start_date TEXT NOT NULL,
    end_date TEXT,
    approved_by INTEGER REFERENCES users(id),
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS checkins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    date TEXT NOT NULL,
    checkin_time TEXT,
    checkin_by TEXT,
    checkin_by_type TEXT CHECK(checkin_by_type IN ('parent1','parent2','authorized_pickup','other')),
    checkout_time TEXT,
    checkout_by TEXT,
    checkout_by_type TEXT CHECK(checkout_by_type IN ('parent1','parent2','authorized_pickup','other')),
    logged_by INTEGER REFERENCES users(id),
    UNIQUE(child_id, date)
  );

  CREATE TABLE IF NOT EXISTS meal_menu (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    week_of TEXT NOT NULL,
    day_of_week INTEGER NOT NULL CHECK(day_of_week BETWEEN 0 AND 6),
    meal_type TEXT NOT NULL CHECK(meal_type IN ('morning_snack','lunch','afternoon_snack')),
    description TEXT NOT NULL,
    allergens TEXT,
    created_by INTEGER REFERENCES users(id),
    UNIQUE(week_of, day_of_week, meal_type)
  );

  CREATE TABLE IF NOT EXISTS meal_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    date TEXT NOT NULL,
    meal_type TEXT NOT NULL CHECK(meal_type IN ('morning_snack','lunch','afternoon_snack')),
    amount_eaten TEXT CHECK(amount_eaten IN ('all','most','half','little','none')),
    notes TEXT,
    logged_by INTEGER REFERENCES users(id),
    UNIQUE(child_id, date, meal_type)
  );

  CREATE TABLE IF NOT EXISTS activity_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    batch_id INTEGER REFERENCES batches(id),
    title TEXT NOT NULL,
    description TEXT,
    start_time TEXT,
    end_time TEXT,
    category TEXT CHECK(category IN ('art','music','outdoor','reading','science','math','social','other')),
    milestone_category TEXT,
    created_by INTEGER REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS food_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    allergen_notes TEXT,
    sent_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    amount REAL NOT NULL,
    due_date TEXT NOT NULL,
    paid_date TEXT,
    payment_method TEXT CHECK(payment_method IN ('cash','check','zelle','stripe','venmo','other')),
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending','paid','late','waived')),
    notes TEXT,
    logged_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    age_range_months TEXT NOT NULL,
    marked_at TEXT,
    marked_by INTEGER REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS daily_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    date TEXT NOT NULL,
    mood TEXT,
    food TEXT,
    nap_minutes INTEGER,
    notes TEXT,
    logged_by INTEGER REFERENCES users(id),
    UNIQUE(child_id, date)
  );

  CREATE TABLE IF NOT EXISTS calendar_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('show_and_tell','holiday','playdate','other')),
    created_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER REFERENCES users(id),
    recipient_id INTEGER REFERENCES users(id),
    child_id INTEGER REFERENCES children(id),
    body TEXT NOT NULL,
    read_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    child_id INTEGER REFERENCES children(id),
    filename TEXT NOT NULL,
    uploaded_by INTEGER REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
  );
`)

module.exports = db
