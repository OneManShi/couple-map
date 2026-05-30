# 情侣足迹地图 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个部署在 2G VPS 上的情侣足迹地图网页，支持中国省份/城市两级地图点亮、回忆文字与照片记录、4位密码保护。

**Architecture:** Vue 3 SPA + Express 后端，Express 同时服务静态文件和 REST API。SQLite 存储数据，照片存服务器本地 uploads/ 目录。JWT 鉴权，bcrypt 密码哈希。

**Tech Stack:** Vue 3, Vite, ECharts, Pinia, Vue Router 4, Express, better-sqlite3, bcryptjs, jsonwebtoken, multer

---

## 文件结构

```
web/
├── package.json                    # 根：scripts 同时启动 client dev + server
├── .gitignore
├── client/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.js
│       ├── App.vue
│       ├── api/
│       │   └── index.js            # axios 实例 + 拦截器
│       ├── router/
│       │   └── index.js            # 路由 + 登录守卫
│       ├── stores/
│       │   ├── auth.js             # JWT / 登录状态
│       │   └── map.js              # 省份/城市/回忆数据
│       ├── views/
│       │   ├── LoginView.vue
│       │   ├── MapView.vue         # 全国地图主页
│       │   ├── ProvinceView.vue    # 省份地图
│       │   ├── MemoryListView.vue  # 回忆时间轴
│       │   └── SettingsView.vue
│       └── components/
│           ├── SideNav.vue
│           ├── ChinaMap.vue        # ECharts 全国地图
│           ├── ProvinceMap.vue     # ECharts 省份地图
│           ├── CityPanel.vue       # 城市回忆侧面板
│           ├── MemoryCard.vue      # 单条回忆
│           ├── MemoryForm.vue      # 添加/编辑表单
│           └── PhotoUpload.vue     # 照片上传
├── server/
│   ├── package.json
│   ├── index.js                    # Express 入口
│   ├── middleware/
│   │   └── auth.js                 # JWT 验证中间件
│   ├── routes/
│   │   ├── auth.js                 # POST /api/login
│   │   ├── cities.js               # 省份/城市查询
│   │   ├── memories.js             # 回忆 CRUD
│   │   ├── photos.js               # 照片上传/删除
│   │   └── config.js               # 设置 + 统计
│   ├── db/
│   │   ├── index.js                # better-sqlite3 单例
│   │   ├── schema.sql
│   │   └── seed.js                 # 预置全国城市
│   └── uploads/                    # 上传照片（gitignore）
└── docs/
    └── superpowers/
        ├── specs/2026-05-30-couple-map-design.md
        └── plans/2026-05-30-couple-map.md
```

---

## Task 1: 项目脚手架

**Files:**
- Create: `web/package.json`
- Create: `web/.gitignore`
- Create: `web/server/package.json`
- Create: `web/client/package.json`
- Create: `web/client/vite.config.js`
- Create: `web/client/index.html`

- [ ] **Step 1: 初始化根 package.json**

```json
{
  "name": "couple-map",
  "version": "1.0.0",
  "scripts": {
    "dev": "concurrently \"npm run dev:server\" \"npm run dev:client\"",
    "dev:server": "cd server && node --watch index.js",
    "dev:client": "cd client && npm run dev",
    "build": "cd client && npm run build",
    "start": "cd server && node index.js"
  },
  "devDependencies": {
    "concurrently": "^8.2.2"
  }
}
```

- [ ] **Step 2: 创建 .gitignore**

```
node_modules/
client/dist/
server/uploads/
server/db/data.db
.env
```

- [ ] **Step 3: 初始化 server/package.json**

在 `web/server/` 目录运行：
```bash
cd web/server
npm init -y
npm install express better-sqlite3 bcryptjs jsonwebtoken multer cors
npm install --save-dev nodemon
```

- [ ] **Step 4: 初始化 client/package.json**

```bash
cd web/client
npm create vite@latest . -- --template vue
npm install
npm install axios pinia vue-router@4 echarts
```

- [ ] **Step 5: 配置 vite.config.js（代理 API 到 server）**

```js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000'
    }
  },
  build: {
    outDir: '../server/public'
  }
})
```

- [ ] **Step 6: 安装根依赖并验证**

```bash
cd web
npm install
```

- [ ] **Step 7: Commit**

```bash
git init
git add .
git commit -m "chore: project scaffold - Vue3 + Express + SQLite"
```

---

## Task 2: 数据库 Schema 与连接

**Files:**
- Create: `web/server/db/schema.sql`
- Create: `web/server/db/index.js`

- [ ] **Step 1: 写 schema.sql**

```sql
CREATE TABLE IF NOT EXISTS config (
  id               INTEGER PRIMARY KEY DEFAULT 1,
  password_hash    TEXT NOT NULL,
  anniversary_date TEXT NOT NULL,
  person1_name     TEXT NOT NULL DEFAULT '我',
  person2_name     TEXT NOT NULL DEFAULT '你'
);

CREATE TABLE IF NOT EXISTS cities (
  id            INTEGER PRIMARY KEY,
  province_code TEXT NOT NULL,
  province_name TEXT NOT NULL,
  city_name     TEXT NOT NULL,
  pinyin        TEXT,
  longitude     REAL,
  latitude      REAL
);

CREATE TABLE IF NOT EXISTS memories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  city_id    INTEGER NOT NULL REFERENCES cities(id),
  date       TEXT NOT NULL,
  content    TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS photos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  memory_id  INTEGER NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  filename   TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_memories_city_id ON memories(city_id);
CREATE INDEX IF NOT EXISTS idx_photos_memory_id ON photos(memory_id);
CREATE INDEX IF NOT EXISTS idx_cities_province_code ON cities(province_code);
```

- [ ] **Step 2: 写 db/index.js**

```js
const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')

const DB_PATH = path.join(__dirname, 'data.db')
const SCHEMA_PATH = path.join(__dirname, 'schema.sql')

const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

const schema = fs.readFileSync(SCHEMA_PATH, 'utf8')
db.exec(schema)

module.exports = db
```

- [ ] **Step 3: 验证数据库能正常初始化**

```bash
cd web/server
node -e "const db = require('./db'); console.log(db.prepare('SELECT name FROM sqlite_master WHERE type=?').all('table').map(r=>r.name))"
```

预期输出：`[ 'config', 'cities', 'memories', 'photos' ]`

- [ ] **Step 4: Commit**

```bash
git add server/db/
git commit -m "feat: SQLite schema and db connection"
```

---

## Task 3: 城市种子数据

**Files:**
- Create: `web/server/db/seed.js`

- [ ] **Step 1: 安装城市数据依赖**

```bash
cd web/server
npm install province-city-china
```

- [ ] **Step 2: 写 seed.js**

```js
const db = require('./index')

const { provinces } = require('province-city-china/data')

// 省份代码映射到 ECharts 地图名称
const PROVINCE_MAP = {
  '110000': '北京', '120000': '天津', '130000': '河北', '140000': '山西',
  '150000': '内蒙古', '210000': '辽宁', '220000': '吉林', '230000': '黑龙江',
  '310000': '上海', '320000': '江苏', '330000': '浙江', '340000': '安徽',
  '350000': '福建', '360000': '江西', '370000': '山东', '410000': '河南',
  '420000': '湖北', '430000': '湖南', '440000': '广东', '450000': '广西',
  '460000': '海南', '500000': '重庆', '510000': '四川', '520000': '贵州',
  '530000': '云南', '540000': '西藏', '610000': '陕西', '620000': '甘肃',
  '630000': '青海', '640000': '宁夏', '650000': '新疆',
  '710000': '台湾', '810000': '香港', '820000': '澳门'
}

function seed () {
  const existing = db.prepare('SELECT COUNT(*) as cnt FROM cities').get()
  if (existing.cnt > 0) {
    console.log('Cities already seeded, skipping.')
    return
  }

  const insert = db.prepare(
    'INSERT INTO cities (province_code, province_name, city_name, pinyin) VALUES (?, ?, ?, ?)'
  )

  const insertMany = db.transaction((rows) => {
    for (const row of rows) insert.run(row.province_code, row.province_name, row.city_name, row.pinyin)
  })

  const rows = []
  for (const province of provinces) {
    const provCode = province.code
    const provName = PROVINCE_MAP[provCode] || province.name
    if (!province.children) continue
    for (const city of province.children) {
      rows.push({
        province_code: provCode,
        province_name: provName,
        city_name: city.name,
        pinyin: city.pinyin || ''
      })
    }
  }

  insertMany(rows)
  console.log(`Seeded ${rows.length} cities.`)
}

module.exports = seed
```

