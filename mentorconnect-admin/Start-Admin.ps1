# MentorConnect Admin Panel Setup

Write-Host "=========================================="
Write-Host "  Starting MentorConnect Admin Panel...   "
Write-Host "=========================================="
Write-Host ""

$rootDir = "d:\Antigravity\mentorconnect-admin"
Set-Location $rootDir

Write-Host "[1/2] Installing Dependencies (Next.js, Tailwind, Lucide)..."
npm install

Write-Host ""
Write-Host "[2/2] Starting Next.js Development Server..."
Write-Host "The dashboard will be available at http://localhost:3001"
Write-Host ""

npm run dev -- -p 3001
