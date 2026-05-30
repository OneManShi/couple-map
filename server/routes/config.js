const router = require('express').Router()
const bcrypt = require('bcryptjs')
const db = require('../db')
const { authMiddleware } = require('../middleware/auth')

// GET /api/config/status — 公开，前端判断是否已初始化
router.get('/status', (req, res) => {
  const config = db.prepare('SELECT id FROM config WHERE id = 1').get()
  res.json({ initialized: !!config })
})

router.use(authMiddleware)

// GET /api/config — 返回配置（不含密码哈希）
router.get('/', (req, res) => {
  const config = db.prepare(
    'SELECT anniversary_date, person1_name, person2_name FROM config WHERE id = 1'
  ).get()
  res.json(config || {})
})

// PUT /api/config — 更新配置
router.put('/', (req, res) => {
  const { anniversary_date, person1_name, person2_name, password } = req.body
  const config = db.prepare('SELECT * FROM config WHERE id = 1').get()
  if (!config) return res.status(400).json({ error: 'Not initialized' })

  const hash = password ? bcrypt.hashSync(String(password), 10) : config.password_hash
  db.prepare(
    'UPDATE config SET anniversary_date=?, person1_name=?, person2_name=?, password_hash=? WHERE id=1'
  ).run(
    anniversary_date || config.anniversary_date,
    person1_name || config.person1_name,
    person2_name || config.person2_name,
    hash
  )
  res.json({ ok: true })
})

// GET /api/config/stats — 统计 + 随机回忆
router.get('/stats', (req, res) => {
  const config = db.prepare(
    'SELECT anniversary_date, person1_name, person2_name FROM config WHERE id = 1'
  ).get()

  const visitedProvinces = db.prepare(
    'SELECT COUNT(DISTINCT c.province_code) as cnt FROM cities c JOIN memories m ON m.city_id = c.id'
  ).get().cnt

  const visitedCities = db.prepare(
    'SELECT COUNT(DISTINCT city_id) as cnt FROM memories'
  ).get().cnt

  const totalMemories = db.prepare('SELECT COUNT(*) as cnt FROM memories').get().cnt

  const randomMemory = db.prepare(`
    SELECT m.*, c.city_name, c.province_name,
      (SELECT filename FROM photos WHERE memory_id = m.id LIMIT 1) as cover_photo
    FROM memories m JOIN cities c ON c.id = m.city_id
    ORDER BY RANDOM() LIMIT 1
  `).get()

  const today = new Date()
  const anniversary = config ? new Date(config.anniversary_date) : today
  const daysTogether = Math.floor((today - anniversary) / 86400000)

  res.json({
    config,
    days_together: daysTogether,
    visited_provinces: visitedProvinces,
    visited_cities: visitedCities,
    total_memories: totalMemories,
    random_memory: randomMemory || null
  })
})

module.exports = router