- [ ] **Step 3: 验证种子数据**

```bash
cd web/server
node -e "require('./db/seed')()"
node -e "const db=require('./db'); console.log(db.prepare('SELECT COUNT(*) as c FROM cities').get())"
```

预期输出：`{ c: 300 }` （约 300+ 条）

- [ ] **Step 4: Commit**

```bash
git add server/db/seed.js
git commit -m "feat: seed China cities data"
```

---

## Task 4: Express 服务器入口

**Files:**
- Create: `web/server/index.js`

- [ ] **Step 1: 写 server/index.js**

```js
const express = require('express')
const path = require('path')
const cors = require('cors')
const db = require('./db')
const seed = require('./db/seed')

// 初始化种子数据
seed()

const app = express()
app.use(cors())
app.use(express.json())

// 静态文件：上传的照片
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// API 路由
app.use('/api/auth', require('./routes/auth'))
app.use('/api/cities', require('./routes/cities'))
app.use('/api/memories', require('./routes/memories'))
app.use('/api/photos', require('./routes/photos'))
app.use('/api/config', require('./routes/config'))

// 生产环境：服务 Vue 构建产物
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'public')))
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'))
  })
}

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
```

- [ ] **Step 2: 创建 uploads 目录**

```bash
mkdir -p web/server/uploads
touch web/server/uploads/.gitkeep
```

- [ ] **Step 3: 创建占位路由文件（确保 require 不报错）**

```bash
# 各路由文件先用空 Express Router 占位
for f in auth cities memories photos config; do
  echo "const router = require('express').Router()
module.exports = router" > web/server/routes/$f.js
done
```

- [ ] **Step 4: 启动验证**

```bash
cd web/server && node index.js
```

预期输出：`Server running on http://localhost:3000`

访问 `http://localhost:3000/api/cities` 返回 `[]` 或空 JSON，不报错。

- [ ] **Step 5: Commit**

```bash
git add server/
git commit -m "feat: Express server entry with route stubs"
```

---

## Task 5: 鉴权 — 初始化密码 + 登录 API

**Files:**
- Create: `web/server/middleware/auth.js`
- Modify: `web/server/routes/auth.js`

- [ ] **Step 1: 写 JWT 中间件 middleware/auth.js**

```js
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
```

- [ ] **Step 2: 写 routes/auth.js**

```js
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
```

- [ ] **Step 3: 测试初始化和登录**

```bash
# 初始化密码为 0623，纪念日 2025-06-23
curl -s -X POST http://localhost:3000/api/auth/init \
  -H "Content-Type: application/json" \
  -d '{"password":"0623","anniversary_date":"2025-06-23","person1_name":"小明","person2_name":"小红"}' | jq .
# 预期：{ "token": "eyJ..." }

# 用正确密码登录
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"password":"0623"}' | jq .
# 预期：{ "token": "eyJ..." }

# 用错误密码登录
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"password":"9999"}' | jq .
# 预期：{ "error": "Wrong password" }
```

- [ ] **Step 4: Commit**

```bash
git add server/middleware/ server/routes/auth.js
git commit -m "feat: auth init + login API with bcrypt + JWT"
```

---

## Task 6: 省份与城市 API

**Files:**
- Modify: `web/server/routes/cities.js`

- [ ] **Step 1: 写 routes/cities.js**

```js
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
```

- [ ] **Step 2: 测试（需要有效 TOKEN）**

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"password":"0623"}' | jq -r .token)

# 获取省份列表
curl -s http://localhost:3000/api/cities/provinces \
  -H "Authorization: Bearer $TOKEN" | jq '.[0:3]'
# 预期：返回省份数组，每项含 province_code, province_name, visited(0), visited_cities, total_cities

# 获取山东省城市（山东 code: 370000）
curl -s http://localhost:3000/api/cities/provinces/370000 \
  -H "Authorization: Bearer $TOKEN" | jq '.[0:3]'
# 预期：返回山东城市列表
```

- [ ] **Step 3: Commit**

```bash
git add server/routes/cities.js
git commit -m "feat: provinces and cities API"
```

---

## Task 7: 回忆 CRUD API

**Files:**
- Modify: `web/server/routes/memories.js`

- [ ] **Step 1: 写 routes/memories.js**

```js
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
```

- [ ] **Step 2: 测试**

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" -d '{"password":"0623"}' | jq -r .token)

# 找到青岛的 city_id
QINGDAO_ID=$(curl -s "http://localhost:3000/api/cities/provinces/370000" \
  -H "Authorization: Bearer $TOKEN" | jq '[.[] | select(.city_name=="青岛")][0].id')

# 创建回忆
curl -s -X POST http://localhost:3000/api/memories \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"city_id\":$QINGDAO_ID,\"date\":\"2026-02-11\",\"content\":\"我们去了青岛\"}" | jq .
# 预期：返回新建 memory 对象

# 获取时间轴
curl -s http://localhost:3000/api/memories \
  -H "Authorization: Bearer $TOKEN" | jq '.[0]'
# 预期：含 city_name: "青岛", cover_photo: null
```

- [ ] **Step 3: Commit**

```bash
git add server/routes/memories.js
git commit -m "feat: memories CRUD API"
```

---

## Task 8: 照片上传 API

**Files:**
- Modify: `web/server/routes/photos.js`

- [ ] **Step 1: 写 routes/photos.js**

```js
const router = require('express').Router()
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const db = require('../db')
const { authMiddleware } = require('../middleware/auth')

router.use(authMiddleware)

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename (req, file, cb) {
    const ext = path.extname(file.originalname)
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
  if (!memory_id) return res.status(400).json({ error: 'memory_id required' })

  const memory = db.prepare('SELECT id FROM memories WHERE id = ?').get(memory_id)
  if (!memory) {
    req.files.forEach(f => fs.unlink(f.path, () => {}))
    return res.status(404).json({ error: 'Memory not found' })
  }

  const insert = db.prepare('INSERT INTO photos (memory_id, filename) VALUES (?, ?)')
  const insertMany = db.transaction(files => files.map(f => {
    const r = insert.run(memory_id, f.filename)
    return { id: r.lastInsertRowid, memory_id, filename: f.filename }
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

module.exports = router
```

- [ ] **Step 2: 测试上传**

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" -d '{"password":"0623"}' | jq -r .token)

MEMORY_ID=1  # 使用 Task 7 中创建的 memory id

# 上传一张测试图片（用任意图片替换 test.jpg）
curl -s -X POST http://localhost:3000/api/photos \
  -H "Authorization: Bearer $TOKEN" \
  -F "memory_id=$MEMORY_ID" \
  -F "photos=@/path/to/test.jpg" | jq .
# 预期：[{ "id": 1, "memory_id": 1, "filename": "..." }]

# 验证文件存在
ls web/server/uploads/
```

- [ ] **Step 3: Commit**

```bash
git add server/routes/photos.js
git commit -m "feat: photo upload API with multer"
```

---

## Task 9: Config & Stats API

**Files:**
- Modify: `web/server/routes/config.js`

- [ ] **Step 1: 写 routes/config.js**

```js
const router = require('express').Router()
const bcrypt = require('bcryptjs')
const db = require('../db')
const { authMiddleware } = require('../middleware/auth')

// GET /api/config — 公开，前端判断是否已初始化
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
```

- [ ] **Step 2: 测试**

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" -d '{"password":"0623"}' | jq -r .token)

curl -s http://localhost:3000/api/config/status | jq .
# 预期：{ "initialized": true }

curl -s http://localhost:3000/api/config/stats \
  -H "Authorization: Bearer $TOKEN" | jq .
# 预期：含 days_together, visited_provinces, visited_cities, total_memories
```

