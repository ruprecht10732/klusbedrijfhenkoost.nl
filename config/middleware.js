const express = require("express");
const path = require("path");
const cors = require('cors');
const helmet = require("helmet");
const corsOptions = require('./corsOptions');

const isProduction = process.env.NODE_ENV === "production";

function registerMiddleware(app) {
    // CORS
    app.use(cors(corsOptions));

    // Security Headers
    app.use(helmet.referrerPolicy({ policy: "strict-origin-when-cross-origin" }));
    app.use(
        helmet.contentSecurityPolicy({
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: [
                    "'self'",
                    "https://kit.fontawesome.com",
                    "https://www.googletagmanager.com",
                    "https://www.termsfeed.com",
                    "https://cdn.jsdelivr.net",
                    "https://unpkg.com",
                    "https://cdn.tailwindcss.com",
                    "https://chatwoot.madebyrobin.nl",
                    "'unsafe-inline'",
                ],
                scriptSrcElem: [
                    "'self'",
                    "https://kit.fontawesome.com",
                    "https://www.googletagmanager.com",
                    "https://www.termsfeed.com",
                    "https://cdn.jsdelivr.net",
                    "https://unpkg.com",
                    "https://cdn.tailwindcss.com",
                    "https://chatwoot.madebyrobin.nl",
                    "'unsafe-inline'",
                    "'unsafe-eval'",
                ],
                scriptSrcAttr: ["'unsafe-inline'"],
                styleSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    "https://kit.fontawesome.com",
                    "https://fonts.googleapis.com",
                    "https://cdn.jsdelivr.net",
                    "https://cdnjs.cloudflare.com",
                    "https://www.googletagmanager.com",
                    "https://chatwoot.madebyrobin.nl",
                ],
                connectSrc: [
                    "'self'",
                    "https://ka-f.fontawesome.com",
                    "https://www.googletagmanager.com",
                    "https://*.google-analytics.com",
                    "https://*.analytics.google.com",
                    "https://www.google.com",
                    "https://google.com",
                    "https://www.google.nl",
                    "https://www.googleadservices.com",
                    "https://stats.g.doubleclick.net",
                    "https://pagead2.googlesyndication.com",
                    "https://chatwoot.madebyrobin.nl",
                ],
                imgSrc: [
                    "'self'",
                    "data:",
                    "https://via.placeholder.com",
                    "https://*.google-analytics.com",
                    "https://*.googletagmanager.com",
                    "https://www.gstatic.com",
                    "https://pagead2.googlesyndication.com",
                    "https://www.googleadservices.com",
                    "https://googleads.g.doubleclick.net",
                    "https://www.google.com",
                    "https://www.google.nl",
                    "https://chatwoot.madebyrobin.nl",
                ],
                fontSrc: [
                    "'self'",
                    "https://ka-f.fontawesome.com",
                    "https://fonts.gstatic.com",
                    "https://cdnjs.cloudflare.com",
                ],
                frameSrc: [
                    "'self'",
                    "https://snazzymaps.com",
                    "https://www.googletagmanager.com",
                    "https://chatwoot.madebyrobin.nl",
                ],
            },
        })
    );

    // HTTPS Redirect in Production
    if (isProduction) {
        app.use((req, res, next) => {
            if (req.headers['x-forwarded-proto'] !== 'https') {
                return res.redirect(`https://${req.hostname}${req.originalUrl}`);
            }
            next();
        });
    }

    // URL Normalization
    app.use((req, res, next) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'SAMEORIGIN');

        const hasUpperCase = /[A-Z]/.test(req.path);
        const hasTrailingSlash = req.path.length > 1 && req.path.endsWith('/');
        const hasSpaces = /%20/.test(req.path);

        if (hasUpperCase || hasTrailingSlash || hasSpaces) {
            let newPath = req.path;
            if (hasUpperCase) {
                newPath = newPath.toLowerCase();
            }
            if (hasTrailingSlash) {
                newPath = newPath.slice(0, -1);
            }
            if (hasSpaces) {
                newPath = newPath.replace(/%20/g, '-');
            }
            const query = req.url.slice(req.path.length);
            return res.redirect(301, newPath + query);
        }
        next();
    });

    // Body Parsers
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    // Debug middleware for form submissions
    app.use((req, res, next) => {
        if (req.method === 'POST' && (req.path === '/contact' || req.path === '/boeken')) {
            console.log(`POST ${req.path} request received:`);
            console.log('Headers:', req.headers);
            console.log('Body:', req.body);
        }
        next();
    });

    // Static Assets
    app.use(express.static(path.join(__dirname, "..", "dist")));
    app.use("/processed_images", express.static(path.join(__dirname, "..", "public/processed_images")));
    app.use(
        express.static(path.join(__dirname, "..", "public"), {
            index: false,
            setHeaders: (res, path) => {
                if (path.endsWith(".xml")) {
                    res.setHeader("Content-Type", "application/xml");
                }
                if (path.endsWith(".txt")) {
                    res.setHeader("Content-Type", "text/plain");
                }
            },
        })
    );

    if (!isProduction) {
        app.use("/images", express.static(path.join(__dirname, "..", "public/images")));
    }

    // Favicon
    app.get('/favicon.ico', (req, res) => res.status(204).send());

    // Add year to locals
    app.use((req, res, next) => {
        res.locals.year = new Date().getFullYear();
        next();
    });
}

module.exports = { registerMiddleware };