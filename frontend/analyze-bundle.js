const fs = require('fs');
const path = require('path');

// Read the asset manifest to understand the bundle structure
const manifestPath = path.join(__dirname, 'build', 'asset-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

console.log('Bundle Analysis:');
console.log('===============');

// Get file sizes
const buildDir = path.join(__dirname, 'build', 'static', 'js');
const files = fs.readdirSync(buildDir);

const fileSizes = files
  .filter(file => file.endsWith('.js'))
  .map(file => {
    const filePath = path.join(buildDir, file);
    const stats = fs.statSync(filePath);
    return {
      name: file,
      size: stats.size,
      sizeKB: (stats.size / 1024).toFixed(2)
    };
  })
  .sort((a, b) => b.size - a.size);

console.log('\nJavaScript Files (sorted by size):');
fileSizes.forEach(file => {
  console.log(`${file.name}: ${file.sizeKB} KB`);
});

const totalSize = fileSizes.reduce((sum, file) => sum + file.size, 0);
console.log(`\nTotal JS Size: ${(totalSize / 1024).toFixed(2)} KB`);

// Analyze manifest for chunk mapping
console.log('\nAsset Manifest:');
console.log(JSON.stringify(manifest, null, 2));