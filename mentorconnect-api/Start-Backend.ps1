# MentorConnect Backend - Docker & DB Setup Script

Write-Host "=========================================="
Write-Host "  Starting MentorConnect Backend...       "
Write-Host "=========================================="
Write-Host ""

$rootDir = "d:\Antigravity\mentorconnect-api"
Set-Location $rootDir

# 1. Start Docker Containers
Write-Host "[1/4] Starting PostgreSQL and Redis via Docker..."
docker compose up -d

Write-Host "Waiting 5 seconds for PostgreSQL to initialize..."
Start-Sleep -Seconds 5

# 2. Setup .env file
if (-not (Test-Path "$rootDir\.env")) {
    Write-Host "[2/4] Creating .env file..."
    Copy-Item "$rootDir\.env.example" "$rootDir\.env"
} else {
    Write-Host "[2/4] .env file already exists."
}

# 3. Run Prisma Migrations and Seed
Write-Host "[3/4] Running Database Migrations..."
npx prisma migrate dev --name init

Write-Host ""
Write-Host "[4/4] Seeding Database with test Data..."
npm run prisma:seed

Write-Host ""
Write-Host "=========================================="
Write-Host "  Database is Ready! Starting Server...   "
Write-Host "=========================================="
Write-Host ""

# 4. Start NestJS Server
npm run start:dev
