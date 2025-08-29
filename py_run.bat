@echo off
title Question Bank Browser
cls
echo ===============================================
echo    Amateur Radio Question Bank Browser
echo ===============================================
echo.
echo [1] Start Browser
echo [2] Exit
echo.
set /p choice=Choice (1/2): 

if "%choice%"=="1" goto start
if "%choice%"=="2" goto exit
goto error

:start
echo.
echo Checking Python...
python --version >nul 2>&1
if errorlevel 1 (
    echo Python not found, opening directly...
    start "" "index.html"
    goto end
)

echo Starting server at http://localhost:8080
echo Press Ctrl+C to stop
echo.
start "" "http://localhost:8080"
python -m http.server 8080
goto end

:error
echo Invalid choice!
pause
cls
goto start

:exit
echo Thanks!
pause
exit

:end
pause
exit