const router = require('express').Router()
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const db = require('../db')
const { authMiddleware } = require('../middleware/auth')

router.use(authMiddleware)

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp'])

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase()
    if (!ALLOWED_EXT.has(ext)) return cb(new Error('Invalid file extension'))
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter (req, file, cb) {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Only images allowed'))
    cb(null, true)
  }
})

// POST /api/photos — 上传照片（最多9张）
router.post('/', upload.array('photos', 9), (req, res) => {
  const { memory_id } = req.body
  if (!memory_id) {
    req.files?.forEach(f => fs.unlink(f.path, () => {}))
    return res.status(400).json({ error: 'memory_id required' })
  }

  const memory = db.prepare('SELECT id FROM memories WHERE id = ?').get(memory_id)
  if (!memory) {
    req.files.forEach(f => fs.unlink(f.path, () => {}))
    return res.status(404).json({ error: 'Memory not found' })
  }

  const insert = db.prepare('INSERT INTO photos (memory_id, filename) VALUES (?, ?)')
  const insertMany = db.transaction(files => files.map(f => {
    const r = insert.run(memory_id, f.filename)
    return { id: r.lastInsertRowid, memory_id: Number(memory_id), filename: f.filename }
  }))

  const photos = insertMany(req.files)
  res.status(201).json(photos)
})

// DELETE /api/photos/:id — 删除单张照片
router.delete('/:id', (req, res) => {
  const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(req.params.id)
  if (!photo) return res.status(404).json({ error: 'Photo not found' })

  const fp = path.join(__dirname, '..', 'uploads', photo.filename)
  fs.unlink(fp, () => {})
  db.prepare('DELETE FROM photos WHERE id = ?').run(photo.id)
  res.json({ ok: true })
})

router.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File too large (max 10 MB)' })
  if (err.message === 'Only images allowed' || err.message === 'Invalid file extension') {
    return res.status(400).json({ error: err.message })
  }
  next(err)
})

module.exports = router
