@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title NEOGRAD - Riftblade Zero
py -3 -c "import sys" >nul 2>&1
if not errorlevel 1 (
    py -3 start.py
    goto done
)
python -c "import sys; assert sys.version_info.major == 3" >nul 2>&1
if not errorlevel 1 (
    python start.py
    goto done
)
python3 -c "import sys" >nul 2>&1
if not errorlevel 1 (
    python3 start.py
    goto done
)
echo Python 3 не найден.
echo Для запуска установи Python 3 с https://www.python.org/downloads/
echo Затем снова запусти start.bat. Интернета для самой игры не нужно.
echo Не открывай index.html двойным щелчком: браузер блокирует загрузку ресурсов.
echo Инструкция также находится в README.md.
pause
exit /b 1
:done
if errorlevel 1 pause
endlocal
