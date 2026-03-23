@echo off
title Pi-Mathematics CBC Academy
color 0A

echo.
echo  ==========================================
echo   pi  Pi-Mathematics CBC Academy
echo   Mode: OFFLINE  -  No internet needed
echo  ==========================================
echo.

:: Check if Ollama is installed
where ollama >nul 2>&1
if errorlevel 1 (
    echo  ERROR: Ollama is not installed.
    echo  Download from: ollama.com/download
    pause
    exit /b 1
)

:: Check if Python is installed
where python >nul 2>&1
if errorlevel 1 (
    echo  ERROR: Python is not installed.
    echo  Download from: python.org/downloads
    pause
    exit /b 1
)

:: Check if the model exists
ollama list 2>nul | findstr "pi-math-aluga" >nul
if errorlevel 1 (
    echo  NOTE: pi-math-aluga model not found.
    echo  Setting it up now...
    cd /d C:\pi-mathematics\model
    ollama create pi-math-aluga -f Modelfile
    if errorlevel 1 (
        echo  ERROR: Could not create model. Check Modelfile exists.
        pause
        exit /b 1
    )
)

echo  Starting services...
echo.

:: 1. Start Ollama AI engine in background
echo  [1/3] Starting Ollama AI engine...
start "Ollama - Pi-Math AI" /min cmd /c "ollama serve"
timeout /t 4 /nobreak >nul

:: 2. Start the backend API server
echo  [2/3] Starting Pi-Mathematics server...
start "Pi-Math Backend" /min cmd /c "cd /d C:\pi-mathematics\backend && python main.py"
timeout /t 3 /nobreak >nul

:: 3. Get local IP address
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
    set LOCAL_IP=%%a
    goto :found_ip
)
:found_ip
set LOCAL_IP=%LOCAL_IP: =%

:: 4. Open browser
echo  [3/3] Opening Pi-Mathematics in browser...
timeout /t 2 /nobreak >nul
start "" "http://localhost:8000"

echo.
echo  ==========================================
echo   Pi-Mathematics is RUNNING!
echo.
echo   Your PC:      http://localhost:8000
echo   Students:     http://%LOCAL_IP%:8000
echo   (Students must be on same WiFi/hotspot)
echo.
echo   Press Ctrl+C or close this window to stop
echo  ==========================================
echo.

:: Keep running until user stops
:loop
timeout /t 60 /nobreak >nul
goto loop
