// scripts/preprocess-images.js
const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

const sourceImagesDir = path.join(__dirname, '..', 'public', 'images'); // Where original images are
// Output to a directory that webpack will process.
// Files will be placed under 'images' subdirectory here to match manifest key structure.
const stagingDirForWebpack = path.join(__dirname, '..', 'public', 'processed_images');

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function processFile(filePath, relativePathFromSource) {
  const fileName = path.basename(filePath);
  const ext = path.extname(fileName).toLowerCase();
  const baseName = path.basename(fileName, ext);

  // Construct output paths within stagingDirForWebpack/images/...
  const outputDirForFile = path.join(stagingDirForWebpack, 'images', path.dirname(relativePathFromSource));
  await ensureDir(outputDirForFile);

  const originalOutputPath = path.join(outputDirForFile, fileName);
  const webpOutputPath = path.join(outputDirForFile, `${baseName}.webp`);

  // Log paths relative to the 'images' root for clarity (matching manifest keys)
  const loggableRelativePath = path.join('images', relativePathFromSource);
  const loggableWebPPath = path.join('images', path.dirname(relativePathFromSource), `${baseName}.webp`);

  if (ext === '.jpg' || ext === '.jpeg' || ext === '.png') {
    // Process Original (JPG/PNG)
    try {
      const imageProcessor = sharp(filePath, { failOnError: false }).rotate();
      if (ext === '.jpg' || ext === '.jpeg') {
        await imageProcessor.jpeg({ quality: 90 }).toFile(originalOutputPath);
      } else { // .png
        await imageProcessor.png({ quality: 90 }).toFile(originalOutputPath);
      }
      console.log(`Processed original: ${loggableRelativePath}`);
    } catch (err) {
      console.warn(`Sharp failed to process original ${loggableRelativePath}: ${err.message}. Attempting to copy instead.`);
      try {
        await fs.copyFile(filePath, originalOutputPath);
        console.log(`Copied original (due to error): ${loggableRelativePath}`);
      } catch (copyErr) {
        console.error(`Failed to copy original ${loggableRelativePath} after error: ${copyErr.message}`);
      }
    }

    // Generate WebP from original source file
    try {
      await sharp(filePath, { failOnError: false }) // Use original file path as source
        .rotate()
        .webp({ quality: 80 })
        .toFile(webpOutputPath);
      console.log(`Generated WebP: ${loggableWebPPath}`);
    } catch (err) {
      // If WebP generation fails, log it. The original (processed or copied) should still exist.
      console.warn(`Sharp failed to generate WebP for ${loggableRelativePath}: ${err.message}`);
    }

  } else {
    // Copy other files directly (e.g., SVG, GIF, MP4)
    try {
      await fs.copyFile(filePath, originalOutputPath);
      console.log(`Copied (non-JPG/PNG): ${loggableRelativePath}`);
    } catch (copyErr) {
      console.error(`Failed to copy ${loggableRelativePath}: ${copyErr.message}`);
    }
  }
}

async function walkDirAndProcessFiles(inputDirPath, relativeSubDir = '') {
  const entries = await fs.readdir(inputDirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(inputDirPath, entry.name);
    // currentRelativePath is relative to the initial sourceImagesDir
    const currentRelativePath = path.join(relativeSubDir, entry.name);
    if (entry.isDirectory()) {
      await walkDirAndProcessFiles(fullPath, currentRelativePath);
    } else if (entry.isFile()) {
      await processFile(fullPath, currentRelativePath);
    }
  }
}

async function preprocessImages() {
  console.log(`Starting image preprocessing...`);
  const finalOutputDir = path.join(stagingDirForWebpack, 'images'); // This is where files will actually go

  console.log(`Source directory: ${sourceImagesDir}`);
  console.log(`Target staging directory for processed images: ${finalOutputDir}`);

  try {
    // Clean the target directory to ensure no stale files
    await fs.rm(finalOutputDir, { recursive: true, force: true });
    console.log(`Cleaned target directory: ${finalOutputDir}`);
    await ensureDir(finalOutputDir); // Recreate it
    console.log(`Ensured target directory exists: ${finalOutputDir}`);

    await walkDirAndProcessFiles(sourceImagesDir); // Start walking from the root of source images

    console.log(`\nImage preprocessing complete.`);
    console.log(`Processed images and WebP versions are in ${finalOutputDir}`);
    console.log(`Webpack should be configured to pick up assets from ${stagingDirForWebpack}, specifically its 'images' subdirectory.`);

  } catch (error) {
    console.error('Error during image preprocessing:', error);
    process.exit(1); // Exit with error code
  }
}

preprocessImages();