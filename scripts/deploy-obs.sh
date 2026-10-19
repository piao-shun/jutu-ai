#!/bin/bash
# 炬途 OBS 部署脚本
# 前置: 安装 obsutil 并配置 AK/SK (obsutil config)
# 用法: bash scripts/deploy-obs.sh <bucket-name> [endpoint]
# 示例: bash scripts/deploy-obs.sh jutu-ai obs.cn-north-4.myhuaweicloud.com

set -e

BUCKET=${1:-jutu-ai}
ENDPOINT=${2:-obs.cn-north-4.myhuaweicloud.com}
DIST_DIR="./dist"

echo "=== 炬途 OBS 部署 ==="
echo "桶名: $BUCKET"
echo "端点: $ENDPOINT"
echo ""

# 1. 构建检查
if [ ! -d "$DIST_DIR" ]; then
  echo "[1/4] 构建项目..."
  npm run build
else
  echo "[1/4] dist/ 已存在，跳过构建（删除 dist/ 可强制重建）"
fi

# 2. 检查 obsutil
if ! command -v obsutil &> /dev/null; then
  echo "错误: obsutil 未安装"
  echo "下载地址: https://support.huaweicloud.com/utiltg-obs/obs_11_0001.html"
  echo "配置: obsutil config -i=<AK> -k=<SK> -e=<ENDPOINT>"
  exit 1
fi
echo "[2/4] obsutil 已安装"

# 3. 上传构建产物
echo "[3/4] 上传到 OBS..."
obsutil cp -r -f -flat "$DIST_DIR" "obs://$BUCKET/"

# 4. 提示配置静态托管
echo "[4/4] 部署完成!"
echo ""
echo "请在华为云控制台配置静态网站托管:"
echo "  1. 进入 OBS > 桶 $BUCKET > 基础配置 > 静态网站托管"
echo "  2. 默认首页: index.html"
echo "  3. 默认 404: index.html (SPA 路由)"
echo ""
echo "访问地址: https://$BUCKET.$ENDPOINT/index.html"
echo ""
echo "如需绑定自定义域名，在控制台 > 域名管理中配置"