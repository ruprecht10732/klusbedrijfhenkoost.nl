// scripts/generate-sitemap.js

// 1. Import necessary modules
const fs = require('fs');
const path = require('path');
const { URL } = require('url'); // For robust URL joining
const pageDataObject = require('../config/pageData.js');
const { BASE_URL: SEO_UTILS_BASE_URL } = require('../utils/seoUtils.js'); // As per instruction to acknowledge it

// For sitemap, ensure production BASE_URL
// Use environment variable if set, otherwise default to the production URL.
const ACTUAL_BASE_URL = process.env.BASE_URL || 'https://www.klusbedrijfhenkoost.nl';

// Convert pageDataObject to an array of pages
const pages = Object.values(pageDataObject);

console.log("Starting sitemap generation...");

try {
    // 2. Filter Pages
    const sitemapPages = pages.filter(page => page && page.sitemap_include === true);

    // 3. Construct URL Entries
    const urlEntries = sitemapPages.map(page => {
        const loc = new URL(page.canonicalPath, ACTUAL_BASE_URL).href;

        return `
  <url>
    <loc>${loc}</loc>
    <lastmod>${page.sitemap_lastmod}</lastmod>
    <changefreq>${page.sitemap_changefreq}</changefreq>
    <priority>${page.sitemap_priority}</priority>
  </url>`;
    }).join('');

    // 4. Generate XML Structure
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlEntries}
</urlset>`;

    // 5. Write to File
    const sitemapPath = path.join(__dirname, '../public/sitemap.xml');
    fs.writeFileSync(sitemapPath, sitemapXml.trim());

    console.log(`Successfully generated sitemap.xml with ${sitemapPages.length} URLs.`);

} catch (error) {
    console.error("Error generating sitemap:", error.message);
    // For debugging, you might want the full error:
    // console.error(error);
}