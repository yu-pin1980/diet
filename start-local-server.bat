@echo off
start "AI Diet Coach Server" powershell -NoExit -ExecutionPolicy Bypass -File "%~dp0start-local-server.ps1"
