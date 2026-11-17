@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title NEOGRAD - Patch Installer
if not exist "tools\apply_patch.ps1" (
    echo [ERROR] tools\apply_patch.ps1 not found. Extract the full archive.
    pause
    exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\apply_patch.ps1"
if errorlevel 1 (
    echo [ERROR] Patch failed. See the message above.
    pause
    exit /b 1
)
echo Patch complete.
pause
endlocal
