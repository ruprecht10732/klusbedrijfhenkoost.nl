const fs = require('fs');
const path = require('path');
const pageData = require('../config/pageData');
const locationsData = require('../config/page-data/locations');

const routes = new Set();

// Add static pages
routes.add('/');
routes.add('/diensten');
routes.add('/over-mij');
routes.add('/contact');
routes.add('/offerte-aanvragen');
routes.add('/werkgebied');
routes.add('/privacybeleid');
routes.add('/algemene-voorwaarden');
routes.add('/cookie-beleid');
routes.add('/thank-you');
routes.add('/kleine-klussen-den-helder');

// Add main service pages
for (const key in pageData) {
    if (pageData[key] && pageData[key].canonicalPath && !key.includes('klus_pages')) {
        routes.add(pageData[key].canonicalPath);
    }
}

// Add "klus" pages
for (const slug in pageData.klus_pages) {
    routes.add(`/klus/${slug}`);
}

// Add hyperlocal "klus" pages
for (const klusSlug in pageData.klus_pages) {
    for (const locationSlug in locationsData) {
        routes.add(`/klus/${klusSlug}/${locationSlug}`);
    }
}

const outputPath = path.join(__dirname, '..', 'all_routes.json');
fs.writeFileSync(outputPath, JSON.stringify(Array.from(routes), null, 2));

console.log(`Generated ${routes.size} unique routes and saved to all_routes.json`);