require('dotenv').config();

const express = require('express');
const exphbs = require('express-handlebars');
const helmet = require('helmet');
const winston = require('winston');

const app = express();

// Configure Winston logger
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
            return `${timestamp} [${level}]: ${message}`;
        })
    ),
    transports: [
        new winston.transports.Console(),
    ],
});

const PORT = process.env.PORT || 3000;

const handlebars = exphbs.create({
    defaultLayout: 'main',
    layoutsDir: 'views/layouts'
});

app.engine('handlebars', handlebars.engine);
app.set('view engine', 'handlebars');
app.use(
    helmet.contentSecurityPolicy({
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://kit.fontawesome.com"],
            scriptSrcAttr: ["'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
            connectSrc: ["'self'", "https://ka-f.fontawesome.com"], // Allow Font Awesome kit connection
            imgSrc: ["'self'", "data:", "https://via.placeholder.com"], // Allow self, data URIs, and placeholder images
            // Add other directives as needed, or rely on defaultSrc
        },
    })
);

app.set('views', './views');

app.use(express.static('public'));

app.use((req, res, next) => {

    res.locals.year = new Date().getFullYear();
    next();
});

app.get('/', (req, res) => {
    // Define Schema.org data
    const schemaData = {
      "@context": "https://schema.org",
      "@type": "HomeAndConstructionBusiness",
      "name": "Klusbedrijf Henk Oost",
      "url": process.env.BASE_URL || 'http://localhost:3000/',
      "logo": `${process.env.BASE_URL || 'http://localhost:3000'}/images/logo.png`,
      "description": "Klusbedrijf Henk Oost biedt professionele diensten voor al uw renovatie-, onderhouds- en timmerwerk in kop van noord-holland. Vraag vandaag nog een offerte aan!",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "Soembastraat 46",
        "addressLocality": "Den Helder",
        "postalCode": "1782 SP",
        "addressRegion": "Noord-Holland",
        "addressCountry": "NL"
      },
      "telephone": "+31629397687",
      "areaServed": {
        "@type": "Place",
        "name": "kop van noord-holland"
      },
      "openingHoursSpecification": {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday"
        ],
        "opens": "08:00",
        "closes": "19:00"
      }
    };

    // Define SEO data including the JSON-LD schema
    const seoData = {
        pageTitle: 'Klusbedrijf Henk Oost - Uw Betrouwbare Partner in Renovatie en Onderhoud',
        metaDescription: 'Klusbedrijf Henk Oost biedt professionele diensten voor al uw renovatie-, onderhouds- en timmerwerk in kop van noord-holland. Vraag vandaag nog een offerte aan!',
        ogUrl: process.env.BASE_URL || 'http://localhost:3000/',
        ogTitle: 'Klusbedrijf Henk Oost - Renovatie & Onderhoud',
        ogDescription: 'Professionele en betrouwbare klusdiensten in kop van noord-holland.',
        ogImage: `${process.env.BASE_URL || 'http://localhost:3000'}/images/logo.png`,
        twitterCard: 'summary_large_image',
        twitterUrl: process.env.BASE_URL || 'http://localhost:3000/',
        twitterTitle: 'Klusbedrijf Henk Oost - Renovatie & Onderhoud',
        twitterDescription: 'Professionele en betrouwbare klusdiensten in kop van noord-holland.',
        twitterImage: `${process.env.BASE_URL || 'http://localhost:3000'}/images/logo.png`,
        // Add the stringified JSON-LD schema wrapped in script tags
        jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(schemaData, null, 2)}</script>` // Pretty print with 2 spaces
    };

    res.render('index', seoData); // Pass all data to the template
});

app.listen(PORT, () => {
    logger.info(`Server listening on port ${PORT}`);
});