- [ ] **Step 3: Commit**

```bash
git add server/routes/config.js
git commit -m "feat: config and stats API"
```

---

## Task 10: Vue 前端基础架构

**Files:**
- Modify: `web/client/src/main.js`
- Create: `web/client/src/api/index.js`
- Create: `web/client/src/router/index.js`
- Create: `web/client/src/stores/auth.js`
- Modify: `web/client/src/App.vue`

- [ ] **Step 1: 写 api/index.js（axios 实例 + 拦截器）**

```js
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/'
    }
    return Promise.reject(err)
  }
)

export default api
```

- [ ] **Step 2: 写 stores/auth.js**

```js
import { defineStore } from 'pinia'
import api from '../api'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    initialized: null  // null=unknown, true/false
  }),
  getters: {
    isLoggedIn: s => !!s.token
  },
  actions: {
    async checkInitialized () {
      const res = await api.get('/config/status')
      this.initialized = res.data.initialized
      return this.initialized
    },
    async login (password) {
      const res = await api.post('/auth/login', { password })
      this.token = res.data.token
      localStorage.setItem('token', this.token)
    },
    async init (payload) {
      const res = await api.post('/auth/init', payload)
      this.token = res.data.token
      this.initialized = true
      localStorage.setItem('token', this.token)
    },
    logout () {
      this.token = null
      localStorage.removeItem('token')
    }
  }
})
```

- [ ] **Step 3: 写 router/index.js**

```js
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  { path: '/', component: () => import('../views/LoginView.vue'), meta: { public: true } },
  { path: '/map', component: () => import('../views/MapView.vue') },
  { path: '/map/:code', component: () => import('../views/ProvinceView.vue') },
  { path: '/memories', component: () => import('../views/MemoryListView.vue') },
  { path: '/settings', component: () => import('../views/SettingsView.vue') }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!to.meta.public && !auth.isLoggedIn) return '/'
})

export default router
```

- [ ] **Step 4: 写 main.js**

```js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
```

- [ ] **Step 5: 写 App.vue**

```vue
<template>
  <router-view />
</template>

<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif; background: #fafafa; }
</style>
```

- [ ] **Step 6: 启动前端验证**

```bash
cd web/client && npm run dev
```

访问 `http://localhost:5173`，应跳转到 `/`（LoginView 空组件），不报错。

- [ ] **Step 7: Commit**

```bash
git add client/src/
git commit -m "feat: Vue3 base — router, auth store, axios client"
```

---

## Task 11: 登录页

**Files:**
- Create: `web/client/src/views/LoginView.vue`

- [ ] **Step 1: 写 LoginView.vue**

```vue
<template>
  <div class="login-bg">
    <div class="login-card">
      <div class="header">
        <span class="heart">♥</span>
        <div>
          <div class="title">输入<span class="pink">纪念日</span></div>
          <div class="subtitle">一扇只给我们的地图门，密码藏在开始的那天。</div>
        </div>
      </div>

      <!-- 初始化模式 -->
      <template v-if="auth.initialized === false">
        <div class="init-form">
          <input v-model="anniversaryDate" type="date" class="input-field" placeholder="纪念日" />
          <input v-model="person1" class="input-field" placeholder="你的名字" />
          <input v-model="person2" class="input-field" placeholder="TA的名字" />
          <div class="label">设置 4 位密码</div>
        </div>
      </template>

      <!-- 密码输入格 -->
      <div class="dots">
        <div v-for="i in 4" :key="i" class="dot" :class="{ filled: code.length >= i }" />
      </div>

      <!-- 数字键盘 -->
      <div class="keypad">
        <button v-for="n in [1,2,3,4,5,6,7,8,9]" :key="n" class="key" @click="press(n)">{{ n }}</button>
        <button class="key key-clear" @click="code = ''">清空</button>
        <button class="key" @click="press(0)">0</button>
        <button class="key key-del" @click="code = code.slice(0,-1)">⌫</button>
      </div>

      <div v-if="error" class="error">{{ error }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const code = ref('')
const error = ref('')
const anniversaryDate = ref('')
const person1 = ref('')
const person2 = ref('')

onMounted(async () => {
  if (auth.isLoggedIn) { router.push('/map'); return }
  await auth.checkInitialized()
})

function press (n) {
  if (code.value.length >= 4) return
  code.value += n
}

watch(code, async (val) => {
  if (val.length !== 4) return
  error.value = ''
  try {
    if (auth.initialized === false) {
      await auth.init({
        password: val,
        anniversary_date: anniversaryDate.value,
        person1_name: person1.value,
        person2_name: person2.value
      })
    } else {
      await auth.login(val)
    }
    router.push('/map')
  } catch {
    error.value = '密码错误，请重试'
    setTimeout(() => { code.value = '' }, 500)
  }
})
</script>

<style scoped>
.login-bg {
  min-height: 100vh;
  background: linear-gradient(135deg, #fff0f3, #fce4ec);
  display: flex; align-items: center; justify-content: center;
}
.login-card {
  background: white; border-radius: 20px; padding: 32px 28px;
  width: 340px; box-shadow: 0 8px 32px rgba(233,30,99,0.12);
}
.header { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 24px; }
.heart { font-size: 28px; color: #e91e63; }
.title { font-size: 22px; font-weight: 700; color: #333; }
.pink { color: #e91e63; }
.subtitle { font-size: 12px; color: #aaa; margin-top: 4px; }
.init-form { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
.input-field {
  border: 1px solid #f8bbd0; border-radius: 10px; padding: 10px 14px;
  font-size: 14px; outline: none;
}
.input-field:focus { border-color: #e91e63; }
.label { font-size: 12px; color: #888; }
.dots { display: flex; gap: 12px; justify-content: center; margin-bottom: 20px; }
.dot {
  width: 48px; height: 48px; border-radius: 12px;
  border: 1.5px solid #f8bbd0; background: white; transition: all .2s;
}
.dot.filled { background: #e91e63; border-color: #e91e63; }
.keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.key {
  padding: 14px; border: none; border-radius: 12px;
  background: #fafafa; font-size: 18px; cursor: pointer;
  transition: background .15s;
}
.key:hover { background: #fff0f3; }
.key:active { background: #fce4ec; }
.key-clear, .key-del { font-size: 13px; color: #aaa; }
.error { text-align: center; color: #e91e63; font-size: 13px; margin-top: 12px; }
</style>
```

- [ ] **Step 2: 验证登录流程**

启动后端和前端，访问 `http://localhost:5173`：
1. 首次访问显示初始化表单（输入纪念日和姓名）
2. 输入 4 位密码后自动跳转 `/map`（空页面）
3. 清除 localStorage token 后刷新，显示普通登录键盘
4. 输入正确密码跳转 `/map`
5. 输入错误密码显示"密码错误"并清空

- [ ] **Step 3: Commit**

```bash
git add client/src/views/LoginView.vue
git commit -m "feat: login page with 4-digit keypad and init flow"
```

---

## Task 12: 侧边导航 + 主布局

**Files:**
- Create: `web/client/src/components/SideNav.vue`
- Create: `web/client/src/stores/map.js`

- [ ] **Step 1: 写 stores/map.js**

```js
import { defineStore } from 'pinia'
import api from '../api'

export const useMapStore = defineStore('map', {
  state: () => ({
    stats: null,
    config: null
  }),
  actions: {
    async fetchStats () {
      const res = await api.get('/config/stats')
      this.stats = res.data
      this.config = res.data.config
    }
  }
})
```

- [ ] **Step 2: 写 SideNav.vue**

