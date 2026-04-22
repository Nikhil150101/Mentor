// Simple script to test if the web bundler can resolve entry
const { execSync } = require('child_process');
try {
  console.log('Testing Expo Web Export...');
  execSync('npx expo export -p web', { stdio: 'inherit' });
  console.log('Success!');
} catch (e) {
  console.error('Export failed!');
}
