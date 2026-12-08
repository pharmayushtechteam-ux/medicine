@echo off
title Medicine Courier Pro - Localhost Server
cd /d "%~dp0"
echo Starting Medicine Courier Pro on http://localhost:8080 ...
start "" "http://localhost:8080"
node server.mjs
pause
