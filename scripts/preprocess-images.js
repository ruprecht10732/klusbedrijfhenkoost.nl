// scripts/preprocess-images.js
const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

const inputDir = path.join(__dirname, '..', 'public', 'images');
const outputDir = path.join(__dirname, '..', 'temp', 'images');

async function preprocessImages() {
  console.log(`Starting image preprocessing from ${inputDir} to ${outputDir}...`);
  try {
    // Ensure output directory exists
    await fs.mkdir(outputDir, { recursive: true });
    console.log(`Ensured output directory exists: ${outputDir}`);

    const files = await fs.readdir(inputDir);
    console.log(`Found ${files.length} files in ${inputDir}`);

    let processedCount = 0;
    let copiedCount = 0;

    for (const file of files) {
      const inputPath = path.join(inputDir, file);
      const outputPath = path.join(outputDir, file);
      const ext = path.extname(file).toLowerCase();

      const stats = await fs.stat(inputPath);
      if (stats.isDirectory()) {
        console.log(`Skipping directory: ${file}`);
        continue; // Skip directories
      }

      if (ext === '.jpg' || ext === '.jpeg') {
        try {
          // Rotate based on EXIF, encode as JPEG, save to output
          // Saving via sharp typically resets/strips orientation EXIF
          await sharp(inputPath)
            .rotate() // Auto-rotate based on EXIF
            .jpeg({ quality: 90 }) // Adjust quality as needed
            .toFile(outputPath);
          console.log(`Processed and rotated (if needed): ${file}`);
          processedCount++;
        } catch (err) {
          console.error(`Error processing ${file}: ${err.message}. Copying instead.`);
          // Fallback: Copy if sharp fails
          await fs.copyFile(inputPath, outputPath);
          copiedCount++;
        }
      } else {
        // Copy non-JPG files directly
        await fs.copyFile(inputPath, outputPath);
        console.log(`Copied non-JPG file: ${file}`);
        copiedCount++;
      }
    }
    console.log(`\nImage preprocessing complete.`);
    console.log(`- Processed (rotated/re-encoded JPGs): ${processedCount}`);
    console.log(`- Copied directly (non-JPGs/errors): ${copiedCount}`);

  } catch (error) {
    console.error('Error during image preprocessing:', error);
    process.exit(1); // Exit with error code
  }
}

preprocessImages();