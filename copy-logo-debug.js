const fs = require('fs');
const src = 'C:\\Users\\yeali\\.gemini\\antigravity\\brain\\aee771ea-6264-4d0f-a7bf-4ef1d392b622\\mentorconnect_logo_1774199600267.png';
const destApp = 'd:\\Antigravity\\mentorconnect-app\\assets\\logo.png';
const destAdmin = 'd:\\Antigravity\\mentorconnect-admin\\public\\logo.png';

let log = '';
try {
  log += 'Starting copy...\n';
  fs.copyFileSync(src, destApp);
  log += 'Copied to App assets successfully.\n';
  fs.copyFileSync(src, destAdmin);
  log += 'Copied to Admin public successfully.\n';
} catch (e) {
  log += 'ERROR: ' + e.message + '\n';
  log += e.stack + '\n';
}
fs.writeFileSync('d:\\Antigravity\\copy-log.txt', log);
