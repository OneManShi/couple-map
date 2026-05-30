# 情侣足迹地图 — 设计文档

**日期**：2026-05-30  
**状态**：已批准，待实现

---

## 概述

一个部署在个人服务器上的情侣共同足迹地图网页。两人去过的省份和城市会在中国地图上高亮点亮，点击城市可以查看对应的日期、文字回忆和照片。

---

## 技术选型

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3 + Vite |
| 地图 | Apache ECharts（内置中国地图，支持省份下钻） |
| 状态管理 | Pinia |
| 路由 | Vue Router 4 |
| 后端 | Node.js + Express |
| 数据库 | SQLite（better-sqlite3） |
| 鉴权 | bcrypt 密码哈希 + JWT |
| 照片存储 | 服务器本地 `uploads/` 目录 + Express 静态服务 |
| 部署 | 2G VPS，Express 同时服务静态文件和 API |

---

## 目录结构

```
web/
├── client/                  # Vue 3 前端
│   ├── src/
│   │   ├── views/
│   │   │   ├── LoginView.vue
│   │   │   ├── MapView.vue        # 全国省份地图
│   │   │   ├── ProvinceView.vue   # 省份城市地图
│   │   │   └── MemoryListView.vue # 回忆时间轴
│   │   ├── components/
│   │   │   ├── ChinaMap.vue       # ECharts 全国地图
│   │   │   ├── ProvinceMap.vue    # ECharts 省份地图
│   │   │   ├── CityPanel.vue      # 城市回忆侧面板
│   │   │   ├── MemoryForm.vue     # 添加/编辑回忆表单
│   │   │   ├── PhotoUpload.vue    # 照片上传组件
│   │   │   └── SideNav.vue        # 左侧导航栏
│   │   ├── stores/
│   │   │   ├── auth.js            # 登录状态、JWT
│   │   │   └── memories.js        # 城市/回忆数据
│   │   ├── router/index.js
│   │   ├── App.vue
│   │   └── main.js
│   ├── index.html
│   └── vite.config.js
├── server/
│   ├── routes/
│   │   ├── auth.js        # POST /api/login
│   │   ├── cities.js      # GET /api/cities, /api/provinces
│   │   ├── memories.js    # CRUD /api/memories
│   │   └── photos.js      # POST/DELETE /api/photos
│   ├── db/
│   │   ├── schema.sql     # 建表语句
│   │   ├── seed.js        # 预置全国城市数据
│   │   └── index.js       # SQLite 连接单例
│   ├── middleware/
│   │   └── auth.js        # JWT 验证中间件
│   ├── uploads/           # 上传照片存放目录
│   └── index.js           # Express 入口
├── package.json           # 根目录，统一管理脚本
└── .gitignore
```

---

## 数据模型

### config（全局配置，永远只有 1 行）

```sql
CREATE TABLE config (
  id              INTEGER PRIMARY KEY DEFAULT 1,
  password_hash   TEXT NOT NULL,
  anniversary_date TEXT NOT NULL,  -- YYYY-MM-DD
  person1_name    TEXT DEFAULT '我们',
  person2_name    TEXT DEFAULT ''
);
```

### cities（预置全国城市，约 340 条地级市）

城市数据来源：中国行政区划 GeoJSON 数据（ECharts 官方 china-cities 数据集），包含 34 省级行政区、约 340 个地级市，含经纬度坐标。由 `server/db/seed.js` 在首次启动时写入。

```sql
CREATE TABLE cities (
  id             INTEGER PRIMARY KEY,
  province_code  TEXT NOT NULL,
  province_name  TEXT NOT NULL,
  city_name      TEXT NOT NULL,
  pinyin         TEXT,
  longitude      REAL,
  latitude       REAL
);
```

### memories（城市回忆记录）

