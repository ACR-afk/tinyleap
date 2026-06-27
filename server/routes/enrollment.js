const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const db = require('../db')
const { JWT_SECRET, requireAuth, requireRole } = require('../middleware/auth')

const router = express.Router()

// Parent registers + submits child profile using an invite token
router.post('/register', (req, res) => {
  const {
    token,
    // Parent account
    parent_name, password,
    // Child basic info
    child_name, child_nickname, dob, gender, start_date,
    // Health
    allergies, medical_conditions, medications,
    pediatrician_name, pediatrician_phone, immunization_status,
    // Consents
    photo_consent, medical_treatment_consent,
    // Emergency contacts array
    emergency_contacts,
    // Authorized pickups array
    authorized_pickups,
  } = req.body

  if (!token || !parent_name || !password || !child_name || !dob) {
    return res.status(400).json({ error: 'Token, parent name, password, child name and DOB are required' })
  }

  // Validate invite token
  const invite = db.prepare('SELECT * FROM invite_tokens WHERE token = ? AND used_at IS NULL').get(token)
  if (!invite) return res.status(400).json({ error: 'Invalid or already used invite link' })

  const registerParent = db.transaction(() => {
    // Create parent account
    const hash = bcrypt.hashSync(password, 10)
    const parentResult = db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    ).run(parent_name, invite.parent_email, hash, 'parent')
    const parentId = parentResult.lastInsertRowid

    // Create child profile (status: pending — needs teacher approval)
    const childResult = db.prepare(`
      INSERT INTO children (
        name, nickname, dob, gender, start_date,
        allergies, medical_conditions, medications,
        pediatrician_name, pediatrician_phone, immunization_status,
        photo_consent, medical_treatment_consent,
        status, submitted_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `).run(
      child_name, child_nickname || null, dob, gender || null, start_date || null,
      allergies || null, medical_conditions || null, medications || null,
      pediatrician_name || null, pediatrician_phone || null, immunization_status || 'up_to_date',
      photo_consent ? 1 : 0, medical_treatment_consent ? 1 : 0,
      parentId
    )
    const childId = childResult.lastInsertRowid

    // Link parent to child
    db.prepare('INSERT INTO parent_child (parent_id, child_id, relationship) VALUES (?, ?, ?)').run(parentId, childId, 'parent')

    // Save emergency contacts
    if (Array.isArray(emergency_contacts)) {
      const ecStmt = db.prepare('INSERT INTO emergency_contacts (child_id, name, relationship, phone, priority) VALUES (?, ?, ?, ?, ?)')
      emergency_contacts.forEach((ec, i) => ecStmt.run(childId, ec.name, ec.relationship, ec.phone, i + 1))
    }

    // Save authorized pickups
    if (Array.isArray(authorized_pickups)) {
      const apStmt = db.prepare('INSERT INTO authorized_pickups (child_id, name, relationship, phone) VALUES (?, ?, ?, ?)')
      authorized_pickups.forEach(ap => apStmt.run(childId, ap.name, ap.relationship, ap.phone))
    }

    // Mark invite as used
    db.prepare("UPDATE invite_tokens SET used_at = datetime('now') WHERE token = ?").run(token)

    return { parentId, childId, email: invite.parent_email }
  })

  try {
    const { parentId, childId, email } = registerParent()
    const jwtToken = jwt.sign({ id: parentId, name: parent_name, email, role: 'parent' }, JWT_SECRET, { expiresIn: '7d' })
    res.json({
      token: jwtToken,
      user: { id: parentId, name: parent_name, email, role: 'parent' },
      child_id: childId,
      message: 'Profile submitted! Waiting for teacher approval.'
    })
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'An account with this email already exists' })
    res.status(500).json({ error: e.message })
  }
})

// Teacher approves a pending child
router.post('/approve/:childId', requireAuth, requireRole('teacher'), (req, res) => {
  const child = db.prepare('SELECT * FROM children WHERE id = ? AND status = ?').get(req.params.childId, 'pending')
  if (!child) return res.status(404).json({ error: 'Pending child not found' })

  db.prepare("UPDATE children SET status = 'active', approved_by = ?, approved_at = datetime('now') WHERE id = ?").run(req.user.id, req.params.childId)
  res.json({ message: 'Child approved and added to classroom' })
})

// Teacher gets all pending profiles
router.get('/pending', requireAuth, requireRole('teacher'), (req, res) => {
  const pending = db.prepare(`
    SELECT c.*, u.name as parent_name, u.email as parent_email
    FROM children c
    LEFT JOIN parent_child pc ON pc.child_id = c.id
    LEFT JOIN users u ON u.id = pc.parent_id
    WHERE c.status = 'pending'
    ORDER BY c.created_at DESC
  `).all()
  res.json(pending)
})

module.exports = router
