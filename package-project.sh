#!/usr/bin/env bash
# 炬途 project/ 交付包打包脚本（macOS / Linux）
# 用法：在仓库根目录执行 bash package-project.sh，产出 jutu-project.zip
set -e
DEST=jutu-project.zip
rm -f "$DEST"

zip -rq "$DEST" \
  src public docs scripts codearts_proof readme screenshots \
  index.html package.json package-lock.json \
  vite.config.js tailwind.config.js postcss.config.js \
  install.bat install.sh \
  README.md CHANGELOG.md CONTRIBUTING.md LICENSE

echo "打包完成: $DEST"
echo "请将 $DEST 放入交付目录的 project/ 文件夹"
