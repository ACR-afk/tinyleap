const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// GET /api/meals?week=YYYY-MM-DD  — all meals for the week containing that Monday
router.get('/', requireAuth, (req, res) => {
  const { week } = req.query
  if (!week) return res.status(400).json({ error: 'week param required (YYYY-MM-DD of Monday)' })
  const rows = db.prepare('SELECT * FROM meal_menu WHERE week_of = ? ORDER BY day_of_week, meal_type').all(week)
  res.json(rows)
})

// POST /api/meals — upsert a meal slot
router.post('/', requireAuth, (req, res) => {
  if (req.user.role === 'parent') return res.status(403).json({ error: 'Teachers only' })
  const { week_of, day_of_week, meal_type, description, allergens } = req.body
  if (!week_of || day_of_week == null || !meal_type || !description) {
    return res.status(400).json({ error: 'week_of, day_of_week, meal_type, description required' })
  }

  db.prepare(`
    INSERT INTO meal_menu (week_of, day_of_week, meal_type, description, allergens, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(week_of, day_of_week, meal_type) DO UPDATE SET
      description = excluded.description,
      allergens   = excluded.allergens,
      created_by  = excluded.created_by
  `).run(week_of, day_of_week, meal_type, description, allergens || '', req.user.id)

  const row = db.prepare('SELECT * FROM meal_menu WHERE week_of = ? AND day_of_week = ? AND meal_type = ?').get(week_of, day_of_week, meal_type)
  res.json(row)
})

// DELETE /api/meals/:id
router.delete('/:id', requireAuth, (req, res) => {
  if (req.user.role === 'parent') return res.status(403).json({ error: 'Teachers only' })
  db.prepare('DELETE FROM meal_menu WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

module.exports = router
