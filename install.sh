#!/usr/bin/env bash
# 炬途 一键安装（macOS / Linux）
set -e

echo "[1/2] 检查 Node.js 版本..."
if ! command -v node >/dev/null 2>&1; then
  echo "未检测到 Node.js，请先安装 Node.js 18+ : https://nodejs.org/"
  exit 1
fi
NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "Node.js 版本过低（当前 v$NODE_MAJOR），请升级到 18+"
  exit 1
fi

echo "[2/2] 安装依赖..."
npm install

echo
echo "安装完成！运行以下命令启动开发服务器："
echo "  npm run dev"
echo "然后浏览器访问 http://localhost:5173"
