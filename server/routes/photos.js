const express = require('express')
const multer = require('multer')
const path = require('path')
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Images only'))
    cb(null, true)
  }
})

const router = express.Router()

// GET /api/photos — teacher gets ALL classroom photos with child name, grouped for gallery
router.get('/', requireAuth, (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only' })
  const photos = db.prepare(`
    SELECT p.*, c.name as child_name
    FROM photos p
    JOIN children c ON c.id = p.child_id
    ORDER BY p.created_at DESC
  `).all()
  res.json(photos)
})

router.get('/:childId', requireAuth, (req, res) => {
  if (req.user.role === 'parent') {
    const link = db.prepare('SELECT * FROM parent_child WHERE parent_id = ? AND child_id = ?').get(req.user.id, req.params.childId)
    if (!link) return res.status(403).json({ error: 'Access denied' })
  }
  const photos = db.prepare('SELECT * FROM photos WHERE child_id = ? ORDER BY created_at DESC').all(req.params.childId)
  res.json(photos)
})

router.post('/:childId', requireAuth, upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' })
  const result = db.prepare('INSERT INTO photos (child_id, filename, uploaded_by) VALUES (?, ?, ?)').run(req.params.childId, req.file.filename, req.user.id)
  res.json({ id: result.lastInsertRowid, filename: req.file.filename, url: `/uploads/${req.file.filename}` })
})

module.exports = router
