@echo off
echo.
echo ===================================
echo  MentorConnect Full Setup Script
echo ===================================
echo.

echo [1/6] Creating assets directory...
if not exist "d:\Antigravity\mentorconnect-app\assets" mkdir "d:\Antigravity\mentorconnect-app\assets"

echo [2/6] Creating placeholder asset files...
cd /d d:\Antigravity\mentorconnect-app
node create-assets.js

echo [3/6] Cleaning old node_modules...
if exist "d:\Antigravity\mentorconnect-app\node_modules" rd /s /q "d:\Antigravity\mentorconnect-app\node_modules"
if exist "d:\Antigravity\mentorconnect-app\package-lock.json" del "d:\Antigravity\mentorconnect-app\package-lock.json"

echo [4/6] Installing fresh dependencies...
cd /d d:\Antigravity\mentorconnect-app
call npm install

echo [5/6] Clearing Expo cache...
if exist ".expo" rd /s /q ".expo"

echo.
echo ===================================
echo  Setup Complete!
echo ===================================
echo.
echo Now run:  npx expo start --clear
echo.
pause
