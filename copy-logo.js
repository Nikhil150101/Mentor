const fs = require('fs');
const path = require('path');

const srcLogo = 'C:\\Users\\yeali\\.gemini\\antigravity\\brain\\aee771ea-6264-4d0f-a7bf-4ef1d392b622\\mentorconnect_logo_1774199600267.png';

// Copy to Admin Panel
const adminPublic = path.join('d:', 'Antigravity', 'mentorconnect-admin', 'public');
if (!fs.existsSync(adminPublic)) fs.mkdirSync(adminPublic, { recursive: true });
fs.copyFileSync(srcLogo, path.join(adminPublic, 'logo.png'));
console.log('Logo copied to Admin');

// Copy to Mobile App
const appAssets = path.join('d:', 'Antigravity', 'mentorconnect-app', 'assets');
if (!fs.existsSync(appAssets)) fs.mkdirSync(appAssets, { recursive: true });
fs.copyFileSync(srcLogo, path.join(appAssets, 'logo.png'));
console.log('Logo copied to Mobile App');
