@echo off
chcp 65001 >nul
REM 炬途 project/ 交付包打包脚本（Windows）
REM 用法：在仓库根目录双击运行，产出 jutu-project.zip
set DEST=jutu-project.zip
if exist %DEST% del %DEST%

powershell -NoProfile -Command ^
  "Compress-Archive -Path 'src','public','docs','scripts','codearts_proof','readme','screenshots','index.html','package.json','package-lock.json','vite.config.js','tailwind.config.js','postcss.config.js','install.bat','install.sh','README.md','CHANGELOG.md','CONTRIBUTING.md','LICENSE' -DestinationPath '%DEST%' -Force"

if errorlevel 1 (
    echo 打包失败，请检查路径
    pause
    exit /b 1
)
echo 打包完成: %DEST%
echo 请将 %DEST% 放入交付目录的 project\ 文件夹
pause
