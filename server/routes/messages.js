const express = require('express')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// GET /api/messages/conversations — teacher inbox: one row per child, latest message + unread count
router.get('/conversations', requireAuth, (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only' })

  const convos = db.prepare(`
    SELECT
      m.child_id,
      c.name AS child_name,
      u.id   AS parent_id,
      u.name AS parent_name,
      MAX(m.created_at) AS last_message_at,
      (SELECT body FROM messages WHERE child_id = m.child_id ORDER BY created_at DESC LIMIT 1) AS last_body,
      SUM(CASE WHEN m.recipient_id = ? AND m.read_at IS NULL THEN 1 ELSE 0 END) AS unread_count
    FROM messages m
    JOIN children c ON c.id = m.child_id
    LEFT JOIN parent_child pc ON pc.child_id = m.child_id
    LEFT JOIN users u ON u.id = pc.parent_id
    WHERE m.sender_id = ? OR m.recipient_id = ?
    GROUP BY m.child_id
    ORDER BY last_message_at DESC
  `).all(req.user.id, req.user.id, req.user.id)

  res.json(convos)
})

// GET /api/messages/unread/count — unread count for logged-in user
router.get('/unread/count', requireAuth, (req, res) => {
  const row = db.prepare('SELECT COUNT(*) as count FROM messages WHERE recipient_id = ? AND read_at IS NULL').get(req.user.id)
  res.json({ count: row.count })
})

// GET /api/messages/:childId — conversation about a child, marks received messages read
router.get('/:childId', requireAuth, (req, res) => {
  const messages = db.prepare(`
    SELECT m.*, u.name as sender_name FROM messages m
    JOIN users u ON u.id = m.sender_id
    WHERE m.child_id = ?
    ORDER BY m.created_at ASC
  `).all(req.params.childId)

  db.prepare(`UPDATE messages SET read_at = datetime('now') WHERE child_id = ? AND recipient_id = ? AND read_at IS NULL`).run(req.params.childId, req.user.id)

  res.json(messages)
})

// POST /api/messages/:childId — send a message about a child
router.post('/:childId', requireAuth, (req, res) => {
  const { recipient_id, body } = req.body
  if (!recipient_id || !body) return res.status(400).json({ error: 'recipient_id and body required' })

  const result = db.prepare('INSERT INTO messages (sender_id, recipient_id, child_id, body) VALUES (?, ?, ?, ?)').run(req.user.id, recipient_id, req.params.childId, body)
  const message = db.prepare('SELECT m.*, u.name as sender_name FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = ?').get(result.lastInsertRowid)
  res.json(message)
})

module.exports = router