```vue
<template>
  <nav class="sidenav">
    <div class="brand">
      <span class="heart">♥</span>
      <div>
        <div class="brand-title">我们的地图</div>
        <div class="brand-sub">只属于两个人的回忆</div>
      </div>
    </div>

    <div class="menu">
      <router-link to="/map" class="menu-item" active-class="active">
        <span>🗺</span> 地图
      </router-link>
      <router-link to="/memories" class="menu-item" active-class="active">
        <span>📖</span> 回忆记录
      </router-link>
      <router-link to="/settings" class="menu-item" active-class="active">
        <span>⚙</span> 设置
      </router-link>
    </div>

    <div class="days-card" v-if="map.stats">
      <div class="days-label">在一起</div>
      <div class="days-number">{{ map.stats.days_together }}</div>
      <div class="days-unit">天</div>
    </div>
  </nav>
</template>

<script setup>
import { onMounted } from 'vue'
import { useMapStore } from '../stores/map'
const map = useMapStore()
onMounted(() => map.fetchStats())
</script>

<style scoped>
.sidenav {
  width: 160px; min-height: 100vh; background: white;
  border-right: 1px solid #f5f5f5; padding: 20px 12px;
  display: flex; flex-direction: column; gap: 8px; flex-shrink: 0;
}
.brand { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 16px; }
.heart { color: #e91e63; font-size: 20px; }
.brand-title { font-size: 13px; font-weight: 700; color: #333; }
.brand-sub { font-size: 10px; color: #aaa; }
.menu { display: flex; flex-direction: column; gap: 4px; }
.menu-item {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 10px; border-radius: 8px; font-size: 13px;
  color: #666; text-decoration: none; transition: all .15s;
}
.menu-item:hover { background: #fff0f3; color: #e91e63; }
.menu-item.active { background: #fff0f3; color: #e91e63; font-weight: 600; }
.days-card {
  margin-top: auto; background: #fff0f3; border-radius: 12px;
  padding: 12px; text-align: center;
}
.days-label { font-size: 11px; color: #e91e63; }
.days-number { font-size: 28px; font-weight: 700; color: #e91e63; line-height: 1; }
.days-unit { font-size: 11px; color: #e91e63; }
</style>
```

- [ ] **Step 3: Commit**

```bash
git add client/src/components/SideNav.vue client/src/stores/map.js
git commit -m "feat: side navigation and map store"
```

---

## Task 13: 全国地图页（MapView + ChinaMap）

**Files:**
- Create: `web/client/src/components/ChinaMap.vue`
- Create: `web/client/src/views/MapView.vue`

- [ ] **Step 1: 写 ChinaMap.vue**

```vue
<template>
  <div ref="chartEl" class="china-map" />
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'
import chinaJson from '../assets/china.json'

const props = defineProps({
  provinces: { type: Array, default: () => [] }  // [{ province_name, visited }]
})
const emit = defineEmits(['province-click'])
const chartEl = ref(null)
let chart = null

onMounted(() => {
  echarts.registerMap('china', chinaJson)
  chart = echarts.init(chartEl.value)
  renderMap()
  window.addEventListener('resize', resize)
})

onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', resize)
})

watch(() => props.provinces, renderMap)

function renderMap () {
  if (!chart) return
  const visitedNames = new Set(
    props.provinces.filter(p => p.visited).map(p => p.province_name)
  )
  chart.setOption({
    backgroundColor: 'transparent',
    series: [{
      type: 'map',
      map: 'china',
      roam: true,
      label: { show: false },
      emphasis: {
        label: { show: true, color: '#c2185b', fontSize: 12 },
        itemStyle: { areaColor: '#f48fb1' }
      },
      data: props.provinces.map(p => ({
        name: p.province_name,
        value: p.visited ? 1 : 0,
        itemStyle: {
          areaColor: p.visited ? '#f8bbd0' : '#f0f0f0',
          borderColor: '#fff',
          borderWidth: 1
        }
      }))
    }],
    visualMap: { show: false }
  })
  chart.on('click', params => emit('province-click', params.name))
}

function resize () { chart?.resize() }
</script>

<style scoped>
.china-map { width: 100%; height: 100%; min-height: 400px; }
</style>
```

- [ ] **Step 2: 下载中国地图 GeoJSON**

```bash
# 下载 ECharts 官方中国地图数据
curl -o web/client/src/assets/china.json \
  https://raw.githubusercontent.com/apache/echarts/master/test/data/map/json/china.json
```

如网络不通，可从 `node_modules/echarts/map/json/china.json` 复制（若存在），或手动下载放到 `client/src/assets/china.json`。

- [ ] **Step 3: 写 MapView.vue**

```vue
<template>
  <div class="page">
    <SideNav />

    <main class="main">
      <div class="top-bar">
        <span class="visited-tag">♥ 已点亮 {{ stats?.visited_provinces || 0 }} / 34 省份</span>
        <span class="hint">点击省份查看城市</span>
      </div>
      <div class="map-area">
        <ChinaMap :provinces="provinces" @province-click="goProvince" />
        <div class="legend">
          <span><i class="dot visited" />已点亮</span>
          <span><i class="dot" />未点亮</span>
        </div>
      </div>
    </main>

    <aside class="sidebar">
      <div class="stat-block">
        <div class="stat-label">我们的进度</div>
        <div class="stat-row">
          <span>已点亮省份</span>
          <strong class="pink">{{ stats?.visited_provinces || 0 }}/34</strong>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: `${((stats?.visited_provinces||0)/34)*100}%` }" />
        </div>
        <div class="stat-row">
          <span>已留下回忆城市</span>
          <strong class="pink">{{ stats?.visited_cities || 0 }}</strong>
        </div>
        <div class="stat-row">
          <span>共 {{ stats?.total_memories || 0 }} 条回忆</span>
        </div>
      </div>

      <div class="random-block" v-if="stats?.random_memory">
        <div class="stat-label">随机回忆</div>
        <div class="random-card" @click="goProvince(stats.random_memory.province_name)">
          <img v-if="stats.random_memory.cover_photo"
            :src="`/uploads/${stats.random_memory.cover_photo}`" class="random-img" />
          <div class="random-text">
            <strong>{{ stats.random_memory.city_name }}</strong>
            <span>{{ stats.random_memory.date }}</span>
            <p>{{ stats.random_memory.content?.slice(0, 40) }}...</p>
          </div>
        </div>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import SideNav from '../components/SideNav.vue'
import ChinaMap from '../components/ChinaMap.vue'
import { useMapStore } from '../stores/map'
import api from '../api'

const router = useRouter()
const mapStore = useMapStore()
const provinces = ref([])

const stats = computed(() => mapStore.stats)

onMounted(async () => {
  const [provRes] = await Promise.all([
    api.get('/cities/provinces'),
    mapStore.fetchStats()
  ])
  provinces.value = provRes.data
})

// 根据省份名查找 code 并导航
function goProvince (provinceName) {
  const p = provinces.value.find(x => x.province_name === provinceName)
  if (p) router.push(`/map/${p.province_code}`)
}
</script>

<style scoped>
.page { display: flex; min-height: 100vh; }
.main { flex: 1; display: flex; flex-direction: column; padding: 16px; gap: 12px; }
.top-bar { display: flex; justify-content: space-between; align-items: center; }
.visited-tag { font-size: 13px; background: #fff0f3; color: #e91e63; padding: 4px 12px; border-radius: 20px; }
.hint { font-size: 12px; color: #aaa; }
.map-area { flex: 1; position: relative; }
.legend {
  position: absolute; bottom: 12px; left: 12px; background: white;
  padding: 6px 12px; border-radius: 8px; display: flex; gap: 12px; font-size: 11px;
}
.dot { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; background: #f0f0f0; }
.dot.visited { background: #f8bbd0; }
.sidebar { width: 200px; padding: 16px; display: flex; flex-direction: column; gap: 16px; }
.stat-block, .random-block {
  background: white; border-radius: 12px; padding: 14px;
}
.stat-label { font-size: 11px; font-weight: 700; color: #aaa; text-transform: uppercase; margin-bottom: 10px; }
.stat-row { display: flex; justify-content: space-between; font-size: 12px; color: #555; margin-bottom: 6px; }
.pink { color: #e91e63; }
.progress-bar { background: #f5f5f5; border-radius: 4px; height: 4px; margin-bottom: 8px; }
.progress-fill { background: #e91e63; border-radius: 4px; height: 100%; transition: width .5s; }
.random-card { cursor: pointer; }
.random-img { width: 100%; height: 80px; object-fit: cover; border-radius: 8px; margin-bottom: 8px; }
.random-text { font-size: 11px; color: #555; }
.random-text strong { display: block; color: #333; }
.random-text span { color: #aaa; font-size: 10px; }
.random-text p { margin-top: 4px; color: #777; }
</style>
```

