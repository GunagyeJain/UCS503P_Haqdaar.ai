@echo off
REM ============================================================
REM  Haqdaar.ai: dev launcher (Windows)
REM
REM  Builds the API, applies migrations, and starts:
REM    API              http://localhost:4000/api
REM    Citizen site     http://localhost:3001
REM    Curator console  http://localhost:3000
REM  The database must already be running (local Postgres, or
REM  "docker compose up -d"). Build the corpus once with
REM  "npm run scrape" and "npm run ingest" in apps\api.
REM ============================================================
setlocal
cd /d "%~dp0..\.."
set "REPO_ROOT=%CD%"

where node >nul 2>&1 || (echo   ! node not found in PATH & goto :fail)
where pnpm >nul 2>&1 || (echo   ! pnpm not found in PATH & goto :fail)
if not exist .env (
  echo   ! .env not found. Copy .env.example to .env and fill it in.
  goto :fail
)

echo === [1/4] API dependencies and build ===
pushd apps\api
if not exist node_modules call npm install || (popd & goto :fail)
call npm run build || (popd & goto :fail)
echo === [2/4] Database migrations ===
call npm run migrate || (popd & goto :fail)
popd

echo === [3/4] Web dependencies (first run only) ===
if not exist apps\caller-site\node_modules (pushd apps\caller-site & call npm install & popd)
if not exist apps\web\node_modules (pushd apps\web & call pnpm install & popd)

echo === [4/4] Starting services ===
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":4000 " ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>&1
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3001 " ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>&1
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3000 " ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>&1
start "Haqdaar API" cmd /k "cd /d %REPO_ROOT%\apps\api && npm start"
start "Haqdaar citizen site" cmd /k "cd /d %REPO_ROOT%\apps\caller-site && npx next dev -p 3001"
start "Haqdaar curator console" cmd /k "cd /d %REPO_ROOT%\apps\web && pnpm dev"

echo.
echo   Ready in a few seconds:
echo     Citizen site     http://localhost:3001
echo     Curator console  http://localhost:3000
echo     API health       http://localhost:4000/api/health
timeout /t 6 /nobreak >nul
rundll32 url.dll,FileProtocolHandler http://localhost:3001
goto :eof

:fail
echo.
echo === Startup failed. See the messages above. ===
pause
exit /b 1
