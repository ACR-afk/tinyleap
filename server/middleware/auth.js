const jwt = require('jsonwebtoken')

const JWT_SECRET = process.env.JWT_SECRET || 'tinyleap-dev-secret'

function requireAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ error: 'No token' })

  const token = header.replace('Bearer ', '')
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) return res.status(403).json({ error: 'Forbidden' })
    next()
  }
}

module.exports = { requireAuth, requireRole, JWT_SECRET }
