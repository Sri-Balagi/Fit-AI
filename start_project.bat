@echo off
echo ============================================================
echo  Fitness Advisor - Startup Script
echo ============================================================

echo [0/3] Stopping any old running services...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :11434') do taskkill /f /pid %%a 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000') do taskkill /f /pid %%a 2>nul
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000') do taskkill /f /pid %%a 2>nul
timeout /t 2 /nobreak >nul

echo [1/3] Starting Ollama (AI Model Server)...
start "Ollama Service" /min ollama serve
timeout /t 2 /nobreak >nul

echo [2/3] Starting Edge Backend (Flask on port 8000)...
start "Backend Service" cmd /k "cd /d %~dp0backend && venv_win\Scripts\activate && python app.py"

timeout /t 3 /nobreak >nul

echo [3/3] Starting Frontend (Development Mode)...
start "Frontend Service" cmd /k "cd /d %~dp0 && npm run dev"

echo.
echo ============================================================
echo  All services started!
echo  - Frontend:  http://localhost:3000
echo  - Backend:   http://localhost:8000
echo  - Ollama:    http://localhost:11434
echo ============================================================
echo  Close the individual command windows to stop each service.
pause
