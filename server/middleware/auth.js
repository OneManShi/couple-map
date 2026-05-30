const jwt = require('jsonwebtoken')

const SECRET = process.env.JWT_SECRET || 'couple-map-secret-change-in-prod'

function authMiddleware (req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  const token = header.slice(7)
  try {
    req.user = jwt.verify(token, SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}

function signToken () {
  return jwt.sign({ role: 'user' }, SECRET, { expiresIn: '30d' })
}

module.exports = { authMiddleware, signToken, SECRET }
