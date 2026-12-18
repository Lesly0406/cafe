@echo off
cd /d "%~dp0backend"
if not exist node_modules (
  echo Instalando dependencias del backend...
  call npm install
)
echo Iniciando API NestJS en http://localhost:3000/api
call npm run start:dev
pause
