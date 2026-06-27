const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// GET /api/meal-logs?date=YYYY-MM-DD  — all meal logs for a date
router.get('/', requireAuth, (req, res) => {
  const { date } = req.query
  if (!date) return res.status(400).json({ error: 'date required' })
  const rows = db.prepare('SELECT * FROM meal_logs WHERE date = ?').all(date)
  res.json(rows)
})

// GET /api/meal-logs/child/:childId?date=YYYY-MM-DD  — logs for one child
router.get('/child/:childId', requireAuth, (req, res) => {
  const { date } = req.query
  const rows = date
    ? db.prepare('SELECT * FROM meal_logs WHERE child_id = ? AND date = ?').all(req.params.childId, date)
    : db.prepare('SELECT * FROM meal_logs WHERE child_id = ? ORDER BY date DESC LIMIT 30').all(req.params.childId)
  res.json(rows)
})

// POST /api/meal-logs  — upsert one child's meal log
router.post('/', requireAuth, (req, res) => {
  if (req.user.role === 'parent') return res.status(403).json({ error: 'Teachers only' })
  const { child_id, date, meal_type, amount_eaten, notes } = req.body
  if (!child_id || !date || !meal_type || !amount_eaten) {
    return res.status(400).json({ error: 'child_id, date, meal_type, amount_eaten required' })
  }

  db.prepare(`
    INSERT INTO meal_logs (child_id, date, meal_type, amount_eaten, notes, logged_by)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(child_id, date, meal_type) DO UPDATE SET
      amount_eaten = excluded.amount_eaten,
      notes        = excluded.notes,
      logged_by    = excluded.logged_by
  `).run(child_id, date, meal_type, amount_eaten, notes || '', req.user.id)

  const row = db.prepare('SELECT * FROM meal_logs WHERE child_id = ? AND date = ? AND meal_type = ?').get(child_id, date, meal_type)
  res.json(row)
})

// POST /api/meal-logs/batch  — save logs for all children at once
router.post('/batch', requireAuth, (req, res) => {
  if (req.user.role === 'parent') return res.status(403).json({ error: 'Teachers only' })
  const { logs } = req.body // [{ child_id, date, meal_type, amount_eaten, notes }]
  if (!Array.isArray(logs)) return res.status(400).json({ error: 'logs array required' })

  const upsert = db.prepare(`
    INSERT INTO meal_logs (child_id, date, meal_type, amount_eaten, notes, logged_by)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(child_id, date, meal_type) DO UPDATE SET
      amount_eaten = excluded.amount_eaten,
      notes        = excluded.notes,
      logged_by    = excluded.logged_by
  `)

  const saveAll = db.transaction((rows) => rows.forEach(r =>
    upsert.run(r.child_id, r.date, r.meal_type, r.amount_eaten, r.notes || '', req.user.id)
  ))
  saveAll(logs)
  res.json({ ok: true, count: logs.length })
})

module.exports = router
