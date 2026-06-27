const express = require('express')
const router = express.Router()
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

router.use(requireAuth)

// Only teachers can access fee data
function teacherOnly(req, res, next) {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Forbidden' })
  next()
}

// GET /payments — all payments, joined with child name, optionally filtered by child
router.get('/', teacherOnly, (req, res) => {
  const { child_id } = req.query
  let query = `
    SELECT p.*, c.name AS child_name, u.name AS logged_by_name
    FROM payments p
    JOIN children c ON c.id = p.child_id
    LEFT JOIN users u ON u.id = p.logged_by
    ${child_id ? 'WHERE p.child_id = ?' : ''}
    ORDER BY p.due_date DESC
  `
  const rows = child_id ? db.prepare(query).all(child_id) : db.prepare(query).all()
  res.json(rows)
})

// GET /payments/summary — per-child totals (outstanding, paid, overdue)
router.get('/summary', teacherOnly, (req, res) => {
  const rows = db.prepare(`
    SELECT
      c.id AS child_id,
      c.name AS child_name,
      COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0) AS total_paid,
      COALESCE(SUM(CASE WHEN p.status IN ('pending','late') THEN p.amount ELSE 0 END), 0) AS total_outstanding,
      COALESCE(SUM(CASE WHEN p.status = 'late' THEN p.amount ELSE 0 END), 0) AS total_late,
      COUNT(CASE WHEN p.status IN ('pending','late') THEN 1 END) AS open_count,
      MAX(p.due_date) AS next_due
    FROM children c
    LEFT JOIN payments p ON p.child_id = c.id
    GROUP BY c.id
    ORDER BY c.name
  `).all()
  res.json(rows)
})

// POST /payments — add a new payment record
router.post('/', teacherOnly, (req, res) => {
  const { child_id, amount, due_date, paid_date, payment_method, status, notes } = req.body
  if (!child_id || !amount || !due_date) return res.status(400).json({ error: 'child_id, amount and due_date are required' })
  const result = db.prepare(`
    INSERT INTO payments (child_id, amount, due_date, paid_date, payment_method, status, notes, logged_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(child_id, amount, due_date, paid_date || null, payment_method || null, status || 'pending', notes || null, req.user.id)
  const row = db.prepare('SELECT p.*, c.name AS child_name FROM payments p JOIN children c ON c.id = p.child_id WHERE p.id = ?').get(result.lastInsertRowid)
  res.json(row)
})

// PATCH /payments/:id — update status or mark paid
router.patch('/:id', teacherOnly, (req, res) => {
  const { status, paid_date, payment_method, notes } = req.body
  db.prepare(`
    UPDATE payments SET status = ?, paid_date = ?, payment_method = ?, notes = ? WHERE id = ?
  `).run(status, paid_date || null, payment_method || null, notes || null, req.params.id)
  const row = db.prepare('SELECT p.*, c.name AS child_name FROM payments p JOIN children c ON c.id = p.child_id WHERE p.id = ?').get(req.params.id)
  res.json(row)
})

// DELETE /payments/:id
router.delete('/:id', teacherOnly, (req, res) => {
  db.prepare('DELETE FROM payments WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

module.exports = router
