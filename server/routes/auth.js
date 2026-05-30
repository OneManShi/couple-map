const router = require('express').Router()
const bcrypt = require('bcryptjs')
const db = require('../db')
const { signToken } = require('../middleware/auth')

// 首次启动时若 config 为空，提供初始化接口
router.post('/init', (req, res) => {
  const existing = db.prepare('SELECT id FROM config WHERE id = 1').get()
  if (existing) return res.status(400).json({ error: 'Already initialized' })

  const { password, anniversary_date, person1_name, person2_name } = req.body
  if (!password || !anniversary_date) {
    return res.status(400).json({ error: 'password and anniversary_date required' })
  }
  if (isNaN(Date.parse(anniversary_date))) {
    return res.status(400).json({ error: 'anniversary_date must be a valid date (YYYY-MM-DD)' })
  }
  const hash = bcrypt.hashSync(String(password), 10)
  db.prepare(
    'INSERT INTO config (id, password_hash, anniversary_date, person1_name, person2_name) VALUES (1, ?, ?, ?, ?)'
  ).run(hash, anniversary_date, person1_name || '我', person2_name || '你')

  res.json({ token: signToken() })
})

router.post('/login', (req, res) => {
  const config = db.prepare('SELECT * FROM config WHERE id = 1').get()
  if (!config) return res.status(400).json({ error: 'Not initialized' })

  const { password } = req.body
  if (!password) return res.status(400).json({ error: 'password required' })

  const ok = bcrypt.compareSync(String(password), config.password_hash)
  if (!ok) return res.status(401).json({ error: 'Wrong password' })

  res.json({ token: signToken() })
})

module.exports = router
