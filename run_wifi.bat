@echo off
cd /d "%~dp0"
py -m pip install -r requirements.txt
set /p APP_PASSWORD=Set app password: 
set HOST=0.0.0.0
echo.
echo On mobile open  http://IPv4-ADDRESS:8765
ipconfig | findstr IPv4
py app.py
pause
