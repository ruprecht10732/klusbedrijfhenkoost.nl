const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';
const visited = new Set();
let failedCount = 0;

const crawl = async () => {
    const routesPath = path.join(__dirname, '..', 'all_routes.json');
    if (!fs.existsSync(routesPath)) {
        console.error('Error: all_routes.json not found. Please run `node scripts/generate-route-list.js` first.');
        process.exit(1);
    }

    const routes = JSON.parse(fs.readFileSync(routesPath, 'utf8'));
    const queue = routes.map(route => new URL(route, BASE_URL).href);

    while (queue.length > 0) {
        const url = queue.shift();
        if (visited.has(url)) {
            continue;
        }

        visited.add(url);

        try {
            const response = await axios.get(url, {
                maxRedirects: 5,
                validateStatus: function (status) {
                    return status >= 200 && status < 400;
                },
            });

            console.log(`✅ SUCCESS (${response.status}): ${url}`);

            const $ = cheerio.load(response.data);
            $('a[href]').each((i, link) => {
                const href = $(link).attr('href');
                if (href) {
                    const absoluteUrl = new URL(href, BASE_URL).href;
                    if (absoluteUrl.startsWith(BASE_URL) && !visited.has(absoluteUrl)) {
                        // We don't need to add new links to the queue since we are using the generated list
                    }
                }
            });
        } catch (error) {
            failedCount++;
            if (error.response) {
                console.log(`❌ FAILED (${error.response.status}): ${url}`);
            } else {
                console.log(`❌ FAILED (Error): ${url} - ${error.message}`);
            }
        }
    }

    console.log('\n--- Crawl Summary ---');
    console.log(`Total pages tested: ${visited.size}`);
    console.log(`Total failed requests: ${failedCount}`);

    if (failedCount > 0) {
        console.log('\n🔥 Crawl finished with errors.');
        process.exit(1);
    } else {
        console.log('\n🎉 Crawl finished successfully!');
    }
};

console.log(`Starting comprehensive crawl from all_routes.json...`);
crawl();