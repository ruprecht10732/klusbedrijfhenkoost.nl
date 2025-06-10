const axios = require('axios');
const fs = require('fs');
const xml2js = require('xml2js');

const sitemapPath = 'public/sitemap.xml';
const baseUrl = 'https://klusbedrijfhenkoost.nl';

const oldUrls = {
    '/houten-kozijnen-plaatsen-renoveren': '/houten-kozijnen-plaatsen-renoveren',
    '/deuren-en-puien-op-maat': '/deuren-en-puien-op-maat',
    '/maatwerk-timmerwerk-den-helder': '/maatwerk-timmerwerk-den-helder',
    '/onderhoud-en-reparatie-houtwerk': '/onderhoud-en-reparatie-houtwerk',
    '/interieur-montage-en-afwerking': '/interieur-montage-en-afwerking',
    '/tuin-houtwerk-op-maat': '/tuin-houtwerk-op-maat',
};

async function verifyUrls() {
    let failedTests = 0;

    try {
        const sitemap = fs.readFileSync(sitemapPath, 'utf8');
        const parser = new xml2js.Parser();
        const result = await parser.parseStringPromise(sitemap);
        const newUrls = result.urlset.url.map(url => new URL(url.loc[0]).pathname);

        console.log('--- Verifying New URLs ---');
        for (const url of newUrls) {
            try {
                const response = await axios.get(`${baseUrl}${url}`);
                if (response.status === 200) {
                    console.log(`[SUCCESS] ${url} returned status 200 OK`);
                } else {
                    console.error(`[FAILURE] ${url} returned status ${response.status}`);
                    failedTests++;
                }
            } catch (error) {
                console.error(`[FAILURE] Error fetching ${url}: ${error.message}`);
                failedTests++;
            }
        }

        console.log('\n--- Verifying Redirects ---');
        for (const [oldUrl, newUrl] of Object.entries(oldUrls)) {
            try {
                const response = await axios.get(`${baseUrl}${oldUrl}`, { maxRedirects: 0, validateStatus: null });
                if (response.status === 301 && response.headers.location === newUrl) {
                    console.log(`[SUCCESS] ${oldUrl} correctly redirects to ${newUrl}`);
                } else {
                    console.error(`[FAILURE] ${oldUrl} did not redirect correctly. Status: ${response.status}, Location: ${response.headers.location}`);
                    failedTests++;
                }
            } catch (error) {
                console.error(`[FAILURE] Error fetching ${oldUrl}: ${error.message}`);
                failedTests++;
            }
        }

    } catch (error) {
        console.error(`Error reading or parsing sitemap: ${error.message}`);
        failedTests++;
    }

    if (failedTests > 0) {
        console.error(`\n${failedTests} tests failed.`);
        process.exit(1);
    } else {
        console.log('\nAll tests passed!');
    }
}

verifyUrls();