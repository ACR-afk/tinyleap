const express = require('express')
const crypto = require('crypto')
const db = require('../db')
const { requireAuth, requireRole } = require('../middleware/auth')

const router = express.Router()

// Teacher creates an invite for a parent
router.post('/', requireAuth, requireRole('teacher'), (req, res) => {
  const { parent_email } = req.body
  if (!parent_email) return res.status(400).json({ error: 'Parent email required' })

  const token = crypto.randomBytes(24).toString('hex')
  db.prepare('INSERT INTO invite_tokens (token, parent_email, created_by) VALUES (?, ?, ?)').run(token, parent_email, req.user.id)

  res.json({ token, link: `http://localhost:5173/register/${token}` })
})

// Check if an invite token is valid (called by parent when they open the link)
router.get('/:token', (req, res) => {
  const invite = db.prepare('SELECT * FROM invite_tokens WHERE token = ?').get(req.params.token)
  if (!invite) return res.status(404).json({ error: 'Invite not found' })
  if (invite.used_at) return res.status(400).json({ error: 'This invite has already been used' })
  res.json({ email: invite.parent_email })
})

// Get all invites (teacher only)
router.get('/', requireAuth, requireRole('teacher'), (req, res) => {
  const invites = db.prepare(`
    SELECT it.*, u.name as creator_name
    FROM invite_tokens it
    LEFT JOIN users u ON u.id = it.created_by
    ORDER BY it.created_at DESC
  `).all()
  res.json(invites)
})

module.exports = router