- [ ] **Step 4: 验证**

访问 `http://localhost:5173/map`：
- 显示全国地图，侧边导航正常
- 右侧显示统计数字
- 有回忆数据时右侧显示随机回忆卡片
- 点击省份跳转到 `/map/:code`（空页面暂可）

- [ ] **Step 5: Commit**

```bash
git add client/src/components/ChinaMap.vue client/src/views/MapView.vue client/src/assets/china.json client/src/stores/map.js
git commit -m "feat: China map page with province highlight and stats sidebar"
```

---

## Task 14: 省份地图页 + 城市面板

**Files:**
- Create: `web/client/src/components/ProvinceMap.vue`
- Create: `web/client/src/components/CityPanel.vue`
- Create: `web/client/src/components/MemoryCard.vue`
- Create: `web/client/src/views/ProvinceView.vue`

- [ ] **Step 1: 下载省份 GeoJSON 数据**

ECharts 省份地图数据放在 `client/src/assets/provinces/` 目录，每个省一个 JSON 文件，文件名为省份中文名（如 `山东.json`）。

```bash
mkdir -p web/client/src/assets/provinces
# 从 ECharts 官方 CDN 下载（替换省份名）
# 完整列表：北京 天津 河北 山西 内蒙古 辽宁 吉林 黑龙江 上海 江苏 浙江 安徽 福建 江西 山东
#           河南 湖北 湖南 广东 广西 海南 重庆 四川 贵州 云南 西藏 陕西 甘肃 青海 宁夏 新疆
#           台湾 香港 澳门
# 示例（山东）：
curl -o "web/client/src/assets/provinces/山东.json" \
  "https://geo.datav.aliyun.com/areas_v3/bound/370000_full.json"
```

实际执行时批量下载所有省份，代码如下（在 bash 中运行）：

```bash
declare -A CODES=(
  ["北京"]="110000" ["天津"]="120000" ["河北"]="130000" ["山西"]="140000"
  ["内蒙古"]="150000" ["辽宁"]="210000" ["吉林"]="220000" ["黑龙江"]="230000"
  ["上海"]="310000" ["江苏"]="320000" ["浙江"]="330000" ["安徽"]="340000"
  ["福建"]="350000" ["江西"]="360000" ["山东"]="370000" ["河南"]="410000"
  ["湖北"]="420000" ["湖南"]="430000" ["广东"]="440000" ["广西"]="450000"
  ["海南"]="460000" ["重庆"]="500000" ["四川"]="510000" ["贵州"]="520000"
  ["云南"]="530000" ["西藏"]="540000" ["陕西"]="610000" ["甘肃"]="620000"
  ["青海"]="630000" ["宁夏"]="640000" ["新疆"]="650000"
)
for name in "${!CODES[@]}"; do
  code=${CODES[$name]}
  curl -s -o "web/client/src/assets/provinces/${name}.json" \
    "https://geo.datav.aliyun.com/areas_v3/bound/${code}_full.json"
  echo "Downloaded $name"
done
```

- [ ] **Step 2: 写 ProvinceMap.vue**

```vue
<template>
  <div ref="chartEl" class="province-map" />
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  provinceName: String,
  cities: { type: Array, default: () => [] }  // [{ city_name, visited, longitude, latitude }]
})
const emit = defineEmits(['city-click'])
const chartEl = ref(null)
let chart = null

onMounted(async () => {
  const json = await import(`../assets/provinces/${props.provinceName}.json`)
  echarts.registerMap(props.provinceName, json.default)
  chart = echarts.init(chartEl.value)
  renderMap()
  window.addEventListener('resize', resize)
})

onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', resize)
})

watch(() => props.cities, renderMap)

function renderMap () {
  if (!chart) return

  const scatterData = props.cities
    .filter(c => c.longitude && c.latitude)
    .map(c => ({
      name: c.city_name,
      value: [c.longitude, c.latitude, c.visited ? 1 : 0],
      visited: c.visited
    }))

  chart.setOption({
    backgroundColor: 'transparent',
    geo: {
      map: props.provinceName,
      roam: true,
      label: { show: false },
      itemStyle: { areaColor: '#fce4ec', borderColor: '#fff', borderWidth: 1.5 },
      emphasis: { itemStyle: { areaColor: '#f48fb1' } }
    },
    series: [{
      type: 'scatter',
      coordinateSystem: 'geo',
      data: scatterData,
      symbolSize: (val) => val[2] ? 14 : 8,
      itemStyle: {
        color: (params) => params.data.visited ? '#e91e63' : '#ccc'
      },
      label: {
        show: true,
        formatter: '{b}',
        position: 'bottom',
        fontSize: 10,
        color: '#666'
      },
      emphasis: { scale: 1.4 }
    }]
  })

  chart.on('click', params => {
    if (params.componentType === 'series') emit('city-click', params.name)
  })
}

function resize () { chart?.resize() }
</script>

<style scoped>
.province-map { width: 100%; height: 100%; min-height: 400px; }
</style>
```

- [ ] **Step 3: 写 MemoryCard.vue**

```vue
<template>
  <div class="memory-card">
    <div class="card-header">
      <span class="date">{{ memory.date }}</span>
      <div class="actions">
        <button class="btn-icon" @click="$emit('edit', memory)">✏</button>
        <button class="btn-icon btn-del" @click="$emit('delete', memory)">🗑</button>
      </div>
    </div>
    <p class="content">{{ memory.content }}</p>
    <div class="photos" v-if="memory.photos?.length">
      <img
        v-for="p in memory.photos" :key="p.id"
        :src="`/uploads/${p.filename}`"
        class="thumb"
        @click="$emit('photo-click', p)"
      />
    </div>
  </div>
</template>

<script setup>
defineProps({ memory: Object })
defineEmits(['edit', 'delete', 'photo-click'])
</script>

<style scoped>
.memory-card { background: #fafafa; border-radius: 10px; padding: 12px; margin-bottom: 10px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.date { font-size: 12px; color: #aaa; }
.actions { display: flex; gap: 4px; }
.btn-icon { background: none; border: none; cursor: pointer; font-size: 14px; padding: 2px 4px; border-radius: 4px; }
.btn-icon:hover { background: #f5f5f5; }
.btn-del:hover { background: #fff0f3; }
.content { font-size: 13px; color: #555; line-height: 1.6; margin-bottom: 8px; }
.photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
.thumb { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 6px; cursor: pointer; }
</style>
```

- [ ] **Step 4: 写 CityPanel.vue**

