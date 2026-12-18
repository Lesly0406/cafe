@echo off
cd /d "%~dp0frontend"
if not exist node_modules (
  echo Instalando dependencias del frontend...
  call npm install
)
echo Iniciando React en http://localhost:5173
call npm run dev
pause
