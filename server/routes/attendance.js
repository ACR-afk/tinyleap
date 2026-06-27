const express = require('express')
const db = require('../db')
const { requireAuth, requireRole } = require('../middleware/auth')

const router = express.Router()

// Get attendance for all children for a given date
router.get('/:date', requireAuth, (req, res) => {
  const records = db.prepare('SELECT * FROM attendance WHERE date = ?').all(req.params.date)
  res.json(records)
})

// Mark a child present or absent (teacher only)
router.post('/', requireAuth, requireRole('teacher'), (req, res) => {
  const { child_id, date, status } = req.body
  if (!child_id || !date || !status) return res.status(400).json({ error: 'child_id, date and status required' })
  db.prepare(`
    INSERT INTO attendance (child_id, date, status, logged_by)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(child_id, date) DO UPDATE SET status = excluded.status, logged_by = excluded.logged_by
  `).run(child_id, date, status, req.user.id)
  res.json({ child_id, date, status })
})

module.exports = router
