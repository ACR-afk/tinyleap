const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

function todayStr() { return new Date().toISOString().split('T')[0] }

// GET /api/checkins/:date  — all checkins for a date (defaults to today)
router.get('/:date', requireAuth, (req, res) => {
  const date = req.params.date === 'today' ? todayStr() : req.params.date
  const rows = db.prepare('SELECT * FROM checkins WHERE date = ?').all(date)
  res.json(rows)
})

// POST /api/checkins/checkin  — log a child arriving
router.post('/checkin', requireAuth, (req, res) => {
  const { child_id, checkin_by, checkin_by_type } = req.body
  if (!child_id || !checkin_by || !checkin_by_type) {
    return res.status(400).json({ error: 'child_id, checkin_by, checkin_by_type required' })
  }
  const date = todayStr()
  const time = new Date().toISOString()

  // Upsert — update if already exists (e.g., redo a check-in)
  db.prepare(`
    INSERT INTO checkins (child_id, date, checkin_time, checkin_by, checkin_by_type, logged_by)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(child_id, date) DO UPDATE SET
      checkin_time = excluded.checkin_time,
      checkin_by = excluded.checkin_by,
      checkin_by_type = excluded.checkin_by_type,
      logged_by = excluded.logged_by
  `).run(child_id, date, time, checkin_by, checkin_by_type, req.user.id)

  const row = db.prepare('SELECT * FROM checkins WHERE child_id = ? AND date = ?').get(child_id, date)
  res.json(row)
})

// POST /api/checkins/checkout  — log a child leaving
router.post('/checkout', requireAuth, (req, res) => {
  const { child_id, checkout_by, checkout_by_type } = req.body
  if (!child_id || !checkout_by || !checkout_by_type) {
    return res.status(400).json({ error: 'child_id, checkout_by, checkout_by_type required' })
  }
  const date = todayStr()
  const time = new Date().toISOString()

  db.prepare(`
    INSERT INTO checkins (child_id, date, checkout_time, checkout_by, checkout_by_type, logged_by)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(child_id, date) DO UPDATE SET
      checkout_time = excluded.checkout_time,
      checkout_by = excluded.checkout_by,
      checkout_by_type = excluded.checkout_by_type,
      logged_by = excluded.logged_by
  `).run(child_id, date, time, checkout_by, checkout_by_type, req.user.id)

  const row = db.prepare('SELECT * FROM checkins WHERE child_id = ? AND date = ?').get(child_id, date)
  res.json(row)
})

module.exports = router
