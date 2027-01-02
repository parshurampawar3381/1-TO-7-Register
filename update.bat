@echo off
cd /d "%~dp0"
if not exist www mkdir www
copy /Y *.html www >nul
copy /Y *.js www >nul
copy /Y *.css www >nul
call npm install
call npx cap sync android
echo.
echo ===== CHECK =====
findstr /C:"VERSION11" android\app\src\main\assets\public\admin.html >nul && echo FILES OK || echo FILES NOT COPIED
findstr /C:"github.io" android\app\src\main\assets\capacitor.config.json >nul && echo MODE: GITHUB - upload files to GitHub || echo MODE: APK FILES
pause
