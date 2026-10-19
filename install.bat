@echo off
chcp 65001 >nul
REM 炬途 一键安装（Windows）
echo [1/2] 检查 Node.js 版本...
node -v >nul 2>&1
if errorlevel 1 (
    echo 未检测到 Node.js，请先安装 Node.js 18+ : https://nodejs.org/
    pause
    exit /b 1
)

echo [2/2] 安装依赖...
call npm install
if errorlevel 1 (
    echo 依赖安装失败，请检查网络后重试
    pause
    exit /b 1
)

echo.
echo 安装完成！运行以下命令启动开发服务器：
echo   npm run dev
echo 然后浏览器访问 http://localhost:5173
pause
