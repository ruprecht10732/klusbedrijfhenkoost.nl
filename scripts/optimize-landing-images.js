const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

/**
 * Optimize specific images for the Deuren & Ramen Specialist 2.0 landing page
 * According to PRD requirements: WebP format, compressed, SEO-friendly filenames
 */
async function optimizeLandingImages() {
    const imagesDir = path.join(__dirname, '..', 'public', 'images');

    // Images specified in the PRD with their new SEO-friendly names
    const imagesToOptimize = [
        {
            original: 'dakraam-landing.png',
            newName: 'dakraam-geplaatst-lichte-zolder',
            alt: 'Een lichte zolderruimte na de plaatsing van een nieuw dakraam'
        },
        {
            original: 'deur-nieuw.png',
            newName: 'moderne-binnendeur-geplaatst-den-helder',
            alt: 'Een modern, strak afgehangen binnendeur, geplaatst door Henk Oost'
        },
        {
            original: 'houtrot-voor-na.png',
            newName: 'houtrot-reparatie-voor-na-den-helder',
            alt: 'Voor en na foto van een vakkundige houtrot reparatie aan een kozijn'
        },
        {
            original: 'safety door.png',
            newName: 'precisie-montage-deur-scharnier',
            alt: 'Vakman Henk Oost stelt met precisie een deurscharnier af voor optimale veiligheid'
        },
        {
            original: '20201110_115939.jpg',
            newName: 'klusbedrijf-henk-oost-den-helder',
            alt: 'Henk Oost, de vakkundige deuren en ramen specialist in Den Helder'
        }
    ];

    console.log('🔄 Starting image optimization for Deuren & Ramen Specialist 2.0...');

    let optimizedCount = 0;

    for (const imageConfig of imagesToOptimize) {
        const inputPath = path.join(imagesDir, imageConfig.original);
        const webpOutputPath = path.join(imagesDir, `${imageConfig.newName}.webp`);
        const jpgOutputPath = path.join(imagesDir, `${imageConfig.newName}.jpg`);

        if (!fs.existsSync(inputPath)) {
            console.warn(`⚠️  Original image not found: ${imageConfig.original}`);
            continue;
        }

        try {
            // Generate WebP version (primary format)
            await sharp(inputPath)
                .webp({
                    quality: 75,
                    effort: 6,
                    smartSubsample: true
                })
                .toFile(webpOutputPath);

            // Generate JPG fallback
            await sharp(inputPath)
                .jpeg({
                    quality: 80,
                    progressive: true,
                    mozjpeg: true
                })
                .toFile(jpgOutputPath);

            // Get file sizes for comparison
            const originalStats = fs.statSync(inputPath);
            const webpStats = fs.statSync(webpOutputPath);
            const jpgStats = fs.statSync(jpgOutputPath);

            const originalSizeKB = Math.round(originalStats.size / 1024);
            const webpSizeKB = Math.round(webpStats.size / 1024);
            const jpgSizeKB = Math.round(jpgStats.size / 1024);
            const webpSavings = Math.round(((originalStats.size - webpStats.size) / originalStats.size) * 100);

            console.log(`✅ Optimized: ${imageConfig.original}`);
            console.log(`   📁 WebP: ${imageConfig.newName}.webp (${webpSizeKB}KB, ${webpSavings}% smaller)`);
            console.log(`   📁 JPG:  ${imageConfig.newName}.jpg (${jpgSizeKB}KB)`);
            console.log(`   🎯 ALT:  "${imageConfig.alt}"`);
            console.log('');

            optimizedCount++;

        } catch (error) {
            console.error(`❌ Failed to optimize ${imageConfig.original}:`, error.message);
        }
    }

    console.log(`🎉 Successfully optimized ${optimizedCount} images for the landing page`);
    console.log(`📋 Next step: Update HTML to use <picture> elements with WebP + JPG fallbacks`);

    // Generate HTML snippet examples
    console.log('\n📝 Example HTML <picture> elements:');
    imagesToOptimize.forEach(img => {
        console.log(`
<picture>
    <source srcset="/images/${img.newName}.webp" type="image/webp">
    <img src="/images/${img.newName}.jpg" alt="${img.alt}" loading="lazy">
</picture>`);
    });
}

module.exports = { optimizeLandingImages };

// Run if called directly
if (require.main === module) {
    optimizeLandingImages().catch(console.error);
}
