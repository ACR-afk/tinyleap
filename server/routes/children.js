const express = require('express')
const db = require('../db')
const { requireAuth, requireRole } = require('../middleware/auth')

const router = express.Router()

// Get all children (teacher sees all, parent sees only their own)
router.get('/', requireAuth, (req, res) => {
  if (req.user.role === 'teacher') {
    const children = db.prepare("SELECT * FROM children WHERE status = 'active' ORDER BY name").all()
    return res.json(children)
  }
  const children = db.prepare(`
    SELECT c.* FROM children c
    JOIN parent_child pc ON pc.child_id = c.id
    WHERE pc.parent_id = ? AND c.status = 'active'
    ORDER BY c.name
  `).all(req.user.id)
  res.json(children)
})

// Get a single child's full profile with emergency contacts + pickups
router.get('/:id', requireAuth, (req, res) => {
  const child = db.prepare('SELECT * FROM children WHERE id = ?').get(req.params.id)
  if (!child) return res.status(404).json({ error: 'Child not found' })

  // Parents can only view their own child
  if (req.user.role === 'parent') {
    const link = db.prepare('SELECT * FROM parent_child WHERE parent_id = ? AND child_id = ?').get(req.user.id, req.params.id)
    if (!link) return res.status(403).json({ error: 'Access denied' })
  }

  const emergencyContacts = db.prepare('SELECT * FROM emergency_contacts WHERE child_id = ? ORDER BY priority').all(req.params.id)
  const authorizedPickups = db.prepare('SELECT * FROM authorized_pickups WHERE child_id = ?').all(req.params.id)
  const parents = db.prepare(`
    SELECT u.id, u.name, u.email, pc.relationship FROM users u
    JOIN parent_child pc ON pc.parent_id = u.id
    WHERE pc.child_id = ?
  `).all(req.params.id)

  res.json({ ...child, emergencyContacts, authorizedPickups, parents })
})

// Add a child (teacher only)
router.post('/', requireAuth, requireRole('teacher'), (req, res) => {
  const { name, dob, classroom } = req.body
  if (!name || !dob) return res.status(400).json({ error: 'Name and date of birth required' })
  const result = db.prepare('INSERT INTO children (name, dob, classroom) VALUES (?, ?, ?)').run(name, dob, classroom || 'Sunflower Room')
  const child = db.prepare('SELECT * FROM children WHERE id = ?').get(result.lastInsertRowid)
  res.json(child)
})

// Link a parent to a child (teacher only)
router.post('/:childId/link-parent', requireAuth, requireRole('teacher'), (req, res) => {
  const { parentEmail } = req.body
  const parent = db.prepare("SELECT * FROM users WHERE email = ? AND role = 'parent'").get(parentEmail)
  if (!parent) return res.status(404).json({ error: 'Parent not found with that email' })
  db.prepare('INSERT OR IGNORE INTO parent_child (parent_id, child_id) VALUES (?, ?)').run(parent.id, req.params.childId)
  res.json({ message: `${parent.name} linked to child` })
})

module.exports = router
