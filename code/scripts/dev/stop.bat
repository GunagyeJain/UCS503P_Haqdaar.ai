@echo off
REM Stops the Haqdaar.ai API, citizen site and curator console.
cd /d "%~dp0..\.."
set "REPO_ROOT=%CD%"
echo Stopping API, citizen site and console (ports 4000, 3001, 3000)...
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":4000 " ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>&1
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3001 " ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>&1
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3000 " ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>&1
echo Done. (Postgres keeps running; "docker compose down" stops the Docker one.)