```vue
<template>
  <div class="panel" v-if="city">
    <div class="panel-header">
      <div class="city-name">
        <span class="dot" :class="{ visited: city.visited }" />
        {{ city.city_name }}
      </div>
      <button class="close-btn" @click="$emit('close')">✕</button>
    </div>

    <div class="tabs">
      <button :class="{ active: tab === 'memories' }" @click="tab = 'memories'">回忆</button>
      <button :class="{ active: tab === 'album' }" @click="tab = 'album'">相册</button>
    </div>

    <div v-if="tab === 'memories'" class="tab-content">
      <MemoryCard
        v-for="m in memories" :key="m.id"
        :memory="m"
        @edit="openForm(m)"
        @delete="deleteMemory(m)"
      />
      <div v-if="!memories.length" class="empty">还没有回忆，去留下第一条吧 ♥</div>
    </div>

    <div v-if="tab === 'album'" class="tab-content album-grid">
      <template v-for="m in memories" :key="m.id">
        <img
          v-for="p in m.photos" :key="p.id"
          :src="`/uploads/${p.filename}`"
          class="album-img"
          @click="openPhoto(p.filename)"
        />
      </template>
      <div v-if="allPhotos.length === 0" class="empty">还没有照片</div>
    </div>

    <button class="add-btn" @click="openForm(null)">+ 添加新回忆</button>

    <MemoryForm
      v-if="showForm"
      :city-id="city.id"
      :memory="editingMemory"
      @saved="onSaved"
      @cancel="showForm = false"
    />

    <!-- 全屏预览 -->
    <div v-if="previewPhoto" class="photo-preview" @click="previewPhoto = null">
      <img :src="`/uploads/${previewPhoto}`" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import api from '../api'
import MemoryCard from './MemoryCard.vue'
import MemoryForm from './MemoryForm.vue'

const props = defineProps({ city: Object })
const emit = defineEmits(['close', 'city-visited'])
const tab = ref('memories')
const memories = ref([])
const showForm = ref(false)
const editingMemory = ref(null)
const previewPhoto = ref(null)

const allPhotos = computed(() => memories.value.flatMap(m => m.photos || []))

watch(() => props.city, async (city) => {
  if (!city) return
  await loadMemories()
}, { immediate: true })

async function loadMemories () {
  const res = await api.get(`/cities/${props.city.id}/memories`)
  memories.value = res.data
}

function openForm (memory) {
  editingMemory.value = memory
  showForm.value = true
}

async function onSaved () {
  showForm.value = false
  await loadMemories()
  emit('city-visited')
}

async function deleteMemory (memory) {
  if (!confirm('确定删除这条回忆吗？')) return
  await api.delete(`/memories/${memory.id}`)
  await loadMemories()
  emit('city-visited')
}

function openPhoto (filename) {
  previewPhoto.value = filename
}
</script>

<style scoped>
.panel {
  position: absolute; right: 0; top: 0; bottom: 0; width: 280px;
  background: white; box-shadow: -4px 0 20px rgba(0,0,0,0.08);
  display: flex; flex-direction: column; z-index: 10;
}
.panel-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 16px 0;
}
.city-name { font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
.dot { width: 10px; height: 10px; border-radius: 50%; background: #ddd; }
.dot.visited { background: #e91e63; }
.close-btn { background: none; border: none; font-size: 16px; cursor: pointer; color: #aaa; }
.tabs { display: flex; padding: 12px 16px 0; gap: 0; border-bottom: 1px solid #f5f5f5; }
.tabs button {
  flex: 1; padding: 8px; border: none; background: none; cursor: pointer;
  font-size: 13px; color: #aaa; border-bottom: 2px solid transparent;
}
.tabs button.active { color: #e91e63; border-bottom-color: #e91e63; }
.tab-content { flex: 1; overflow-y: auto; padding: 12px 16px; }
.empty { text-align: center; color: #ccc; font-size: 13px; padding: 24px 0; }
.album-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
.album-img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 4px; cursor: pointer; }
.add-btn {
  margin: 12px 16px; padding: 10px; background: #e91e63; color: white;
  border: none; border-radius: 10px; font-size: 14px; cursor: pointer;
}
.add-btn:hover { background: #c2185b; }
.photo-preview {
  position: fixed; inset: 0; background: rgba(0,0,0,0.9);
  display: flex; align-items: center; justify-content: center; z-index: 100; cursor: pointer;
}
.photo-preview img { max-width: 90vw; max-height: 90vh; border-radius: 8px; }
</style>
```

- [ ] **Step 5: 写 ProvinceView.vue**

```vue
<template>
  <div class="page">
    <SideNav />

    <main class="main">
      <div class="top-bar">
        <button class="back-btn" @click="router.push('/map')">← 返回</button>
        <span class="province-title">{{ provinceName }}</span>
        <span class="visited-tag" v-if="cities.length">
          ♥ {{ visitedCount }}/{{ cities.length }} 城市
        </span>
      </div>

      <div class="content-area" style="position:relative; flex:1;">
        <ProvinceMap
          :province-name="provinceName"
          :cities="cities"
          @city-click="openCity"
        />
        <CityPanel
          v-if="selectedCity"
          :city="selectedCity"
          @close="selectedCity = null"
          @city-visited="refreshCities"
        />
      </div>
    </main>

    <aside class="city-list">
      <div class="list-title">城市</div>
      <div
        v-for="city in cities" :key="city.id"
        class="city-item"
        :class="{ visited: city.visited, active: selectedCity?.id === city.id }"
        @click="openCity(city.city_name)"
      >
        <span class="city-dot" />
        {{ city.city_name }}
        <span class="city-status">{{ city.visited ? '已去过' : '未去过' }}</span>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SideNav from '../components/SideNav.vue'
import ProvinceMap from '../components/ProvinceMap.vue'
import CityPanel from '../components/CityPanel.vue'
import api from '../api'

const route = useRoute()
const router = useRouter()
const provinceCode = route.params.code
const cities = ref([])
const selectedCity = ref(null)

const provinceName = computed(() => cities.value[0]?.province_name || '')
const visitedCount = computed(() => cities.value.filter(c => c.visited).length)

onMounted(loadCities)

async function loadCities () {
  const res = await api.get(`/cities/provinces/${provinceCode}`)
  cities.value = res.data
}

function openCity (cityName) {
  selectedCity.value = cities.value.find(c => c.city_name === cityName) || null
}

async function refreshCities () {
  await loadCities()
  if (selectedCity.value) {
    selectedCity.value = cities.value.find(c => c.id === selectedCity.value.id) || null
  }
}
</script>

<style scoped>
.page { display: flex; min-height: 100vh; }
.main { flex: 1; display: flex; flex-direction: column; padding: 16px; gap: 12px; }
.top-bar { display: flex; align-items: center; gap: 12px; }
.back-btn { background: none; border: none; font-size: 13px; color: #aaa; cursor: pointer; padding: 4px 8px; }
.back-btn:hover { color: #e91e63; }
.province-title { font-size: 18px; font-weight: 700; color: #333; }
.visited-tag { font-size: 12px; background: #fff0f3; color: #e91e63; padding: 4px 12px; border-radius: 20px; }
.content-area { flex: 1; position: relative; }
.city-list { width: 160px; padding: 16px; overflow-y: auto; }
.list-title { font-size: 11px; font-weight: 700; color: #aaa; margin-bottom: 10px; }
.city-item {
  display: flex; align-items: center; gap: 6px; padding: 8px;
  border-radius: 8px; cursor: pointer; font-size: 12px; color: #777;
  justify-content: space-between;
}
.city-item:hover { background: #fff0f3; }
.city-item.active { background: #fff0f3; color: #e91e63; }
.city-item.visited .city-dot { background: #e91e63; }
.city-dot { width: 7px; height: 7px; border-radius: 50%; background: #ddd; flex-shrink: 0; }
.city-status { font-size: 10px; color: #ccc; }
.city-item.visited .city-status { color: #e91e63; }
</style>
```

- [ ] **Step 6: 验证省份地图页**

访问 `/map/370000`（山东）：
1. 显示山东省地图，城市圆点分布
2. 右侧显示城市列表，已去过的标红色
3. 点击城市弹出右侧 CityPanel，显示"还没有回忆"
4. 点击"+ 添加新回忆"显示 MemoryForm 占位（下一 Task 实现）

- [ ] **Step 7: Commit**

```bash
git add client/src/components/ client/src/views/ProvinceView.vue
git commit -m "feat: province map with city dots and city panel"
```

---

## Task 15: 回忆表单 + 照片上传

**Files:**
- Create: `web/client/src/components/MemoryForm.vue`
- Create: `web/client/src/components/PhotoUpload.vue`

- [ ] **Step 1: 写 PhotoUpload.vue**

