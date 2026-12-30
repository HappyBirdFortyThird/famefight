@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo First-time setup: downloading the game libraries. This may take a few minutes.
  call npm install
  if errorlevel 1 (
    echo Setup failed. Check that Node.js is installed and your internet connection works.
    pause
    exit /b 1
  )
)
call npm run dev
pause
