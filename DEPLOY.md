# 部署指南

## 服务器要求

- Ubuntu 20.04+ / Debian 10+
- Node.js 18+
- 2GB RAM（推荐）
- 约 1GB 磁盘空间（含照片存储）

## 首次部署

### 1. 安装 Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
node --version  # 应显示 v18+
```

### 2. 上传项目

```bash
# 方式 A：从 Git 克隆
git clone <your-repo> /opt/couple-map
cd /opt/couple-map/web

# 方式 B：直接上传
scp -r ./web user@server:/opt/couple-map/web
```

### 3. 安装依赖

```bash
cd /opt/couple-map/web
npm install
npm --prefix server install
npm --prefix client install
```

### 4. 构建前端

```bash
npm run build
# 构建产物输出到 server/public/
```

### 5. 配置环境变量（重要！）

```bash
# 在服务器上创建 .env 文件
cat > /opt/couple-map/web/server/.env << 'EOF'
NODE_ENV=production
PORT=3000
JWT_SECRET=你的随机密钥（建议32位以上随机字符串）
EOF
```

> **安全提示**：JWT_SECRET 必须是随机且保密的字符串，不要使用默认值。
> 可以用 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` 生成。

### 6. 安装 PM2（进程管理）

```bash
npm install -g pm2
```

### 7. 启动应用

```bash
cd /opt/couple-map/web/server
# 加载 .env 并启动
NODE_ENV=production PORT=3000 JWT_SECRET=$(grep JWT_SECRET .env | cut -d= -f2) \
  pm2 start index.js --name couple-map
pm2 save
pm2 startup  # 按提示运行生成的命令以开机自启
```

或使用 ecosystem 文件（推荐）：

```bash
cat > /opt/couple-map/web/ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'couple-map',
    script: 'server/index.js',
    cwd: '/opt/couple-map/web',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
      JWT_SECRET: '替换为你的随机密钥'
    }
  }]
}
EOF

pm2 start ecosystem.config.js
pm2 save
```

### 8. 配置 Nginx 反代（可选但推荐）

```bash
sudo apt install -y nginx
sudo cat > /etc/nginx/sites-available/couple-map << 'EOF'
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名或 IP

    client_max_body_size 20M;  # 支持照片上传

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/couple-map /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

## 首次使用

1. 打开浏览器访问 `http://your-server-ip`
2. 首次访问会显示初始化界面：
   - 填写**纪念日**（格式：YYYY-MM-DD）
   - 填写**两人名字**
   - 设置 **4 位数字密码**
3. 初始化完成后自动跳转到地图页

## 日常维护

### 查看日志

```bash
pm2 logs couple-map
pm2 logs couple-map --lines 100  # 最近100行
```

### 重启应用

```bash
pm2 restart couple-map
```

### 备份数据

```bash
# 备份数据库（所有回忆文字）
cp /opt/couple-map/web/server/db/data.db /backup/couple-map-$(date +%Y%m%d).db

# 备份照片
tar -czf /backup/photos-$(date +%Y%m%d).tar.gz /opt/couple-map/web/server/uploads/
```

### 更新部署

```bash
cd /opt/couple-map
git pull
cd web && npm run build
pm2 restart couple-map
```

## 故障排查

### 应用无法启动

```bash
pm2 logs couple-map --lines 50
# 检查 JWT_SECRET 是否设置
# 检查端口 3000 是否被占用：lsof -i :3000
```

### 照片无法上传

- 检查 `server/uploads/` 目录权限：`chmod 755 server/uploads/`
- 检查磁盘空间：`df -h`
- 检查 Nginx `client_max_body_size` 是否足够

### 忘记密码

```bash
# 方式 A：使用 node 重置（先停止应用）
pm2 stop couple-map
node -e "
const db = require('./server/db');
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('0000', 10);
db.prepare('UPDATE config SET password_hash = ? WHERE id = 1').run(hash);
console.log('密码已重置为 0000，请登录后立即修改');
"
pm2 start couple-map
```
