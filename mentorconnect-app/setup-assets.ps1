# MentorConnect App Setup Script
# Run this once to copy the app icon to all required locations

$sourcePng = "C:\Users\yeali\.gemini\antigravity\brain\aee771ea-6264-4d0f-a7bf-4ef1d392b622\mentorconnect_icon_1774194419172.png"
$assetsDir = "d:\Antigravity\mentorconnect-app\assets"

# Create assets directory
New-Item -ItemType Directory -Path $assetsDir -Force | Out-Null

# Copy icon to all required names
Copy-Item $sourcePng -Destination "$assetsDir\icon.png" -Force
Copy-Item $sourcePng -Destination "$assetsDir\favicon.png" -Force
Copy-Item $sourcePng -Destination "$assetsDir\adaptive-icon.png" -Force
Copy-Item $sourcePng -Destination "$assetsDir\splash.png" -Force

Write-Host "✅ Assets created successfully!" -ForegroundColor Green
Write-Host "`nNext steps:"
Write-Host "  cd d:\Antigravity\mentorconnect-app"
Write-Host "  npx expo start"
