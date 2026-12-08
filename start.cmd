@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo SkillDock 启动中...
echo 请打开下方 SkillDock 实际输出的地址
echo 端口被占用时会自动向后查找
node server.js
pause
