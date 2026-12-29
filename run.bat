@echo off
cd /d "%~dp0"
py -m pip install requests openpyxl beautifulsoup4
py app.py
pause
