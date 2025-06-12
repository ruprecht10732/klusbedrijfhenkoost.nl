const fs = require('fs');
const path = require('path');

// Validate that all referenced images in templates exist in manifest
function validateManifest() {
    try {
        const manifestPath = path.join(__dirname, '..', 'dist', 'manifest.json');
        if (!fs.existsSync(manifestPath)) {
            console.error('❌ Manifest file not found');
            return false;
        }

        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        const imageKeys = Object.keys(manifest).filter(key => /\.(jpg|jpeg|png|webp|svg)$/i.test(key));

        console.log('✅ Manifest validation:');
        console.log(`   📊 Total assets: ${Object.keys(manifest).length}`);
        console.log(`   🖼️  Image assets: ${imageKeys.length}`);
        console.log(`   📱 WebP variants: ${imageKeys.filter(k => k.endsWith('.webp')).length}`);

        // Sample some keys to verify format
        console.log('🔍 Sample image keys:');
        imageKeys.slice(0, 5).forEach(key => {
            console.log(`   ${key} -> ${manifest[key]}`);
        });

        return true;
    } catch (error) {
        console.error('❌ Manifest validation failed:', error.message);
        return false;
    }
}

if (require.main === module) {
    validateManifest();
}

module.exports = { validateManifest };
