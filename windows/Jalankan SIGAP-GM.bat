@echo off
title SIGAP-GM
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows\sigap-server.ps1"
if errorlevel 1 pause
