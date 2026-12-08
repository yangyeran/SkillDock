@echo off
chcp 65001 >nul
cd /d "%~dp0"
set MODEL=%~dp0models\HY-MT1.5-1.8B-Q4_K_M.gguf
set SERVER=%~dp0runtime\llama-server.exe

if not exist "%SERVER%" (
  echo 未找到 llama-server.exe，请先运行 setup-translator.cmd
  pause
  exit /b 1
)
if not exist "%MODEL%" (
  echo 未找到模型文件，请先运行 setup-translator.cmd
  pause
  exit /b 1
)

echo 正在启动本地翻译模型（混元 HY-MT1.5-1.8B Q4_K_M）...
echo 服务地址: http://127.0.0.1:8080/v1
echo 首次加载模型需要几秒，看到 "server is listening" 即可在 SkillDock 中使用
echo 关闭此窗口即停止翻译服务
"%SERVER%" -m "%MODEL%" --host 127.0.0.1 --port 8080 -t 8 -c 4096 --no-webui
pause
