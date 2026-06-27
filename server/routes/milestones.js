const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')
const MILESTONES = require('../data/milestones')

const router = express.Router()

function ageInMonths(dob) {
  const b = new Date(dob), n = new Date()
  return (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth())
}

// GET /api/milestones/:childId
// Returns age-appropriate milestones with marked status
router.get('/:childId', requireAuth, (req, res) => {
  const child = db.prepare('SELECT * FROM children WHERE id = ?').get(req.params.childId)
  if (!child) return res.status(404).json({ error: 'Child not found' })

  if (req.user.role === 'parent') {
    const link = db.prepare('SELECT * FROM parent_child WHERE parent_id = ? AND child_id = ?').get(req.user.id, req.params.childId)
    if (!link) return res.status(403).json({ error: 'Access denied' })
  }

  const ageMonths = ageInMonths(child.dob)
  // Show milestones up to current age + 3 months ahead so teacher can mark upcoming ones
  const relevant = MILESTONES.filter(m => m.age_min <= ageMonths + 3)

  // Fetch what's been marked for this child
  const markedRows = db.prepare('SELECT title, category, marked_at, marked_by FROM milestones WHERE child_id = ?').all(req.params.childId)
  const markedSet = new Map(markedRows.map(r => [`${r.category}::${r.title}`, r]))

  const result = relevant.map(m => {
    const key = `${m.category}::${m.title}`
    const record = markedSet.get(key)
    return {
      ...m,
      age_label: `${m.age_min}–${m.age_max} months`,
      marked: !!record,
      marked_at: record?.marked_at || null,
    }
  })

  res.json({ age_months: ageMonths, milestones: result })
})

// POST /api/milestones/:childId/mark
router.post('/:childId/mark', requireAuth, (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only' })
  const { title, category, age_min, age_max } = req.body
  if (!title || !category) return res.status(400).json({ error: 'title and category required' })

  // Avoid duplicates
  const existing = db.prepare('SELECT id FROM milestones WHERE child_id = ? AND title = ? AND category = ?').get(req.params.childId, title, category)
  if (existing) return res.json({ ok: true })

  db.prepare('INSERT INTO milestones (child_id, title, category, age_range_months, marked_at, marked_by) VALUES (?, ?, ?, ?, datetime("now"), ?)')
    .run(req.params.childId, title, category, `${age_min}-${age_max}`, req.user.id)

  res.json({ ok: true })
})

// POST /api/milestones/:childId/unmark
router.post('/:childId/unmark', requireAuth, (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only' })
  const { title, category } = req.body
  db.prepare('DELETE FROM milestones WHERE child_id = ? AND title = ? AND category = ?').run(req.params.childId, title, category)
  res.json({ ok: true })
})

module.exports = router