```sql
CREATE TABLE memories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  city_id    INTEGER NOT NULL REFERENCES cities(id),
  date       TEXT NOT NULL,               -- YYYY-MM-DD
  content    TEXT NOT NULL DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

### photos（回忆照片）

```sql
CREATE TABLE photos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  memory_id  INTEGER NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  filename   TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
```

**关键约定：**
- 城市"已点亮" ↔ 该城市存在至少 1 条 memory 记录
- 省份"已点亮" ↔ 该省份存在至少 1 个已点亮城市
- 一个城市可以有多条 memory（多次去过）

---

## API 设计

所有 `/api/*` 路由需携带 `Authorization: Bearer <token>`，除 `/api/login`。

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/login` | 验证密码，返回 JWT |
| GET | `/api/provinces` | 返回所有省份及已点亮状态 |
| GET | `/api/provinces/:code/cities` | 返回该省所有城市及已点亮状态 |
| GET | `/api/cities/:id/memories` | 返回该城市所有回忆（含照片列表） |
| POST | `/api/memories` | 创建新回忆 |
| PUT | `/api/memories/:id` | 编辑回忆文字和日期 |
| DELETE | `/api/memories/:id` | 删除回忆（级联删除照片文件） |
| POST | `/api/photos` | 上传照片（multipart/form-data，关联 memory_id，单张限 10MB，每次最多 9 张） |
| DELETE | `/api/photos/:id` | 删除单张照片（同时删除文件） |
| GET | `/api/stats` | 返回统计数据（点亮省份数、城市数、回忆总数、随机一条回忆） |
| GET | `/api/config` | 返回 anniversary_date、person1_name、person2_name（不返回密码哈希） |
| PUT | `/api/config` | 更新纪念日、昵称、或密码 |

---

## 页面设计

### 登录页 `/`

- 全屏粉色渐变背景
- 居中卡片，标题"输入纪念日"
- 4 位数字宫格键盘
- 输入完成自动提交，错误时抖动提示
- JWT 存入 `localStorage`，有效期 30 天

### 全国地图页 `/map`

- **左侧导航**：logo + "我们的地图"、页面菜单（地图 / 回忆记录 / 设置）、在一起天数倒计时
- **中间**：ECharts 中国地图，已点亮省份高亮粉红色，悬停显示省份名，点击进入省份页
- **右侧信息栏**：已点亮省份/城市/回忆总数进度条、随机抽取一条回忆展示

### 省份地图页 `/map/:provinceCode`

- 顶部：返回按钮 + 省份名 + 已点亮城市数
- 左侧：ECharts 省份地图，已点亮城市显示插画风格图标，未点亮城市显示灰色小圆点
- 右侧城市列表：列出该省所有城市，已去过的标粉色
- 点击地图城市或列表城市 → 右侧弹出 **CityPanel**

### CityPanel（城市回忆侧面板）

- 城市名 + 最近到访日期
- Tab 切换：回忆 / 相册
- 回忆 Tab：按时间倒序列出所有 memory，每条显示日期 + 文字 + 缩略图
- 相册 Tab：九宫格展示该城市所有照片，点击放大
- 底部"+ 添加新回忆"按钮 → 打开 **MemoryForm**

### MemoryForm（添加/编辑回忆）

- 日期选择器（默认今天）
- 多行文本输入框
- 照片上传区（支持多选，预览，单张删除）
- 保存 / 取消

### 设置页 `/settings`

- 修改密码（输入新的 4 位数字，提交后更新 config 表中的 password_hash）
- 修改纪念日日期（更新 anniversary_date，影响主页"在一起 N 天"的计算）
- 修改两人昵称（person1_name / person2_name，显示在侧边栏）

### 回忆时间轴 `/memories`

- 按年月分组，从新到旧
- 每条记录：封面图（第一张照片）+ 城市名 + 日期 + 文字摘要
- 点击"回到地图"跳转到对应省份页并高亮该城市

---

## 鉴权方案

- 密码（4 位纪念日数字）在服务器初始化时用 bcrypt 哈希存入 `config` 表
- 登录成功返回 JWT，有效期 30 天
- 前端 Pinia auth store 管理 token，axios 拦截器自动附加 `Authorization` header
- 所有写操作（添加/编辑/删除回忆、上传照片）需要有效 JWT
- token 过期后跳转回登录页

---

## 部署方案

```bash
# 构建前端
cd client && npm run build

# 启动服务（生产）
node server/index.js
# Express 从 client/dist/ 服务前端静态文件
# Express 监听 3000 端口（可用 nginx 反代）
```

- 推荐 PM2 保活进程：`pm2 start server/index.js --name couple-map`
- 照片目录 `server/uploads/` 需定期备份
- SQLite 文件 `server/db/data.db` 是所有数据，备份即复制该文件

---

## 不在范围内

- 地图不包含境外（世界地图）
- 无多用户系统，只有一个共享密码
- 无管理员/普通用户角色区分，密码登录后两人权限相同
- 无实时同步（无 WebSocket），刷新页面获取最新数据
