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
echo Python 3 не найден. Можно открыть index.html напрямую.
echo Для надёжного сохранения установи Python 3 и повтори запуск.
start "" "index.html"
:done
if errorlevel 1 pause
endlocal
