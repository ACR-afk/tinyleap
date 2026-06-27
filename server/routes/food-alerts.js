const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// GET /api/food-alerts?date=YYYY-MM-DD  — all alerts for a date (teacher sees all, parent sees own)
router.get('/', requireAuth, (req, res) => {
  const { date } = req.query
  if (!date) return res.status(400).json({ error: 'date required' })

  if (req.user.role === 'parent') {
    const rows = db.prepare(`
      SELECT fa.*, c.name as child_name FROM food_alerts fa
      JOIN children c ON c.id = fa.child_id
      JOIN parent_child pc ON pc.child_id = fa.child_id
      WHERE fa.date = ? AND pc.parent_id = ?
    `).all(date, req.user.id)
    return res.json(rows)
  }

  const rows = db.prepare(`
    SELECT fa.*, c.name as child_name, u.name as sent_by_name FROM food_alerts fa
    JOIN children c ON c.id = fa.child_id
    JOIN users u ON u.id = fa.sent_by
    WHERE fa.date = ?
    ORDER BY fa.created_at ASC
  `).all(date)
  res.json(rows)
})

// POST /api/food-alerts  — parent sends alert
router.post('/', requireAuth, (req, res) => {
  const { child_id, date, description, allergen_notes } = req.body
  if (!child_id || !date || !description) {
    return res.status(400).json({ error: 'child_id, date, description required' })
  }

  if (req.user.role === 'parent') {
    const link = db.prepare('SELECT * FROM parent_child WHERE parent_id = ? AND child_id = ?').get(req.user.id, child_id)
    if (!link) return res.status(403).json({ error: 'Access denied' })
  }

  const result = db.prepare(
    'INSERT INTO food_alerts (child_id, date, description, allergen_notes, sent_by) VALUES (?, ?, ?, ?, ?)'
  ).run(child_id, date, description, allergen_notes || '', req.user.id)

  const row = db.prepare(`
    SELECT fa.*, c.name as child_name FROM food_alerts fa
    JOIN children c ON c.id = fa.child_id WHERE fa.id = ?
  `).get(result.lastInsertRowid)
  res.json(row)
})

// DELETE /api/food-alerts/:id
router.delete('/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM food_alerts WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

module.exports = router
