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
      }      if (ext === '.jpg' || ext === '.jpeg') {
        try {
          // Wrapped in try-catch to handle any errors during processing
          try {
            // Use sharp with failOnError set to false to avoid crashing on corrupt images
            await sharp(inputPath, { failOnError: false })
              .rotate() // Auto-rotate based on EXIF
              .jpeg({ quality: 90 }) // Adjust quality as needed
              .toFile(outputPath);
            console.log(`Processed and rotated (if needed): ${file}`);
            processedCount++;
          } catch (sharpErr) {
            // If sharp processing fails, just copy the file
            await fs.copyFile(inputPath, outputPath);
            console.log(`Sharp processing failed for ${file}, copied directly: ${sharpErr.message}`);
            copiedCount++;
          }
        } catch (err) {
          console.error(`Error handling ${file}: ${err.message}. Attempting direct copy.`);
          try {
            // Last resort - try direct copy
            await fs.copyFile(inputPath, outputPath);
            console.log(`Directly copied ${file} after error`);
            copiedCount++;
          } catch (copyErr) {
            console.error(`Failed to copy ${file}: ${copyErr.message}`);
          }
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