```vue
<template>
  <div class="photo-upload">
    <div class="preview-grid">
      <div v-for="(item, i) in items" :key="i" class="preview-item">
        <img :src="item.preview || `/uploads/${item.filename}`" />
        <button class="remove-btn" @click="remove(i)">✕</button>
      </div>
      <label v-if="items.length < 9" class="add-slot">
        <input type="file" accept="image/*" multiple @change="onSelect" hidden />
        <span>+</span>
      </label>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  existingPhotos: { type: Array, default: () => [] }  // [{ id, filename }]
})
const emit = defineEmits(['change'])

// items: { file?, preview?, filename?, id? }
const items = ref(props.existingPhotos.map(p => ({ ...p })))

watch(() => props.existingPhotos, (photos) => {
  items.value = photos.map(p => ({ ...p }))
}, { deep: true })

function onSelect (e) {
  const files = Array.from(e.target.files)
  const remaining = 9 - items.value.length
  files.slice(0, remaining).forEach(file => {
    const preview = URL.createObjectURL(file)
    items.value.push({ file, preview })
  })
  e.target.value = ''
  emit('change', items.value)
}

function remove (i) {
  const item = items.value[i]
  if (item.preview) URL.revokeObjectURL(item.preview)
  items.value.splice(i, 1)
  emit('change', items.value)
}

// 供父组件调用：上传新文件，返回所有 photo items
defineExpose({ items })
</script>

<style scoped>
.preview-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.preview-item { position: relative; aspect-ratio: 1; }
.preview-item img { width: 100%; height: 100%; object-fit: cover; border-radius: 8px; }
.remove-btn {
  position: absolute; top: -6px; right: -6px; width: 18px; height: 18px;
  background: #e91e63; color: white; border: none; border-radius: 50%;
  font-size: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center;
}
.add-slot {
  aspect-ratio: 1; border: 1.5px dashed #f8bbd0; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; font-size: 24px; color: #f8bbd0;
}
.add-slot:hover { background: #fff0f3; }
</style>
```

- [ ] **Step 2: 写 MemoryForm.vue**

```vue
<template>
  <div class="form-overlay" @click.self="$emit('cancel')">
    <div class="form-card">
      <div class="form-header">
        <h3>{{ memory ? '编辑回忆' : '添加新回忆' }}</h3>
        <button class="close-btn" @click="$emit('cancel')">✕</button>
      </div>

      <div class="form-body">
        <label class="field-label">日期</label>
        <input type="date" v-model="form.date" class="input-field" />

        <label class="field-label">回忆</label>
        <textarea v-model="form.content" class="textarea-field" rows="4" placeholder="写下这次旅程的故事..." />

        <label class="field-label">照片（最多 9 张）</label>
        <PhotoUpload ref="photoUploadRef" :existing-photos="existingPhotos" />
      </div>

      <div class="form-footer">
        <button class="btn-cancel" @click="$emit('cancel')">取消</button>
        <button class="btn-save" :disabled="saving" @click="save">
          {{ saving ? '保存中...' : '保存' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import api from '../api'
import PhotoUpload from './PhotoUpload.vue'

const props = defineProps({
  cityId: Number,
  memory: Object  // null = 新建
})
const emit = defineEmits(['saved', 'cancel'])

const today = new Date().toISOString().slice(0, 10)
const form = ref({
  date: props.memory?.date || today,
  content: props.memory?.content || ''
})
const existingPhotos = computed(() => props.memory?.photos || [])
const photoUploadRef = ref(null)
const saving = ref(false)

async function save () {
  if (!form.value.date) return
  saving.value = true
  try {
    let memoryId = props.memory?.id

    if (memoryId) {
      // 编辑
      await api.put(`/memories/${memoryId}`, form.value)
    } else {
      // 新建
      const res = await api.post('/memories', { city_id: props.cityId, ...form.value })
      memoryId = res.data.id
    }

    // 上传新照片
    const items = photoUploadRef.value?.items || []
    const newFiles = items.filter(i => i.file)
    if (newFiles.length) {
      const fd = new FormData()
      fd.append('memory_id', memoryId)
      newFiles.forEach(i => fd.append('photos', i.file))
      await api.post('/photos', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    }

    // 删除被移除的旧照片
    if (props.memory?.photos) {
      const currentIds = new Set(items.filter(i => i.id).map(i => i.id))
      const removed = props.memory.photos.filter(p => !currentIds.has(p.id))
      for (const p of removed) await api.delete(`/photos/${p.id}`)
    }

    emit('saved')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.form-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.4);
  display: flex; align-items: center; justify-content: center; z-index: 50;
}
.form-card {
  background: white; border-radius: 16px; width: 400px; max-height: 85vh;
  display: flex; flex-direction: column; box-shadow: 0 20px 60px rgba(0,0,0,0.2);
}
.form-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 20px; border-bottom: 1px solid #f5f5f5;
}
.form-header h3 { font-size: 16px; color: #333; }
.close-btn { background: none; border: none; font-size: 18px; color: #aaa; cursor: pointer; }
.form-body { flex: 1; overflow-y: auto; padding: 16px 20px; display: flex; flex-direction: column; gap: 10px; }
.field-label { font-size: 12px; font-weight: 600; color: #888; }
.input-field, .textarea-field {
  border: 1.5px solid #f0f0f0; border-radius: 10px; padding: 10px 14px;
  font-size: 14px; outline: none; width: 100%; resize: none;
}
.input-field:focus, .textarea-field:focus { border-color: #e91e63; }
.form-footer { padding: 12px 20px; display: flex; gap: 10px; border-top: 1px solid #f5f5f5; }
.btn-cancel { flex: 1; padding: 10px; border: 1.5px solid #f0f0f0; border-radius: 10px; background: white; cursor: pointer; font-size: 14px; }
.btn-save { flex: 2; padding: 10px; background: #e91e63; color: white; border: none; border-radius: 10px; font-size: 14px; cursor: pointer; }
.btn-save:disabled { background: #f8bbd0; cursor: not-allowed; }
</style>
```

- [ ] **Step 3: 端到端测试（完整流程）**

1. 进入 `/map/370000`（山东）
2. 点击青岛 → 右侧弹出 CityPanel
3. 点击"+ 添加新回忆"
4. 填写日期、文字，上传 1-2 张照片，点保存
5. 确认 CityPanel 显示新回忆和照片缩略图
6. 返回全国地图，确认山东省高亮粉红

- [ ] **Step 4: Commit**

```bash
git add client/src/components/MemoryForm.vue client/src/components/PhotoUpload.vue
git commit -m "feat: memory form with photo upload"
```

---

## Task 16: 回忆时间轴页

**Files:**
- Create: `web/client/src/views/MemoryListView.vue`

- [ ] **Step 1: 写 MemoryListView.vue**

```vue
<template>
  <div class="page">
    <SideNav />
    <main class="main">
      <div class="page-header">
        <h2>📖 回忆记录</h2>
        <p class="subtitle">按时间从新到旧排列</p>
      </div>

      <div v-if="grouped.length === 0" class="empty">还没有回忆，去地图上留下第一条吧 ♥</div>

      <div v-for="group in grouped" :key="group.yearMonth" class="group">
        <div class="group-title">
          <span class="dot" />{{ group.label }}
        </div>
        <div class="memory-grid">
          <div v-for="m in group.items" :key="m.id" class="memory-item">
            <div class="cover-img">
              <img v-if="m.cover_photo" :src="`/uploads/${m.cover_photo}`" />
              <div v-else class="no-img">📷</div>
            </div>
            <div class="memory-info">
              <div class="city-row">
                <strong>{{ m.city_name }}</strong>
                <span class="date">{{ m.date }}</span>
              </div>
              <p class="content">{{ m.content }}</p>
              <button class="map-link" @click="goToCity(m)">↗ 回到地图</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import SideNav from '../components/SideNav.vue'
import api from '../api'

const router = useRouter()
const memories = ref([])

onMounted(async () => {
  const res = await api.get('/memories')
  memories.value = res.data
})

const grouped = computed(() => {
  const map = new Map()
  for (const m of memories.value) {
    const ym = m.date.slice(0, 7)  // YYYY-MM
    if (!map.has(ym)) map.set(ym, [])
    map.get(ym).push(m)
  }
  return Array.from(map.entries()).map(([ym, items]) => ({
    yearMonth: ym,
    label: `${ym.slice(0, 4)}年 ${parseInt(ym.slice(5))}月`,
    items
  }))
})

function goToCity (memory) {
  router.push(`/map/${memory.province_code}`)
}
</script>

<style scoped>
.page { display: flex; min-height: 100vh; }
.main { flex: 1; padding: 24px; max-width: 900px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 22px; font-weight: 700; color: #333; }
.subtitle { font-size: 13px; color: #aaa; margin-top: 4px; }
.empty { text-align: center; color: #ccc; padding: 60px 0; }
.group { margin-bottom: 28px; }
.group-title { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 700; color: #e91e63; margin-bottom: 12px; }
.dot { width: 10px; height: 10px; border-radius: 50%; background: #e91e63; }
.memory-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 12px; }
.memory-item { background: white; border-radius: 12px; display: flex; gap: 12px; padding: 12px; }
.cover-img { width: 80px; height: 80px; flex-shrink: 0; border-radius: 8px; overflow: hidden; background: #fce4ec; display: flex; align-items: center; justify-content: center; }
.cover-img img { width: 100%; height: 100%; object-fit: cover; }
.no-img { font-size: 24px; }
.memory-info { flex: 1; }
.city-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.city-row strong { font-size: 14px; color: #333; }
.date { font-size: 11px; color: #aaa; }
.content { font-size: 12px; color: #777; line-height: 1.6; }
.map-link { background: none; border: none; color: #e91e63; font-size: 11px; cursor: pointer; padding: 4px 0; }
</style>
```

