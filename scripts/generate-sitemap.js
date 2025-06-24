const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const pageDataObject = require('../config/pageData.js');
const locationsData = require('../config/page-data/locations.js');
const { BASE_URL: SEO_UTILS_BASE_URL } = require('../utils/seoUtils.js');

const ACTUAL_BASE_URL = process.env.BASE_URL || 'https://klusbedrijfhenkoost.nl';

const mainPages = Object.keys(pageDataObject)
  .filter(key => key !== 'klus_pages')
  .map(key => pageDataObject[key]);

const klusPages = Object.values(pageDataObject.klus_pages || {});

console.log("Starting sitemap generation...");

try {

  const mainSitemapPages = mainPages.filter(page => page && page.sitemap_include === true);

  const klusSitemapPages = klusPages;

  const allSitemapPages = [...mainSitemapPages, ...klusSitemapPages];

  let urlEntries = allSitemapPages.map(page => {
    const loc = new URL(page.canonicalPath, ACTUAL_BASE_URL).href;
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

  const locationSlugs = Object.keys(locationsData);
  const lastmod = new Date().toISOString().split('T')[0];
  const changefreq = 'monthly';
  const priority = '0.8';

  const locationUrlEntries = locationSlugs.flatMap(slug => {
    const timmermanLoc = new URL(`/timmerman/${slug}`, ACTUAL_BASE_URL).href;
    const kleineKlussenLoc = new URL(`/kleine-klussen/${slug}`, ACTUAL_BASE_URL).href;

    return [
      `
  <url>
    <loc>${timmermanLoc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
      `
  <url>
    <loc>${kleineKlussenLoc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
    ];
  }).join('');

  urlEntries += locationUrlEntries;

  const serviceSlugs = Object.keys(pageDataObject.klus_pages);
  const hyperLocalUrlEntries = serviceSlugs.flatMap(serviceSlug =>
    locationSlugs.map(locationSlug => {
      const loc = new URL(`/klus/${serviceSlug}/${locationSlug}`, ACTUAL_BASE_URL).href;
      return `
  <url>
    <loc>${loc}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`;
    })
  ).join('');

  urlEntries += hyperLocalUrlEntries;

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlEntries}
</urlset>`;

  const sitemapPath = path.join(__dirname, '../public/sitemap.xml');
  fs.writeFileSync(sitemapPath, sitemapXml.trim());

  const totalUrls = allSitemapPages.length + (locationSlugs.length * 2) + (serviceSlugs.length * locationSlugs.length);
  console.log(`Successfully generated sitemap.xml with ${totalUrls} URLs.`);

} catch (error) {
  console.error("Error generating sitemap:", error.message);
}