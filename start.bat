@echo off
echo.
echo  ================================================
echo   一花ガチャ  ICHICA GACHA  ^|^|  Starting...
echo  ================================================
echo.

REM Start backend server
start "Ichica Gacha - Backend" cmd /k "cd /d %~dp0server && node index.js"

REM Wait 2 seconds for backend to initialize
timeout /t 2 /nobreak > nul

REM Start frontend dev server
start "Ichica Gacha - Frontend" cmd /k "cd /d %~dp0client && npm run dev"

echo.
echo  Backend:  http://localhost:3001
echo  Frontend: http://localhost:5173
echo.
echo  Opening browser...
timeout /t 3 /nobreak > nul
start http://localhost:5173
