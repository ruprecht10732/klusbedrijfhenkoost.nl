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

// Convert pageDataObject to an array of pages, excluding klus_pages for now
const mainPages = Object.keys(pageDataObject)
    .filter(key => key !== 'klus_pages')
    .map(key => pageDataObject[key]);

// Get klus_pages separately
const klusPages = Object.values(pageDataObject.klus_pages || {});

console.log("Starting sitemap generation...");

try {
    // 2. Filter Pages
    const mainSitemapPages = mainPages.filter(page => page && page.sitemap_include === true);

    // All klus_pages are included by default
    const klusSitemapPages = klusPages;

    const allSitemapPages = [...mainSitemapPages, ...klusSitemapPages];

    // 3. Construct URL Entries
    const urlEntries = allSitemapPages.map(page => {
        const loc = new URL(page.canonicalPath, ACTUAL_BASE_URL).href;

        // For klus_pages, we might not have all sitemap fields, so provide defaults
        const lastmod = page.sitemap_lastmod || new Date().toISOString().split('T')[0];
        const changefreq = page.sitemap_changefreq || 'monthly';
        const priority = page.sitemap_priority || '0.6';

        return `
  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
    }).join('');

    // 4. Generate XML Structure
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlEntries}
</urlset>`;

    // 5. Write to File
    const sitemapPath = path.join(__dirname, '../public/sitemap.xml');
    fs.writeFileSync(sitemapPath, sitemapXml.trim());

    console.log(`Successfully generated sitemap.xml with ${allSitemapPages.length} URLs.`);

} catch (error) {
    console.error("Error generating sitemap:", error.message);
    // For debugging, you might want the full error:
    // console.error(error);
}