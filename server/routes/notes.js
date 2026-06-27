const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// Get all notes for a child (optionally filter by date)
router.get('/:childId', requireAuth, (req, res) => {
  const { date } = req.query

  // Parents can only access their own child's notes
  if (req.user.role === 'parent') {
    const link = db.prepare('SELECT * FROM parent_child WHERE parent_id = ? AND child_id = ?').get(req.user.id, req.params.childId)
    if (!link) return res.status(403).json({ error: 'Access denied' })
  }

  const query = date
    ? 'SELECT * FROM daily_notes WHERE child_id = ? AND date = ?'
    : 'SELECT * FROM daily_notes WHERE child_id = ? ORDER BY date DESC LIMIT 30'

  const notes = date
    ? db.prepare(query).all(req.params.childId, date)
    : db.prepare(query).all(req.params.childId)

  res.json(notes)
})

// Add or update a daily note (upsert)
router.post('/:childId', requireAuth, (req, res) => {
  const { date, mood, food, nap_minutes, notes } = req.body
  if (!date) return res.status(400).json({ error: 'Date is required' })

  // Parents can only access their own child
  if (req.user.role === 'parent') {
    const link = db.prepare('SELECT * FROM parent_child WHERE parent_id = ? AND child_id = ?').get(req.user.id, req.params.childId)
    if (!link) return res.status(403).json({ error: 'Access denied' })
  }

  db.prepare(`
    INSERT INTO daily_notes (child_id, date, mood, food, nap_minutes, notes, logged_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(child_id, date) DO UPDATE SET
      mood = excluded.mood,
      food = excluded.food,
      nap_minutes = excluded.nap_minutes,
      notes = excluded.notes,
      logged_by = excluded.logged_by
  `).run(req.params.childId, date, mood || null, food || null, nap_minutes || null, notes || null, req.user.id)

  const saved = db.prepare('SELECT * FROM daily_notes WHERE child_id = ? AND date = ?').get(req.params.childId, date)
  res.json(saved)
})

module.exports = router
