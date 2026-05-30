const router = require('express').Router()
const db = require('../db')
const { authMiddleware } = require('../middleware/auth')

router.use(authMiddleware)

// POST /api/memories — 创建回忆
router.post('/', (req, res) => {
  const { city_id, date, content } = req.body
  if (!city_id || !date) return res.status(400).json({ error: 'city_id and date required' })

  const city = db.prepare('SELECT id FROM cities WHERE id = ?').get(city_id)
  if (!city) return res.status(404).json({ error: 'City not found' })

  const result = db.prepare(
    'INSERT INTO memories (city_id, date, content) VALUES (?, ?, ?)'
  ).run(city_id, date, content || '')

  const memory = db.prepare('SELECT * FROM memories WHERE id = ?').get(result.lastInsertRowid)
  res.status(201).json(memory)
})

// PUT /api/memories/:id — 编辑回忆
router.put('/:id', (req, res) => {
  const { date, content } = req.body
  const memory = db.prepare('SELECT * FROM memories WHERE id = ?').get(req.params.id)
  if (!memory) return res.status(404).json({ error: 'Memory not found' })

  db.prepare(
    "UPDATE memories SET date = ?, content = ?, updated_at = datetime('now','localtime') WHERE id = ?"
  ).run(date ?? memory.date, content ?? memory.content, memory.id)

  res.json(db.prepare('SELECT * FROM memories WHERE id = ?').get(memory.id))
})

// DELETE /api/memories/:id — 删除回忆（级联删除照片记录，文件由 photos 路由清理）
router.delete('/:id', (req, res) => {
  const memory = db.prepare('SELECT * FROM memories WHERE id = ?').get(req.params.id)
  if (!memory) return res.status(404).json({ error: 'Memory not found' })

  // 先获取关联照片文件名，删除文件
  const photos = db.prepare('SELECT filename FROM photos WHERE memory_id = ?').all(memory.id)
  const fs = require('fs')
  const path = require('path')
  for (const p of photos) {
    const fp = path.join(__dirname, '..', 'uploads', p.filename)
    fs.unlink(fp, () => {})
  }

  db.prepare('DELETE FROM memories WHERE id = ?').run(memory.id)
  res.json({ ok: true })
})

// GET /api/memories — 所有回忆时间轴（含城市信息和封面照片）
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT m.*, c.city_name, c.province_name, c.province_code,
      (SELECT filename FROM photos WHERE memory_id = m.id ORDER BY created_at LIMIT 1) AS cover_photo
    FROM memories m
    JOIN cities c ON c.id = m.city_id
    ORDER BY m.date DESC, m.created_at DESC
  `).all()
  res.json(rows)
})

module.exports = router
