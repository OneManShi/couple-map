const router = require('express').Router()
const db = require('../db')
const { authMiddleware } = require('../middleware/auth')

router.use(authMiddleware)

// GET /api/cities/provinces — 所有省份及点亮状态
router.get('/provinces', (req, res) => {
  const rows = db.prepare(`
    SELECT DISTINCT c.province_code, c.province_name,
      CASE WHEN COUNT(m.id) > 0 THEN 1 ELSE 0 END AS visited,
      COUNT(DISTINCT CASE WHEN m.id IS NOT NULL THEN c.id END) AS visited_cities,
      COUNT(DISTINCT c.id) AS total_cities
    FROM cities c
    LEFT JOIN memories m ON m.city_id = c.id
    GROUP BY c.province_code
    ORDER BY c.province_code
  `).all()
  res.json(rows)
})

// GET /api/cities/provinces/:code — 某省所有城市及点亮状态
router.get('/provinces/:code', (req, res) => {
  const rows = db.prepare(`
    SELECT c.*,
      CASE WHEN COUNT(m.id) > 0 THEN 1 ELSE 0 END AS visited,
      COUNT(m.id) AS memory_count
    FROM cities c
    LEFT JOIN memories m ON m.city_id = c.id
    WHERE c.province_code = ?
    GROUP BY c.id
    ORDER BY c.city_name
  `).all(req.params.code)
  res.json(rows)
})

// GET /api/cities/:id/memories — 某城市所有回忆（含照片）
router.get('/:id/memories', (req, res) => {
  const memories = db.prepare(`
    SELECT m.* FROM memories m WHERE m.city_id = ? ORDER BY m.date DESC
  `).all(req.params.id)

  const getPhotos = db.prepare('SELECT * FROM photos WHERE memory_id = ? ORDER BY created_at')
  const result = memories.map(m => ({
    ...m,
    photos: getPhotos.all(m.id)
  }))
  res.json(result)
})

module.exports = router
