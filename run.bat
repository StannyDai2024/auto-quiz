@echo off
chcp 65001 >nul
echo ╔════════════════════════════════════════════════════════════╗
echo ║           自动出题系统 - Windows 启动脚本                 ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

REM 检查Node.js是否安装
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误：未检测到 Node.js
    echo.
    echo 请先安装 Node.js：
    echo 1. 访问 https://nodejs.org/
    echo 2. 下载并安装 LTS 版本
    echo 3. 重新运行此脚本
    pause
    exit /b 1
)

echo ✓ Node.js 已安装
node --version
npm --version
echo.

REM 检查依赖是否安装
if not exist "node_modules\" (
    echo 正在安装依赖...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
    echo ✓ 依赖安装完成
    echo.
)

REM 检查.env文件
if not exist ".env" (
    echo ❌ 错误：未找到 .env 文件
    echo.
    echo 请先配置 API Key：
    echo 1. 复制 .env.example 为 .env
    echo 2. 编辑 .env 文件
    echo 3. 填入你的 DASHSCOPE_API_KEY
    echo.
    pause
    exit /b 1
)

echo ══════════════════════════════════════════════════════════════
echo.
echo 选择操作：
echo.
echo [1] 运行完整流程（生成题目）
echo [2] 生成HTML可视化页面
echo [3] 测试文字稿生成
echo [4] 退出
echo.
set /p choice="请输入选项 (1-4): "

if "%choice%"=="1" (
    echo.
    echo 开始运行完整流程...
    call npm start
) else if "%choice%"=="2" (
    echo.
    echo 生成HTML可视化页面...
    call npm run generate:html
    echo.
    echo ✓ 生成完成：questions-viewer.html
    echo 正在打开...
    start questions-viewer.html
) else if "%choice%"=="3" (
    echo.
    echo 测试文字稿生成...
    call npm run test:transcript
) else if "%choice%"=="4" (
    echo 退出
    exit /b 0
) else (
    echo 无效选项
    pause
    exit /b 1
)

echo.
echo ══════════════════════════════════════════════════════════════
echo ✓ 操作完成
echo.
pause
