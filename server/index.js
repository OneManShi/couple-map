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
  app.get('*path', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'))
  })
}

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
