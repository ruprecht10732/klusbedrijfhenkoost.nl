const fs = require("fs");
const path = require("path");
const chromeLauncher = require("chrome-launcher");
const allRoutes = require("./all_routes.json");

const BASE_URL = "http://localhost:3000";
const REPORTS_DIR = path.join(__dirname, "lighthouse-reports");

if (!fs.existsSync(REPORTS_DIR)) {
    fs.mkdirSync(REPORTS_DIR);
}

const launchChromeAndAudit = async (url, chrome) => {
    const { default: lighthouse } = await import("lighthouse");
    const options = {
        logLevel: "info",
        output: "html",
        port: chrome.port,
        throttlingMethod: 'provided',
    };
    const runnerResult = await lighthouse(url, options);
    const reportHtml = runnerResult.report;
    const urlPath = new URL(url).pathname;
    const reportFileName = urlPath.replace(/\//g, "_") || "index";
    fs.writeFileSync(path.join(REPORTS_DIR, `${reportFileName}.html`), reportHtml);

    console.log(`Report is done for ${runnerResult.lhr.finalUrl}`);
    console.log(
        `Performance score was ${runnerResult.lhr.categories.performance.score * 100
        }`
    );
};

const runAudits = async () => {
    const chrome = await chromeLauncher.launch({
        chromeFlags: ["--headless", "--no-sandbox"],
    });

    // Auditing only the first 5 routes as a sample.
    // To run a full audit, remove the .slice(0, 5)
    for (const route of allRoutes.slice(0, 5)) {
        const url = `${BASE_URL}${route}`;
        try {
            await launchChromeAndAudit(url, chrome);
        } catch (error) {
            console.error(`Failed to audit ${url}:`, error);
        }
    }

    await chrome.kill();
};

runAudits();