- [ ] **Step 2: 验证**

访问 `/memories`：
- 有数据时按月分组显示
- 封面图是该回忆第一张照片
- 点击"回到地图"跳转到对应省份页

- [ ] **Step 3: Commit**

```bash
git add client/src/views/MemoryListView.vue
git commit -m "feat: memory timeline page"
```

---

## Task 17: 设置页

**Files:**
- Create: `web/client/src/views/SettingsView.vue`

- [ ] **Step 1: 写 SettingsView.vue**

```vue
<template>
  <div class="page">
    <SideNav />
    <main class="main">
      <div class="page-header">
        <h2>⚙ 设置</h2>
      </div>

      <div class="card">
        <h3>基本信息</h3>
        <div class="form-row">
          <label>纪念日</label>
          <input type="date" v-model="form.anniversary_date" class="input" />
        </div>
        <div class="form-row">
          <label>你的名字</label>
          <input v-model="form.person1_name" class="input" placeholder="小明" />
        </div>
        <div class="form-row">
          <label>TA 的名字</label>
          <input v-model="form.person2_name" class="input" placeholder="小红" />
        </div>
      </div>

      <div class="card">
        <h3>修改密码</h3>
        <div class="form-row">
          <label>新密码（4位数字）</label>
          <input v-model="newPassword" type="password" maxlength="4" class="input" placeholder="留空则不修改" />
        </div>
      </div>

      <div class="footer">
        <div v-if="saved" class="success">✓ 保存成功</div>
        <button class="btn-save" :disabled="saving" @click="save">
          {{ saving ? '保存中...' : '保存修改' }}
        </button>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import SideNav from '../components/SideNav.vue'
import api from '../api'

const form = ref({ anniversary_date: '', person1_name: '', person2_name: '' })
const newPassword = ref('')
const saving = ref(false)
const saved = ref(false)

onMounted(async () => {
  const res = await api.get('/config')
  form.value = { ...res.data }
})

async function save () {
  saving.value = true
  saved.value = false
  try {
    const payload = { ...form.value }
    if (newPassword.value && /^\d{4}$/.test(newPassword.value)) {
      payload.password = newPassword.value
    }
    await api.put('/config', payload)
    newPassword.value = ''
    saved.value = true
    setTimeout(() => { saved.value = false }, 3000)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.page { display: flex; min-height: 100vh; }
.main { flex: 1; padding: 24px; max-width: 500px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 22px; font-weight: 700; color: #333; }
.card { background: white; border-radius: 12px; padding: 20px; margin-bottom: 16px; }
.card h3 { font-size: 14px; font-weight: 700; color: #333; margin-bottom: 16px; }
.form-row { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.form-row label { width: 120px; font-size: 13px; color: #666; flex-shrink: 0; }
.input { flex: 1; border: 1.5px solid #f0f0f0; border-radius: 8px; padding: 8px 12px; font-size: 14px; outline: none; }
.input:focus { border-color: #e91e63; }
.footer { display: flex; align-items: center; gap: 12px; }
.success { font-size: 13px; color: #4caf50; }
.btn-save { padding: 10px 28px; background: #e91e63; color: white; border: none; border-radius: 10px; font-size: 14px; cursor: pointer; }
.btn-save:disabled { background: #f8bbd0; cursor: not-allowed; }
</style>
```

- [ ] **Step 2: 验证**

访问 `/settings`：
- 显示当前纪念日和姓名
- 修改后保存，侧边栏"在一起 N 天"随纪念日更新
- 修改密码后注销重新登录验证

- [ ] **Step 3: Commit**

```bash
git add client/src/views/SettingsView.vue
git commit -m "feat: settings page"
```

---

## Task 18: 生产构建与部署

**Files:**
- Modify: `web/server/index.js`（已包含生产静态服务，无需修改）
- Create: `web/deploy.md`

- [ ] **Step 1: 验证生产构建**

```bash
cd web && npm run build
# 预期：client/dist/ 构建产物出现在 server/public/ 下
ls web/server/public/
```

- [ ] **Step 2: 验证生产模式启动**

```bash
cd web/server && NODE_ENV=production node index.js
```

访问 `http://localhost:3000`，应显示登录页（Vue SPA），所有功能正常。

- [ ] **Step 3: 在服务器上部署**

```bash
# 服务器上（Ubuntu/Debian）
# 1. 安装 Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 2. 克隆项目
git clone <your-repo> /opt/couple-map
cd /opt/couple-map/web

# 3. 安装依赖 + 构建
npm install
cd server && npm install && cd ..
npm run build

# 4. 安装 PM2
npm install -g pm2

# 5. 启动
cd server
NODE_ENV=production PORT=3000 pm2 start index.js --name couple-map
pm2 save
pm2 startup  # 开机自启
```

- [ ] **Step 4: 配置 nginx 反代（可选，建议）**

```nginx
server {
    listen 80;
    server_name your-domain.com;

    client_max_body_size 20M;  # 支持照片上传

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

```bash
sudo nginx -t && sudo systemctl reload nginx
```

- [ ] **Step 5: 最终验证清单**

- [ ] 登录页正常，4位密码可用
- [ ] 全国地图加载，已去省份高亮
- [ ] 点击省份进入省份图，城市点正确显示
- [ ] 添加回忆，上传照片，正常保存
- [ ] 回忆时间轴显示所有记录
- [ ] 设置页可修改纪念日和密码
- [ ] 手机端布局无明显错位

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: production build config and deployment guide"
```

---

## 自检 — Spec 覆盖验证

| Spec 需求 | 覆盖任务 |
|-----------|---------|
| Vue 3 + ECharts + Express + SQLite | Task 1 |
| 4位密码登录 | Task 5, 11 |
| 首次访问初始化流程 | Task 5, 11 |
| 全国省份地图，已访问高亮 | Task 13 |
| 省份下钻显示城市 | Task 14 |
| 城市点击弹出回忆面板 | Task 14 |
| 回忆：日期+文字+多张照片 | Task 7, 8, 15 |
| 一城市多条回忆 | Task 7, 14 |
| 两人均可编辑 | Task 15（无角色区分，token后均可编辑）|
| 回忆时间轴页 | Task 16 |
| 设置页（改密码、纪念日、姓名）| Task 9, 17 |
| 随机回忆展示 | Task 9, 13 |
| 统计数字（省/城/回忆数）| Task 9, 13 |
| 照片上传限制（10MB，9张）| Task 8 |
| JWT鉴权 | Task 5, 10 |
| 2G VPS 生产部署 | Task 18 |
