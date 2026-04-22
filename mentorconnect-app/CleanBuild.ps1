# MentorConnect - Aggressive Cache Wipe & Rebuild
# Run this script if the web bundler is serving stale/removed packages

Write-Host "=========================================="
Write-Host "  Nuking Expo Cache & Node Modules... "
Write-Host "=========================================="
Write-Host ""

# 1. Kill any running node processes that might lock files
Write-Host "[1/5] Stopping existing Metro servers..."
Stop-Process -Name "node" -Force -ErrorAction SilentlyContinue

$rootDir = "d:\Antigravity\mentorconnect-app"
Set-Location $rootDir

# 2. Delete cache and modules
Write-Host "[2/5] Deleting node_modules..."
if (Test-Path "$rootDir\node_modules") { Remove-Item -Recurse -Force "$rootDir\node_modules" }

Write-Host "[3/5] Deleting .expo cache..."
if (Test-Path "$rootDir\.expo") { Remove-Item -Recurse -Force "$rootDir\.expo" }

Write-Host "[4/5] Deleting package-lock.json..."
if (Test-Path "$rootDir\package-lock.json") { Remove-Item -Force "$rootDir\package-lock.json" }

# 3. Clean reinstall
Write-Host "[5/5] Reinstalling clean dependencies..."
npm install

Write-Host ""
Write-Host "=========================================="
Write-Host "  Clean complete! Starting server...  "
Write-Host "=========================================="
Write-Host ""

# 4. Start Expo with clear cache flag
npx expo start --clear --web
