// This script creates placeholder asset PNGs for Expo
// Run: node create-assets.js

const fs = require('fs');
const path = require('path');

// Minimal valid 1x1 purple PNG (89 bytes)
const purplePng = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108020000009001' +
  '2e00000000c4944415478016360f86cf8ff0700030201016568a3dd00000000' +
  '0049454e44ae426082', 'hex'
);

const assetsDir = path.join(__dirname, 'assets');
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir, { recursive: true });
}

['icon.png', 'favicon.png', 'adaptive-icon.png', 'splash.png'].forEach(name => {
  const filepath = path.join(assetsDir, name);
  if (!fs.existsSync(filepath)) {
    fs.writeFileSync(filepath, purplePng);
    console.log(`  ✅ Created ${name}`);
  } else {
    console.log(`  ⏭️  ${name} already exists`);
  }
});

console.log('\nDone! Assets directory ready.');
