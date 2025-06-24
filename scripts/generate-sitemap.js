const fs = require('fs');
const path = require('path');
const { SitemapStream, streamToPromise } = require('sitemap');
const { Readable } = require('stream');
const pageDataObject = require('../config/pageData.js');
const locationsData = require('../config/page-data/locations.js');

const ACTUAL_BASE_URL = process.env.BASE_URL || 'https://klusbedrijfhenkoost.nl';

const mainPages = Object.keys(pageDataObject)
  .filter(key => key !== 'klus_pages')
  .map(key => pageDataObject[key]);

const klusPages = Object.values(pageDataObject.klus_pages || {});

console.log("Starting sitemap generation...");

(async () => {
  try {
    const mainSitemapPages = mainPages.filter(page => page && page.sitemap_include === true);
    const klusSitemapPages = klusPages;
    const allSitemapPages = [...mainSitemapPages, ...klusSitemapPages];

    const links = allSitemapPages.map(page => ({
      url: page.canonicalPath,
      lastmod: page.sitemap_lastmod || new Date().toISOString().split('T')[0],
      changefreq: page.sitemap_changefreq || 'monthly',
      priority: parseFloat(page.sitemap_priority) || 0.6,
    }));

    const locationSlugs = Object.keys(locationsData);
    const lastmod = new Date().toISOString().split('T')[0];
    const changefreq = 'monthly';
    const priority = 0.8;

    locationSlugs.forEach(slug => {
      links.push({
        url: `/timmerman/${slug}`,
        lastmod,
        changefreq,
        priority,
      });
      links.push({
        url: `/kleine-klussen/${slug}`,
        lastmod,
        changefreq,
        priority,
      });
    });

    const serviceSlugs = Object.keys(pageDataObject.klus_pages);
    serviceSlugs.forEach(serviceSlug => {
      locationSlugs.forEach(locationSlug => {
        links.push({
          url: `/klus/${serviceSlug}/${locationSlug}`,
          lastmod: new Date().toISOString().split('T')[0],
          changefreq: 'monthly',
          priority: 0.7,
        });
      });
    });

    const stream = new SitemapStream({ hostname: ACTUAL_BASE_URL });
    const sitemap = await streamToPromise(Readable.from(links).pipe(stream));
    const sitemapPath = path.join(__dirname, '../public/sitemap.xml');
    fs.writeFileSync(sitemapPath, sitemap.toString());

    console.log(`Successfully generated sitemap.xml with ${links.length} URLs.`);
  } catch (error) {
    console.error("Error generating sitemap:", error.message);
  }
})();