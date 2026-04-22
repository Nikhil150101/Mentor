const fs = require('fs');

const src = 'C:\\Users\\yeali\\.gemini\\antigravity\\brain\\aee771ea-6264-4d0f-a7bf-4ef1d392b622\\mentorconnect_logo_1774199600267.png';
const destApp = 'd:\\Antigravity\\mentorconnect-app\\assets\\logo.png';
const destAdmin = 'd:\\Antigravity\\mentorconnect-admin\\public\\logo.png';

try {
  fs.copyFileSync(src, destApp);
  console.log('Successfully copied to App assets');
  fs.copyFileSync(src, destAdmin);
  console.log('Successfully copied to Admin public');
} catch (e) {
  console.error('Error copying:', e);
}
