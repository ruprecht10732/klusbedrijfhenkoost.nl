const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

/**
 * Generate WebP versions of all images in the dist/images directory
 * This runs after Webpack has processed the images
 */
async function generateWebPFiles() {
    const imagesDir = path.join(__dirname, '..', 'dist', 'images');
    const manifestPath = path.join(__dirname, '..', 'dist', 'manifest.json');

    if (!fs.existsSync(imagesDir)) {
        console.log('❌ Images directory not found:', imagesDir);
        return;
    }

    console.log('🔄 Starting WebP generation for new system...');

    // Read existing manifest
    let manifest = {};
    if (fs.existsSync(manifestPath)) {
        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    }

    const files = fs.readdirSync(imagesDir);
    const imageFiles = files.filter(file =>
        /\.(jpe?g|png)$/i.test(file) && !file.includes('.webp')
    );

    let webpCount = 0;

    for (const file of imageFiles) {
        const inputPath = path.join(imagesDir, file);
        const nameWithoutExt = path.parse(file).name;
        const webpFileName = `${nameWithoutExt}.webp`;
        const outputPath = path.join(imagesDir, webpFileName);

        try {
            // Generate WebP
            await sharp(inputPath)
                .webp({ quality: 75, effort: 6 })
                .toFile(outputPath);

            webpCount++;

            // Add to manifest with consistent naming
            const webpUrl = `/images/${webpFileName}`;
            manifest[`images/${webpFileName}`] = webpUrl;
            manifest[webpUrl] = webpUrl;
            manifest[webpUrl.substring(1)] = webpUrl; // without leading slash

            console.log(`✅ Generated: ${webpFileName}`);

        } catch (error) {
            console.error(`❌ Failed to generate WebP for ${file}:`, error.message);
        }
    }

    // Update manifest
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    console.log(`🎉 Generated ${webpCount} WebP files for new system`);
    console.log(`📝 Updated manifest with new WebP entries`);
}

module.exports = { generateWebPFiles };

// Run if called directly
if (require.main === module) {
    generateWebPFiles().catch(console.error);
}
