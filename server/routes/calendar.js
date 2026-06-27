const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// GET /api/calendar?month=YYYY-MM  (or no param = all events)
router.get('/', requireAuth, (req, res) => {
  const { month } = req.query
  let events
  if (month) {
    events = db.prepare(`SELECT * FROM calendar_events WHERE date LIKE ? ORDER BY date ASC`).all(`${month}%`)
  } else {
    events = db.prepare(`SELECT * FROM calendar_events ORDER BY date ASC`).all()
  }
  res.json(events)
})

// POST /api/calendar — teacher creates event
router.post('/', requireAuth, (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only' })
  const { title, date, type } = req.body
  if (!title || !date || !type) return res.status(400).json({ error: 'title, date, type required' })
  const valid = ['show_and_tell', 'holiday', 'playdate', 'other']
  if (!valid.includes(type)) return res.status(400).json({ error: 'Invalid type' })

  const result = db.prepare('INSERT INTO calendar_events (title, date, type, created_by) VALUES (?, ?, ?, ?)').run(title, date, type, req.user.id)
  const event = db.prepare('SELECT * FROM calendar_events WHERE id = ?').get(result.lastInsertRowid)
  res.json(event)
})

// DELETE /api/calendar/:id — teacher deletes event
router.delete('/:id', requireAuth, (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only' })
  db.prepare('DELETE FROM calendar_events WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

module.exports = router
