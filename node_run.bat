@echo off
chcp 54936 >nul 2>&1
title Question Bank Browser (Node.js)
cls
echo ===============================================
echo    Amateur Radio Question Bank Browser
echo               (Node.js Version)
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
echo Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo Node.js not found! Please install Node.js first.
    echo Download from: https://nodejs.org/
    pause
    goto menu
)

echo Starting Node.js server at http://localhost:8080
echo Press Ctrl+C to stop
echo.
start "" "http://localhost:8080"
node -e "const http=require('http'),fs=require('fs'),path=require('path'),url=require('url');const mimeTypes={'html':'text/html','js':'text/javascript','css':'text/css','csv':'text/csv','jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','gif':'image/gif','ico':'image/x-icon'};http.createServer((req,res)=>{let pathname=url.parse(req.url).pathname;if(pathname==='/') pathname='/index.html';const filePath=path.join(__dirname,pathname);fs.readFile(filePath,(err,data)=>{if(err){res.writeHead(404,{'Content-Type':'text/html'});res.end('<h1>404 Not Found</h1>');return;}const ext=path.extname(filePath).slice(1);const mimeType=mimeTypes[ext]||'application/octet-stream';res.writeHead(200,{'Content-Type':mimeType});res.end(data);});}).listen(8080,()=>console.log('Server running at http://localhost:8080'));"
goto end

:error
echo Invalid choice!
pause
cls
goto menu

:exit
echo Thanks!
pause
exit

:menu
cls
echo ===============================================
echo    Amateur Radio Question Bank Browser
echo               (Node.js Version)
echo ===============================================
echo.
echo [1] Start Browser
echo [2] Exit
echo.
set /p choice=Choice (1/2): 

if "%choice%"=="1" goto start
if "%choice%"=="2" goto exit
goto error

:end
pause
exit