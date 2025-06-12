/**
 * This file's purpose is to make Webpack aware of all images in the public/images directory.
 * It imports them so they can be processed by loaders and plugins.
 * Modified to be compatible with WebP generation.
 */

// Import images individually to trigger proper asset processing
// This approach should work better with ImageMinimizerPlugin generators

function importAll(r) {
    const images = {};
    r.keys().forEach((item, index) => {
        images[item.replace('./', '')] = r(item);
    });
    return images;
}

// Use require.context to dynamically import all images.
const images = importAll(
    require.context('../../public/images', true, /\.(png|jpe?g|svg|gif|webp)$/)
);

// Export the images object so webpack can track dependencies properly
module.exports = images;
