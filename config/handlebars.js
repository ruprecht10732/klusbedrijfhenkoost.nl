const exphbs = require("express-handlebars");
const path = require("path");
const Handlebars = require("handlebars");
const { escapeHTML } = require('../utils/sanitizeUtils');
const cheerio = require('cheerio');

const isProduction = process.env.NODE_ENV === "production";

// This function will be called in server.js with the app instance
const createHandlebarsEngine = (app) => {
    return exphbs.create({
        defaultLayout: "main",
        layoutsDir: "views/layouts",
        partialsDir: [
            {
                dir: path.join(__dirname, "..", "views", "partials"),
                namespace: "",
            },
        ],
        helpers: {
            asset: function (originalPath) {
                const manifest = app.locals.manifest;
                if (isProduction && manifest && manifest[originalPath]) {
                    return manifest[originalPath];
                } else {
                    if (originalPath.endsWith(".css")) {
                        return `/css/${originalPath}`;
                    } else if (originalPath.endsWith(".js")) {
                        return `/js/${originalPath}`;
                    } else {
                        return `/images/${originalPath}`;
                    }
                }
            },
            picture: function (originalImagePath, altText, options) {
                if (!originalImagePath || typeof originalImagePath !== 'string') {
                    console.warn('[picture helper] Invalid originalImagePath provided:', originalImagePath);
                    return '';
                }

                const safeAltText = escapeHTML(altText || 'Image');
                const classAttr = options.hash.class ? ` class="${escapeHTML(options.hash.class)}"` : "";
                const widthAttr = options.hash.width ? ` width="${escapeHTML(options.hash.width)}"` : "";
                const heightAttr = options.hash.height ? ` height="${escapeHTML(options.hash.height)}"` : "";
                const loadingAttr = options.hash.loading ? ` loading="${escapeHTML(options.hash.loading)}"` : ' loading="lazy"';
                const decodingAttr = options.hash.decoding ? ` decoding="${escapeHTML(options.hash.decoding)}"` : ' decoding="async"';

                if (!isProduction) {
                    const devPath = originalImagePath.startsWith('/') ? originalImagePath : `/${originalImagePath}`;
                    return new Handlebars.SafeString(
                        `<img src="${devPath}" alt="${safeAltText}"${classAttr}${widthAttr}${heightAttr}${loadingAttr}${decodingAttr}>`
                    );
                }

                const manifest = app.locals.manifest;
                if (!manifest) {
                    console.error('[picture helper] Manifest not loaded in production mode');
                    return '';
                }

                const possibleKeys = [
                    originalImagePath,
                    originalImagePath.startsWith('/') ? originalImagePath.substring(1) : originalImagePath,
                    `public${originalImagePath}`,
                    originalImagePath.replace('/images/', 'images/'),
                ];

                let hashedOriginalPath = null;
                let hashedWebpPath = null;
                let foundKey = null;

                for (const key of possibleKeys) {
                    if (manifest[key]) {
                        hashedOriginalPath = manifest[key];
                        foundKey = key;
                        break;
                    }
                }
                if (foundKey && /\.(jpg|jpeg|png)$/i.test(foundKey)) {
                    const webpKey = foundKey.replace(/\.(jpg|jpeg|png)$/i, '.webp');
                    hashedWebpPath = manifest[webpKey];
                }

                if (!hashedOriginalPath) {
                    console.warn(`[picture helper] Image not found in manifest: ${originalImagePath}`);
                    const fallbackPath = originalImagePath.startsWith('/') ? originalImagePath : `/${originalImagePath}`;
                    return new Handlebars.SafeString(
                        `<img src="${fallbackPath}" alt="${safeAltText}"${classAttr}${widthAttr}${heightAttr}${loadingAttr}${decodingAttr}>`
                    );
                }

                let pictureHtml = '<picture>\n';
                if (hashedWebpPath) {
                    pictureHtml += `  <source srcset="${hashedWebpPath}" type="image/webp">\n`;
                }
                pictureHtml += `  <img src="${hashedOriginalPath}" alt="${safeAltText}"${classAttr}${widthAttr}${heightAttr}${loadingAttr}${decodingAttr}>\n`;
                pictureHtml += '</picture>';

                return new Handlebars.SafeString(pictureHtml);
            },
            range: function (start, end) {
                let arr = [];
                let s = 0;
                let e;

                if (end === undefined) {
                    e = start;
                } else {
                    s = start;
                    e = end;
                }

                for (let i = s; i < e; ++i) {
                    arr.push(i);
                }
                return arr;
            },
            eq: function (a, b) {
                return a === b;
            },
            math: function (lvalue, operator, rvalue, options) {
                lvalue = parseFloat(lvalue);
                rvalue = parseFloat(rvalue);
                return {
                    "+": lvalue + rvalue,
                    "-": lvalue - rvalue,
                    "*": lvalue * rvalue,
                    "/": lvalue / rvalue,
                    "%": lvalue % rvalue
                }[operator];
            },
            add: function (a, b) {
                return a + b;
            },
            multiply: function (a, b) {
                return a * b;
            },
            concat: function () {
                return Array.prototype.slice.call(arguments, 0, -1).join('');
            },
            or: function (...args) {
                args.pop();
                return args.some(Boolean);
            },
            interlink: function (htmlContent, options) {
                if (typeof htmlContent !== 'string' || !htmlContent) {
                    return '';
                }

                const { keywordLinkMap, sortedKeywords, canonicalPath } = options.data.root;

                if (!keywordLinkMap || !sortedKeywords) {
                    return htmlContent;
                }

                const $ = cheerio.load(htmlContent);
                const linkedHrefs = new Set();
                const currentPageUrl = canonicalPath;

                // Select all elements that can contain text, but exclude scripts, styles, and anchors
                $('p, li, span, div, h1, h2, h3, h4, h5, h6, td, th, blockquote').not('a, script, style').each(function () {
                    $(this).contents().each(function () {
                        // Process only text nodes
                        if (this.type === 'text') {
                            const node = $(this);
                            let text = node.text();
                            let newText = text;

                            sortedKeywords.forEach(keyword => {
                                const url = keywordLinkMap[keyword];
                                if (url === currentPageUrl || linkedHrefs.has(url)) {
                                    return;
                                }

                                const regex = new RegExp(`\\b(${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'i');
                                if (regex.test(newText)) {
                                    newText = newText.replace(regex, (match) => {
                                        // Ensure we only replace once per URL
                                        if (!linkedHrefs.has(url)) {
                                            linkedHrefs.add(url);
                                            return `<a href="${url}" class="text-orange-600 hover:underline font-semibold">${match}</a>`;
                                        }
                                        return match;
                                    });
                                }
                            });

                            if (newText !== text) {
                                node.replaceWith(newText);
                            }
                        }
                    });
                });

                return new Handlebars.SafeString($.html());
            },
            // Helper to generate SEO meta tags
            generateSeoTags: function (seoData) {
                return new handlebars.SafeString(seoData ? seoData : '');
            },
            year: function () {
                return new Date().getFullYear();
            },
        },
    });
}

module.exports = createHandlebarsEngine;