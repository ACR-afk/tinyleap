const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// GET /api/activities?date=YYYY-MM-DD
router.get('/', requireAuth, (req, res) => {
  const { date } = req.query
  if (!date) return res.status(400).json({ error: 'date param required' })
  const rows = db.prepare('SELECT * FROM activity_plans WHERE date = ? ORDER BY start_time').all(date)
  res.json(rows)
})

// POST /api/activities
router.post('/', requireAuth, (req, res) => {
  if (req.user.role === 'parent') return res.status(403).json({ error: 'Teachers only' })
  const { date, title, description, start_time, end_time, category, milestone_category } = req.body
  if (!date || !title) return res.status(400).json({ error: 'date and title required' })

  const result = db.prepare(`
    INSERT INTO activity_plans (date, title, description, start_time, end_time, category, milestone_category, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(date, title, description || '', start_time || '', end_time || '', category || 'other', milestone_category || '', req.user.id)

  const row = db.prepare('SELECT * FROM activity_plans WHERE id = ?').get(result.lastInsertRowid)
  res.json(row)
})

// DELETE /api/activities/:id
router.delete('/:id', requireAuth, (req, res) => {
  if (req.user.role === 'parent') return res.status(403).json({ error: 'Teachers only' })
  db.prepare('DELETE FROM activity_plans WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

module.exports = router
