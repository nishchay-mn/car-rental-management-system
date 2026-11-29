@echo off
echo Starting ApexDrive Car Rental Management System...
start "ApexDrive Backend (Port 5000)" cmd /k "cd /d %~dp0backend && npm start"
timeout /t 3 /nobreak >nul
start "ApexDrive Frontend (Port 5173)" cmd /k "cd /d %~dp0frontend && npm run dev -- --host"
echo.
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:5173
pause
