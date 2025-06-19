/**
 * This file's purpose is to make Webpack aware of all images in the public/images directory.
 * It imports them so they can be processed by loaders and plugins.
 * Modified to be compatible with WebP generation.
 */




function importAll(r) {
    const images = {};
    r.keys().forEach((item, index) => {
        images[item.replace('./', '')] = r(item);
    });
    return images;
}


const images = importAll(
    require.context('../../public/images', true, /\.(png|jpe?g|svg|gif|webp)$/)
);


module.exports = images;
