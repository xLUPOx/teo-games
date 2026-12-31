@echo off
chcp 65001 >nul
title Undaunted 40K
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto manca_node
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)"
if errorlevel 1 goto manca_node
if not exist "node_modules\ws\package.json" call npm install --omit=dev --no-audit --no-fund
node server\server.mjs --pubblico --apri
pause
exit /b

:manca_node
echo.
echo   Serve Node.js versione 20 o piu' nuova.
echo   Scaricalo da https://nodejs.org ^(versione LTS^), installalo e riprova.
echo.
pause
