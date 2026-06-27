const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// GET /api/users/teacher — returns the first teacher (for parent to message)
router.get('/teacher', requireAuth, (req, res) => {
  const teacher = db.prepare(`SELECT id, name, email FROM users WHERE role = 'teacher' LIMIT 1`).get()
  if (!teacher) return res.status(404).json({ error: 'No teacher found' })
  res.json(teacher)
})

module.exports = router
