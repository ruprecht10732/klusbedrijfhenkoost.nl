require("dotenv").config();

const express = require("express");
const exphbs = require("express-handlebars");
const helmet = require("helmet");
const winston = require("winston");
const fs = require("fs");
const path = require("path");
const Handlebars = require("handlebars");
const { sendTransactionalEmail } = require("./services/emailService");
const multer = require("multer");
const cors = require('cors');

const { generateBaseSeoData, generateFaqSchema, generateBusinessSchema, generateBreadcrumbSchema, generateServiceSchema, generateOrganizationSchema, generateJsonLdScript, generateArticleSchema, generateHowToSchema } = require('./utils/seoUtils');
const pageDataConfig = require('./config/pageData');
const faqData = require('./config/faqData');
const locationsData = require('./config/page-data/locations');
const localSnippets = require('./config/page-data/local-snippets');
const { escapeHTML } = require('./utils/sanitizeUtils');
const servicesData = require('./config/page-data/services');

// Add this helper function for shuffling arrays (Fisher-Yates algorithm)
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

let compiledContactTemplate, compiledBookingCustomerTemplate, compiledBookingAdminTemplate;
try {
  const contactTemplatePath = path.join(__dirname, 'views', 'emails', 'contact-submission.handlebars');
  const contactEmailTemplate = fs.readFileSync(contactTemplatePath, 'utf8');
  compiledContactTemplate = Handlebars.compile(contactEmailTemplate);
  console.log("Contact email template compiled successfully.");

  const bookingCustomerPath = path.join(__dirname, 'views', 'emails', 'booking-confirmation-customer.handlebars');
  const bookingCustomerTemplate = fs.readFileSync(bookingCustomerPath, 'utf8');
  compiledBookingCustomerTemplate = Handlebars.compile(bookingCustomerTemplate);
  console.log("Booking confirmation customer template compiled successfully.");

  const bookingAdminPath = path.join(__dirname, 'views', 'emails', 'new-booking-admin.handlebars');
  const bookingAdminTemplate = fs.readFileSync(bookingAdminPath, 'utf8');
  compiledBookingAdminTemplate = Handlebars.compile(bookingAdminTemplate);
  console.log("New booking admin template compiled successfully.");
} catch (err) {
  console.error("FATAL ERROR: Could not load or compile an email template. Exiting.", err);
  process.exit(1);
}

const app = express();

// Create a unified map of all services, keyed by their URL slug for efficient routing.
const servicesBySlug = {};

// Process primary services from services.js
Object.values(servicesData).forEach(service => {
  if (service && service.slug) {
    servicesBySlug[service.slug] = service;
  }
});

// Process klus_pages (small jobs) from pageData.js
if (pageDataConfig.klus_pages) {
  Object.entries(pageDataConfig.klus_pages).forEach(([slug, service]) => {
    if (service) {
      servicesBySlug[slug] = service;
    }
  });
}


const allowedOrigins = [
  'https://klusbedrijfhenkoost.nl',
  'https://www.klusbedrijfhenkoost.nl',
  'https://klussenbedrijfdenhelder.nl',
  'https://www.klussenbedrijfdenhelder.nl'
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.warn(`CORS: Blocked origin - ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
  credentials: true
};

app.use(cors(corsOptions));


const isProduction = process.env.NODE_ENV === "production";


let manifest = {};
if (isProduction) {
  try {
    const manifestPath = path.resolve(__dirname, "dist", "manifest.json");
    if (fs.existsSync(manifestPath)) {
      manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    } else {
      logger.warn(
        "manifest.json not found in dist/. Build might be incomplete."
      );
    }
  } catch (err) {
    logger.error("Failed to read or parse manifest.json:", err);
  }
}
app.locals.manifest = manifest;


if (isProduction) {
  app.use((req, res, next) => {

    if (req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect(`https://${req.hostname}${req.originalUrl}`);
    }
    next();
  });
}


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


const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message }) => {
      return `${timestamp} [${level}]: ${message}`;
    })
  ),
  transports: [new winston.transports.Console()],
});


if (!process.env.BREVO_API_KEY) {
  logger.warn("BREVO_API_KEY environment variable is not set! Email sending will fail.");
}

if (!process.env.CONTACT_EMAIL) {
  logger.warn("CONTACT_EMAIL environment variable is not set. Using default: info@klusbedrijfhenkoost.nl");
}

const PORT = process.env.PORT || 3000;

// FR-1: Centralized Keyword & URL Mapping
// Build the keyword-to-URL map from pageData configuration
const keywordLinkMap = {};
const allServicePages = { ...pageDataConfig.klus_pages, ...pageDataConfig };

// Generate the keyword map at server startup for optimal performance
for (const key in allServicePages) {
  const page = allServicePages[key];
  if (page && page.serviceName && page.canonicalPath) {
    const serviceNameLower = page.serviceName.toLowerCase();
    keywordLinkMap[serviceNameLower] = page.canonicalPath;

    // Add common variations by removing "laten" and "per uur"
    let variation = serviceNameLower.replace(' laten', '').trim();
    if (variation !== serviceNameLower && variation.length > 0) {
      keywordLinkMap[variation] = page.canonicalPath;
    }

    variation = serviceNameLower.replace(' per uur', '').trim();
    if (variation !== serviceNameLower && variation.length > 0) {
      keywordLinkMap[variation] = page.canonicalPath;
    }

    // Also try removing both "laten" and "per uur"
    variation = serviceNameLower.replace(' laten', '').replace(' per uur', '').trim();
    if (variation !== serviceNameLower && variation.length > 0) {
      keywordLinkMap[variation] = page.canonicalPath;
    }
  }
}

// Add important page keywords manually - Very elaborate keyword mapping
const importantPageKeywords = {
  // About/Contact Pages
  'over mij': '/over-mij',
  'over henk oost': '/over-mij',
  'over ons': '/over-mij',
  'mijn verhaal': '/over-mij',
  'kennis maken': '/over-mij',
  'persoonlijke aanpak': '/over-mij',
  'vakman': '/over-mij',
  'ervaring': '/over-mij',
  'betrouwbaar': '/over-mij',
  'contact': '/contact',
  'contactpagina': '/contact',
  'neem contact op': '/contact',
  'bellen': '/contact',
  'telefoonnummer': '/contact',
  'bereikbaarheid': '/contact',
  'afspraak maken': '/contact',
  'advies': '/contact',
  'persoonlijk advies': '/contact',

  // Quote/Pricing
  'offerte': '/offerte-aanvragen',
  'offerte aanvragen': '/offerte-aanvragen',
  'prijsopgave': '/offerte-aanvragen',
  'gratis offerte': '/offerte-aanvragen',
  'vrijblijvende offerte': '/offerte-aanvragen',
  'kosten': '/offerte-aanvragen',
  'prijs': '/offerte-aanvragen',
  'tarieven': '/offerte-aanvragen',
  'budget': '/offerte-aanvragen',
  'kostenplaatje': '/offerte-aanvragen',
  'wat kost het': '/offerte-aanvragen',
  'investering': '/offerte-aanvragen',

  // Services
  'diensten': '/diensten',
  'alle diensten': '/diensten',
  'onze diensten': '/diensten',
  'timmerdiensten': '/diensten',
  'timmerwerk': '/diensten',
  'renovatie': '/diensten',
  'verbouwing': '/diensten',
  'klussen': '/diensten',
  'onderhoud': '/diensten',
  'reparatie': '/diensten',
  'maatwerk': '/maatwerk-timmerwerk-den-helder',
  'op maat': '/maatwerk-timmerwerk-den-helder',
  'maatwerk timmerwerk': '/maatwerk-timmerwerk-den-helder',
  'custom made': '/maatwerk-timmerwerk-den-helder',

  // Location Keywords
  'werkgebied': '/werkgebied',
  'den helder': '/werkgebied',
  'kop van noord-holland': '/werkgebied',
  'julianadorp': '/werkgebied',
  'anna paulowna': '/werkgebied',
  'callantsoog': '/werkgebied',
  'texel': '/werkgebied',
  'schagen': '/werkgebied',
  'alkmaar': '/werkgebied',
  'bergen': '/werkgebied',
  'schoorl': '/werkgebied',
  'heerhugowaard': '/werkgebied',
  'petten': '/werkgebied',
  'bergen aan zee': '/werkgebied',
  'egmond aan zee': '/werkgebied',
  'breezand': '/werkgebied',
  'hippolytushoef': '/werkgebied',
  'den oever': '/werkgebied',
  'wieringerwerf': '/werkgebied',
  'middenmeer': '/werkgebied',
  'groote keeten': '/werkgebied',
  'lokale timmerman': '/werkgebied',
  'regionale vakman': '/werkgebied',
  'buurt': '/werkgebied',
  'omgeving': '/werkgebied',
  'regio': '/werkgebied',

  // Small Jobs
  'kleine klussen': '/kleine-klussen-den-helder',
  'klusjesman': '/kleine-klussen-den-helder',
  'klusjes': '/kleine-klussen-den-helder',
  'klein onderhoud': '/kleine-klussen-den-helder',
  'huishoudelijke klussen': '/kleine-klussen-den-helder',
  'dagelijks onderhoud': '/kleine-klussen-den-helder',
  'handyman': '/kleine-klussen-den-helder',
  'allround vakman': '/kleine-klussen-den-helder',

  // Home Adaptations
  'woningaanpassingen': '/woningaanpassingen-den-helder',
  'woningaanpassing': '/woningaanpassingen-den-helder',
  'toegankelijkheid': '/woningaanpassingen-den-helder',
  'drempels verlagen': '/woningaanpassingen-den-helder',
  'leuningen': '/woningaanpassingen-den-helder',
  'badkamer aanpassing': '/woningaanpassingen-den-helder',
  'toilet aanpassing': '/woningaanpassingen-den-helder',
  'veiligheid': '/woningaanpassingen-den-helder',
  'ouderen': '/woningaanpassingen-den-helder',
  'rolstoel toegankelijk': '/woningaanpassingen-den-helder',
  'beugels': '/woningaanpassingen-den-helder',
  'steun': '/woningaanpassingen-den-helder',

  // Business Identity
  'klusbedrijf': '/',
  'timmerman': '/',
  'henk oost': '/',
  'timmerbedrijf': '/',
  'vakmanschap': '/',
  'kwaliteit': '/',
  'betrouwbaarheid': '/',
  'garantie': '/',
  'service': '/',
  'persoonlijke service': '/',
  'één aanspreekpunt': '/',
  'lokaal bedrijf': '/',
  'familiebedrijf': '/',
  'zelfstandig ondernemer': '/',
  'eenmanszaak': '/',

  // Materials & Quality
  'duurzaam hout': '/diensten',
  'kwaliteitsmaterialen': '/diensten',
  'materialen': '/diensten',
  'houtsoorten': '/diensten',
  'grenen': '/diensten',
  'eiken': '/diensten',
  'mahonie': '/diensten',
  'meranti': '/diensten',
  'hardhout': '/diensten',
  'zachthout': '/diensten',
  'behandeld hout': '/diensten',
  'duurzaamheid': '/diensten',
  'levensduur': '/diensten',
  'onderhoudsarm': '/diensten',

  // Tools & Craftsmanship
  'gereedschap': '/over-mij',
  'professioneel gereedschap': '/over-mij',
  'vakkundig': '/over-mij',
  'precisie': '/over-mij',
  'nauwkeurig': '/over-mij',
  'oog voor detail': '/over-mij',
  'afwerking': '/over-mij',
  'eindresultaat': '/over-mij',
  'perfectie': '/over-mij',
  'traditioneel timmerwerk': '/over-mij',
  'moderne technieken': '/over-mij',

  // Communication & Process
  'communicatie': '/over-mij',
  'duidelijke afspraken': '/over-mij',
  'transparant': '/over-mij',
  'betrouwbaar': '/over-mij',
  'op tijd': '/over-mij',
  'planning': '/over-mij',
  'projectmanagement': '/over-mij',
  'voortgang': '/over-mij',
  'oplevering': '/over-mij',
  'nazorg': '/over-mij',
  'klantenservice': '/over-mij',
  'klantgericht': '/over-mij',
  'tevreden klanten': '/over-mij',

  // Specific Services (more elaborate)  'kozijnen': '/houten-kozijnen-plaatsen-renoveren',
  'houten kozijnen': '/houten-kozijnen-plaatsen-renoveren',
  'kunststof kozijnen': '/diensten/kunststof-kozijnen-den-helder',
  'ramen': '/houten-kozijnen-plaatsen-renoveren',
  'vensters': '/houten-kozijnen-plaatsen-renoveren',
  'draairamen': '/houten-kozijnen-plaatsen-renoveren',
  'kiepramen': '/houten-kozijnen-plaatsen-renoveren',
  'schuiframen': '/houten-kozijnen-plaatsen-renoveren',
  'isolatieglas': '/houten-kozijnen-plaatsen-renoveren',
  'dubbel glas': '/houten-kozijnen-plaatsen-renoveren',
  'energiezuinig': '/houten-kozijnen-plaatsen-renoveren',
  'warmtewering': '/houten-kozijnen-plaatsen-renoveren',
  'geluidsisolatie': '/houten-kozijnen-plaatsen-renoveren',
  'tocht': '/houten-kozijnen-plaatsen-renoveren',
  'tochtstrip': '/klus/tochtstrips-laten-plaatsen',
  'tochtstrips': '/klus/tochtstrips-laten-plaatsen',
  // Doors
  'deuren': '/deuren-en-puien-op-maat',
  'binnendeur': '/klus/binnendeur-plaatsen',
  'binnendeur plaatsen': '/klus/binnendeur-plaatsen',
  'buitendeur': '/klus/buitendeur-plaatsen',
  'voordeur': '/klus/buitendeur-plaatsen',
  'achterdeur': '/klus/buitendeur-plaatsen',
  'openslaande deuren': '/deuren-en-puien-op-maat',
  'schuifdeuren': '/klus/schuifdeur-laten-plaatsen',
  'schuifdeur': '/klus/schuifdeur-laten-plaatsen',
  'deurkozijn': '/klus/deurkozijn-laten-plaatsen',
  'dorpel': '/klus/deurkozijn-laten-plaatsen',
  'hang en sluitwerk': '/deuren-en-puien-op-maat',
  'scharnieren': '/deuren-en-puien-op-maat',
  'sloten': '/deuren-en-puien-op-maat',
  'krukken': '/deuren-en-puien-op-maat',
  'beslag': '/deuren-en-puien-op-maat',
  // Interior Work
  'interieur': '/interieur-montage-en-afwerking',
  'kast': '/klus/stellingkast-laten-monteren',
  'kasten': '/klus/stellingkast-laten-monteren',
  'inbouwkast': '/klus/stellingkast-laten-monteren',
  'stellingkast': '/klus/stellingkast-laten-monteren',
  'boekenkast': '/klus/stellingkast-laten-monteren',
  'kledingkast': '/klus/stellingkast-laten-monteren',
  'wandmeubel': '/interieur-montage-en-afwerking',
  'op maat gemaakt': '/maatwerk-timmerwerk-den-helder',
  'maatkasten': '/maatwerk-timmerwerk-den-helder', 'wandbekleding': '/klus/wandpaneel-laten-plaatsen',
  'wandpaneel': '/klus/wandpaneel-laten-plaatsen',
  'lambrisering': '/klus/wandpaneel-laten-plaatsen', 'plafond': '/interieur-montage-en-afwerking',
  'balken': '/interieur-montage-en-afwerking',
  'houten vloer': '/interieur-montage-en-afwerking',
  'parket': '/interieur-montage-en-afwerking',
  'laminaat': '/interieur-montage-en-afwerking',

  // Hanging Services  'ophangen': '/klus/ophangservice',
  'ophangservice': '/klus/ophangservice',
  'tv ophangen': '/klus/tv-laten-ophangen',
  'televisie ophangen': '/klus/tv-laten-ophangen',
  'schilderij ophangen': '/klus/ophangservice',
  'spiegel ophangen': '/klus/ophangservice', 'lamp ophangen': '/klus/lamp-laten-ophangen',
  'verlichting': '/klus/lamp-laten-ophangen',
  'kroonluchter': '/klus/lamp-laten-ophangen',
  'hanglamp': '/klus/lamp-laten-ophangen',
  'plafondlamp': '/klus/lamp-laten-ophangen',
  'wandlamp': '/klus/lamp-laten-ophangen',

  // Window Treatments  'gordijnen': '/klus/gordijn-laten-ophangen',
  'gordijn': '/klus/gordijn-laten-ophangen',
  'gordijnrail': '/klus/gordijnrail-laten-monteren',
  'gordijnroede': '/klus/gordijnrail-laten-monteren',
  'rolgordijn': '/klus/rolgordijn-laten-ophangen',
  'vouwgordijn': '/klus/vouwgordijn-laten-ophangen',
  'jaloezie': '/interieur-montage-en-afwerking', 'zonwering': '/klus/buiten-zonnescherm-laten-plaatsen',
  'zonnescherm': '/klus/buiten-zonnescherm-laten-plaatsen',
  'markies': '/klus/buiten-zonnescherm-laten-plaatsen',
  'screens': '/interieur-montage-en-afwerking',

  // Specialized Services  'dakraam': '/klus/dakraam-laten-plaatsen',
  'velux': '/klus/dakraam-laten-plaatsen',
  'daglicht': '/klus/dakraam-laten-plaatsen',
  'kattenluik': '/klus/kattenluik-laten-plaatsen',
  'hondenluik': '/klus/kattenluik-laten-plaatsen',
  'huisdierluik': '/klus/kattenluik-laten-plaatsen',
  'traphek': '/klus/traphekje-laten-plaatsen',
  'veiligheidshek': '/klus/traphekje-laten-plaatsen',
  'kinderveiligheid': '/klus/traphekje-laten-plaatsen',
  'beveiliging': '/klus/traphekje-laten-plaatsen', 'schutting': '/klus/schutting-laten-plaatsen',
  'tuinschutting': '/klus/schutting-laten-plaatsen',
  'privacy': '/klus/schutting-laten-plaatsen',
  'afscheiding': '/klus/schutting-laten-plaatsen',

  // Repairs  'repareren': '/klus/reparatie-en-onderhoud-service',
  'reparatie': '/klus/reparatie-en-onderhoud-service',
  'herstel': '/klus/reparatie-en-onderhoud-service',
  'restauratie': '/klus/reparatie-en-onderhoud-service', 'houtrot': '/klus/houtrot-laten-repareren',
  'rot hout': '/klus/houtrot-laten-repareren', 'vervangen': '/klus/reparatie-en-onderhoud-service',
  'opknappen': '/klus/reparatie-en-onderhoud-service',
  'renoveren': '/klus/reparatie-en-onderhoud-service',
  'vernieuwen': '/klus/reparatie-en-onderhoud-service',
  'bijwerken': '/klus/reparatie-en-onderhoud-service', 'onderhoudswerkzaamheden': '/klus/reparatie-en-onderhoud-service',

  // Time-based Services
  'per uur': '/klus/timmerman-per-uur',
  'uurtarief': '/klus/timmerman-per-uur',
  'uurloon': '/klus/timmerman-per-uur',
  'klusjesman per uur': '/klus/klusjesman-per-uur-boeken',
  'dagdeel': '/klus/timmerman-per-uur',
  'halve dag': '/klus/timmerman-per-uur',
  'hele dag': '/klus/timmerman-per-uur',
  'flexibel': '/klus/timmerman-per-uur',
  'beschikbaarheid': '/klus/timmerman-per-uur',

  // Specific Tasks
  'inmeten': '/klus/inmeetservice',
  'inmeetservice': '/klus/inmeetservice', 'opmeten': '/klus/inmeetservice',
  'maten nemen': '/klus/inmeetservice',
  'maatvoering': '/klus/inmeetservice', 'gaten boren': '/klus/gaten-laten-boren',
  'boren': '/klus/gaten-laten-boren',
  'bevestigen': '/klus/gaten-laten-boren', 'monteren': '/interieur-montage-en-afwerking',
  'installeren': '/interieur-montage-en-afwerking',
  'assembleren': '/interieur-montage-en-afwerking',
  'in elkaar zetten': '/interieur-montage-en-afwerking', 'deur inkorten': '/klus/deur-laten-inkorten',
  'op maat maken': '/klus/deur-laten-inkorten',
  'aanpassen': '/klus/deur-laten-inkorten',
  'afstellen': '/klus/reparatie-en-onderhoud-service',

  // Weather & Climate Terms
  'zeelucht': '/werkgebied',
  'zout': '/werkgebied',
  'corrosie': '/diensten',
  'wind': '/werkgebied',
  'weer': '/werkgebied',
  'klimaat': '/werkgebied',
  'kust': '/werkgebied',
  'zeeklimaat': '/werkgebied',
  'weerbestendig': '/diensten',
  'duurzaam tegen weer': '/diensten'
};

// Add important page keywords to the main keyword map
Object.assign(keywordLinkMap, importantPageKeywords);

// Sort keywords by length in descending order for prioritization
const sortedKeywords = Object.keys(keywordLinkMap).sort((a, b) => b.length - a.length);

console.log(`Generated ${sortedKeywords.length} keywords for internal linking:`, sortedKeywords);

const handlebars = exphbs.create({
  defaultLayout: "main",
  layoutsDir: "views/layouts",
  partialsDir: [
    {
      dir: path.join(__dirname, "views", "partials"),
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
    // FR-2: The interlink Handlebars Helper
    interlink: function (text, options) {
      if (typeof text !== 'string' || !text) {
        return '';
      }

      let linkedText = text;
      const linkedHrefs = new Set();
      const currentPageUrl = options.data.root.canonicalPath;

      sortedKeywords.forEach(keyword => {
        const url = keywordLinkMap[keyword];

        // Skip if URL is same as current page or already linked to this URL
        if (url === currentPageUrl || linkedHrefs.has(url)) {
          return;
        }

        // Create regex for whole word matching, case-insensitive
        const regex = new RegExp(`\\b(${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'i');

        // Check if keyword exists in the text
        if (regex.test(linkedText)) {
          // Replace only the first match found in the text block
          let replaced = false;
          linkedText = linkedText.replace(regex, (match) => {
            if (!replaced) {
              replaced = true;
              linkedHrefs.add(url);
              return `<a href="${url}" class="text-orange-600 hover:underline font-semibold">${match}</a>`;
            }
            return match;
          });
        }
      });

      return new Handlebars.SafeString(linkedText);
    },
  },
});

app.engine("handlebars", handlebars.engine);
app.set("view engine", "handlebars");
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
        "'unsafe-inline'",
      ],
      scriptSrcElem: [
        "'self'",
        "https://kit.fontawesome.com",
        "https://www.googletagmanager.com",
        "https://www.termsfeed.com",
        "https://cdn.jsdelivr.net",
        "https://unpkg.com",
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
      ],
      connectSrc: [
        "'self'",
        "https://ka-f.fontawesome.com",
        "https://www.googletagmanager.com",
        "https://*.google-analytics.com",
        "https://*.analytics.google.com",
        "https://stats.g.doubleclick.net",
      ],
      imgSrc: [
        "'self'",
        "data:",
        "https://via.placeholder.com",
        "https://*.google-analytics.com",
        "https://*.googletagmanager.com",
        "https://www.gstatic.com",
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
      ],
    },
  })
);

app.set("views", "./views");


app.use(express.json());
app.use(express.urlencoded({ extended: true }));




app.use(express.static(path.join(__dirname, "dist")));
logger.info("Serving static assets from ./dist");
app.use("/processed_images", express.static(path.join(__dirname, "public/processed_images")));


app.use(
  express.static(path.join(__dirname, "public"), {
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
  logger.info("Serving original images from ./public/images in development");
  app.use("/images", express.static(path.join(__dirname, "public/images")));
}


app.get('/favicon.ico', (req, res) => res.status(204).send());

app.use((req, res, next) => {
  res.locals.year = new Date().getFullYear();
  next();
});

const redirects = {
  '/diensten/kozijnen-ramen-deuren': '/houten-kozijnen-plaatsen-renoveren',
  '/diensten/deuren-puien': '/deuren-en-puien-op-maat',
  '/diensten/maatwerk-timmerwerk': '/maatwerk-timmerwerk-den-helder',
  '/diensten/onderhoud-reparatie': '/onderhoud-en-reparatie-houtwerk',
  '/diensten/interieur-montage': '/interieur-montage-en-afwerking',
  '/diensten/tuin-buiten-houtwerk': '/tuin-houtwerk-op-maat',
};

for (const [oldPath, newPath] of Object.entries(redirects)) {
  app.get(oldPath, (req, res) => {
    res.redirect(301, newPath);
  });
}


app.get("/", (req, res) => {
  const homeFaqs = faqData.home || [];


  const dienstenKeys = [
    'houtenKozijnenPlaatsenRenoveren',
    'tuinHoutwerkOpMaat',
    'interieurMontageEnAfwerking',
    'deurenEnPuienOpMaat',
    'maatwerkTimmerwerkDenHelder',
    'onderhoudEnReparatieHoutwerk',
    'kunststofKozijnenDenHelder',
    'woningaanpassingenDenHelder'
  ];

  const mainServices = dienstenKeys.map(key => {
    const service = pageDataConfig[key];
    return {
      title: service.serviceName,
      description: service.serviceDescription,
      url: service.canonicalPath,
      imageUrl: service.ogImage || '/images/other.png',
      icon: 'fa-solid fa-toolbox'
    };
  });

  const klusServices = Object.values(pageDataConfig.klus_pages).map(service => {
    return {
      title: service.serviceName,
      description: service.metaDescription,
      url: service.canonicalPath,
      imageUrl: service.image ? service.image.path : '/images/other.png',
      icon: 'fa-solid fa-wrench'
    };
  });

  const allServices = [...mainServices, ...klusServices];



  const businessSchema = generateBusinessSchema(pageDataConfig.businessData);
  const faqSchema = generateFaqSchema(homeFaqs);


  const homePageData = pageDataConfig.home;
  const seoData = generateBaseSeoData({
    pageTitle: homePageData.pageTitle,
    metaDescription: homePageData.metaDescription,
    canonicalPath: homePageData.canonicalPath,
    ogTitle: homePageData.ogTitle,
    ogDescription: homePageData.ogDescription,
    ogImage: homePageData.ogImage,
    ogImageDimensions: homePageData.ogImageDimensions,
    metaKeywords: homePageData.metaKeywords,
  }, req);

  seoData.jsonLdSchema = generateJsonLdScript([businessSchema, faqSchema]);
  seoData.faqs = homeFaqs;
  seoData.allServices = allServices;
  seoData.showLoadMoreButton = allServices.length > 4;
  seoData.canonicalPath = "/"; // Add canonicalPath for interlink helper

  res.render("index", seoData);
});

app.get("/diensten", (req, res) => {
  const { BASE_URL } = require('./utils/seoUtils');


  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten" },
  ];


  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);


  const serviceKeys = [
    'houtenKozijnenPlaatsenRenoveren',
    'kunststofKozijnenDenHelder',
    'deurenEnPuienOpMaat',
    'maatwerkTimmerwerkDenHelder',
    'onderhoudEnReparatieHoutwerk',
    'tuinHoutwerkOpMaat',
    'interieurMontageEnAfwerking',
    'woningaanpassingenDenHelder'
  ];

  const serviceItems = serviceKeys.map(key => {
    const service = pageDataConfig[key];
    return {
      name: service.serviceName,
      urlPath: service.canonicalPath,
      description: service.serviceDescription || service.metaDescription
    };
  });

  const servicesItemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Diensten van Klusbedrijf Henk Oost",
    description: "Overzicht van timmerwerk en renovatie diensten aangeboden door Klusbedrijf Henk Oost.",
    itemListElement: serviceItems.map((service, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Service",
        "@id": `${BASE_URL}${service.urlPath}`,
        name: service.name,
        description: service.description,
        url: `${BASE_URL}${service.urlPath}`,
        provider: {
          "@type": "HomeAndConstructionBusiness",
          "@id": `${BASE_URL}/#organization`
        }
      }
    }))
  };


  const dienstenPageData = pageDataConfig.diensten;
  const seoData = generateBaseSeoData({
    pageTitle: dienstenPageData.pageTitle,
    metaDescription: dienstenPageData.metaDescription,
    canonicalPath: dienstenPageData.canonicalPath,
    ogTitle: dienstenPageData.ogTitle,
    ogDescription: dienstenPageData.ogDescription,
    ogImage: dienstenPageData.ogImage,
    ogImageDimensions: dienstenPageData.ogImageDimensions,
    metaKeywords: dienstenPageData.metaKeywords,
  }, req);

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, servicesItemListSchema]);
  seoData.breadcrumbs = breadcrumbsData;
  seoData.canonicalPath = "/diensten"; // Add canonicalPath for interlink helper

  res.render("diensten", seoData);
});

app.get('/deuren-en-puien-op-maat', (req, res) => {
  const pageConfig = pageDataConfig.deurenEnPuienOpMaat;
  const pageFaqs = faqData.deurenPuien || [];

  const seoData = generateBaseSeoData(pageConfig, req);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageConfig.serviceName },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = generateFaqSchema(pageFaqs);
  const serviceSchema = generateServiceSchema({
    serviceType: pageConfig.serviceName,
    description: pageConfig.serviceDescription,
    pageUrl: pageConfig.canonicalPath,
    image: pageConfig.ogImage ? { path: pageConfig.ogImage } : null,
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, faqSchema]);
  const viewData = {
    ...seoData,
    canonicalPath: pageConfig.canonicalPath, // Add canonicalPath for interlink helper
    breadcrumbs: breadcrumbsData,
    faqs: pageFaqs,
  };

  res.render('diensten/deuren-en-puien-op-maat', viewData);
});

app.get('/interieur-montage-en-afwerking', (req, res) => {
  const pageConfig = pageDataConfig.interieurMontageEnAfwerking;
  const pageFaqs = faqData.interieurMontage || [];

  const seoData = generateBaseSeoData(pageConfig, req);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageConfig.serviceName },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = generateFaqSchema(pageFaqs);
  const serviceSchema = generateServiceSchema({
    serviceType: pageConfig.serviceName,
    description: pageConfig.serviceDescription,
    pageUrl: pageConfig.canonicalPath,
    image: pageConfig.ogImage ? { path: pageConfig.ogImage } : null,
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, faqSchema]);
  const viewData = {
    ...seoData,
    canonicalPath: pageConfig.canonicalPath, // Add canonicalPath for interlink helper
    breadcrumbs: breadcrumbsData,
    faqs: pageFaqs,
  };

  res.render('diensten/interieur-montage-en-afwerking', viewData);
});

app.get('/houten-kozijnen-plaatsen-renoveren', (req, res) => {
  const pageConfig = pageDataConfig.houtenKozijnenPlaatsenRenoveren;
  const pageFaqs = faqData.houtenKozijnen || [];

  const seoData = generateBaseSeoData(pageConfig, req);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageConfig.serviceName },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = generateFaqSchema(pageFaqs);
  const serviceSchema = generateServiceSchema({
    serviceType: pageConfig.serviceName,
    description: pageConfig.serviceDescription,
    pageUrl: pageConfig.canonicalPath,
    image: pageConfig.ogImage ? { path: pageConfig.ogImage } : null,
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, faqSchema]);
  const viewData = {
    ...seoData,
    canonicalPath: pageConfig.canonicalPath, // Add canonicalPath for interlink helper
    breadcrumbs: breadcrumbsData,
    faqs: pageFaqs,
  };

  res.render('diensten/houten-kozijnen-plaatsen-renoveren', viewData);
});

app.get('/diensten/kunststof-kozijnen-den-helder', (req, res) => {
  const pageConfig = pageDataConfig.kunststofKozijnenDenHelder;
  const pageFaqs = faqData.kunststofKozijnen || [];

  const seoData = generateBaseSeoData(pageConfig, req);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageConfig.serviceName },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = generateFaqSchema(pageFaqs);
  const serviceSchema = generateServiceSchema({
    serviceType: pageConfig.serviceName,
    description: pageConfig.serviceDescription,
    pageUrl: pageConfig.canonicalPath,
    image: pageConfig.ogImage ? { path: pageConfig.ogImage } : null,
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, faqSchema]);

  const viewData = {
    ...seoData,
    breadcrumbs: breadcrumbsData,
    faqs: pageFaqs,
  };

  res.render('diensten/kunststof-kozijnen-den-helder', viewData);
});

app.get('/maatwerk-timmerwerk-den-helder', (req, res) => {
  const pageConfig = pageDataConfig.maatwerkTimmerwerkDenHelder;
  const pageFaqs = faqData.maatwerkTimmerwerk || [];

  const seoData = generateBaseSeoData(pageConfig, req);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageConfig.serviceName },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = generateFaqSchema(pageFaqs);
  const serviceSchema = generateServiceSchema({
    serviceType: pageConfig.serviceName,
    description: pageConfig.serviceDescription,
    pageUrl: pageConfig.canonicalPath,
    image: pageConfig.ogImage ? { path: pageConfig.ogImage } : null,
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, faqSchema]);

  const viewData = {
    ...seoData,
    breadcrumbs: breadcrumbsData,
    faqs: pageFaqs,
  };

  res.render('diensten/maatwerk-timmerwerk-den-helder', viewData);
});

app.get('/onderhoud-en-reparatie-houtwerk', (req, res) => {
  const pageConfig = pageDataConfig.onderhoudEnReparatieHoutwerk;
  const pageFaqs = faqData.onderhoudReparatie || [];

  const seoData = generateBaseSeoData(pageConfig, req);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageConfig.serviceName },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = generateFaqSchema(pageFaqs);
  const serviceSchema = generateServiceSchema({
    serviceType: pageConfig.serviceName,
    description: pageConfig.serviceDescription,
    pageUrl: pageConfig.canonicalPath,
    image: pageConfig.ogImage ? { path: pageConfig.ogImage } : null,
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, faqSchema]);

  const viewData = {
    ...seoData,
    breadcrumbs: breadcrumbsData,
    faqs: pageFaqs,
  };

  res.render('diensten/onderhoud-en-reparatie-houtwerk', viewData);
});

app.get('/tuin-houtwerk-op-maat', (req, res) => {
  const pageConfig = pageDataConfig.tuinHoutwerkOpMaat;
  const pageFaqs = faqData.tuinBuitenHoutWerk || [];

  const seoData = generateBaseSeoData(pageConfig, req);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageConfig.serviceName },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = generateFaqSchema(pageFaqs);
  const serviceSchema = generateServiceSchema({
    serviceType: pageConfig.serviceName,
    description: pageConfig.serviceDescription,
    pageUrl: pageConfig.canonicalPath,
    image: pageConfig.ogImage ? { path: pageConfig.ogImage } : null,
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, faqSchema]);

  const viewData = {
    ...seoData,
    breadcrumbs: breadcrumbsData,
    faqs: pageFaqs,
  };

  res.render('diensten/tuin-houtwerk-op-maat', viewData);
});

app.get('/woningaanpassingen-den-helder', (req, res) => {
  const pageConfig = pageDataConfig.woningaanpassingenDenHelder;
  const pageFaqs = faqData.woningaanpassingen || [];

  const seoData = generateBaseSeoData(pageConfig, req);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageConfig.serviceName },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = generateFaqSchema(pageFaqs);
  const serviceSchema = generateServiceSchema({
    serviceType: pageConfig.serviceName,
    description: pageConfig.serviceDescription,
    pageUrl: pageConfig.canonicalPath,
    image: pageConfig.ogImage ? { path: pageConfig.ogImage } : null,
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, faqSchema]);

  const viewData = {
    ...seoData,
    breadcrumbs: breadcrumbsData,
    faqs: pageFaqs,
  };

  res.render('diensten/woningaanpassingen-den-helder', viewData);
});

app.get('/klus/:slug', (req, res, next) => {
  const slug = req.params.slug;
  const pageData = pageDataConfig.klus_pages[slug];

  if (!pageData) {
    return res.status(404).render('404', {
      layout: 'main',
      pageTitle: '404 - Pagina Niet Gevonden',
      metaDescription: 'De opgevraagde pagina kon niet worden gevonden.'
    });
  }  // ==================================================================
  // START: NEW AUTOMATIC RELATED SERVICES LOGIC WITH FALLBACK
  // ==================================================================
  let relatedServicesData = [];
  const numberOfRelatedServices = 3; // You can easily change this number

  if (pageData.category) {
    console.log(`Processing related services for category: ${pageData.category}, current slug: ${slug}`);

    // 1. Get all service slugs and filter them by the current service's category.
    const servicesInCategory = Object.keys(pageDataConfig.klus_pages).filter(key =>
      pageDataConfig.klus_pages[key].category === pageData.category && key !== slug
    );

    console.log(`Found ${servicesInCategory.length} services in category "${pageData.category}":`, servicesInCategory);

    // 2. If we don't have enough services in the same category, add services from other categories
    let selectedSlugs = [...servicesInCategory];

    if (selectedSlugs.length < numberOfRelatedServices) {
      console.log(`Not enough services in category "${pageData.category}" (${selectedSlugs.length}/${numberOfRelatedServices}), adding from other categories`);

      // Get services from other categories
      const servicesFromOtherCategories = Object.keys(pageDataConfig.klus_pages).filter(key =>
        pageDataConfig.klus_pages[key].category !== pageData.category && key !== slug
      );

      // Shuffle services from other categories
      shuffleArray(servicesFromOtherCategories);

      // Add enough services from other categories to reach our target
      const additionalServices = servicesFromOtherCategories.slice(0, numberOfRelatedServices - selectedSlugs.length);
      selectedSlugs = [...selectedSlugs, ...additionalServices];

      console.log(`Added ${additionalServices.length} services from other categories:`, additionalServices);
    }

    // 3. Shuffle all selected services to mix same-category and other-category services
    shuffleArray(selectedSlugs);

    // 4. Take the first N services from the shuffled list.
    const finalSlugs = selectedSlugs.slice(0, numberOfRelatedServices);

    console.log(`Final selected ${finalSlugs.length} services:`, finalSlugs);

    // 5. Map the selected slugs to the full data object the template needs.
    relatedServicesData = finalSlugs.map(relatedSlug => {
      const relatedService = pageDataConfig.klus_pages[relatedSlug];
      return {
        url: relatedService.canonicalPath,
        icon: (relatedService.hero && relatedService.hero.highlights && relatedService.hero.highlights[0].icon) || 'fas fa-tools',
        title: relatedService.serviceName,
        description: relatedService.cardDescription,
        price: relatedService.price,
        pricePrefix: relatedService.pricePrefix
      };
    });

    console.log(`Generated ${relatedServicesData.length} related services data objects`);
  } else {
    console.log(`No category found for service: ${slug}, selecting random services`);

    // Fallback: if no category is found, just select random services
    const allOtherServices = Object.keys(pageDataConfig.klus_pages).filter(key => key !== slug);
    shuffleArray(allOtherServices);
    const randomSlugs = allOtherServices.slice(0, numberOfRelatedServices);

    relatedServicesData = randomSlugs.map(relatedSlug => {
      const relatedService = pageDataConfig.klus_pages[relatedSlug];
      return {
        url: relatedService.canonicalPath,
        icon: (relatedService.hero && relatedService.hero.highlights && relatedService.hero.highlights[0].icon) || 'fas fa-tools',
        title: relatedService.serviceName,
        description: relatedService.cardDescription,
        price: relatedService.price,
        pricePrefix: relatedService.pricePrefix
      };
    });

    console.log(`Generated ${relatedServicesData.length} fallback related services`);
  }  // ==================================================================
  // END: NEW AUTOMATIC RELATED SERVICES LOGIC WITH FALLBACK
  // ==================================================================

  const seoData = generateBaseSeoData(pageData);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageData.serviceName },
  ];
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = (pageData.faq && Array.isArray(pageData.faq)) ? generateFaqSchema(pageData.faq) : null;

  const serviceSchema = generateServiceSchema({
    serviceType: pageData.serviceName,
    description: pageData.metaDescription,
    price: pageData.price,
    pageUrl: pageData.canonicalPath,
    image: pageData.image,
  });

  const articleSchema = pageData.mainContent ? generateArticleSchema(pageData) : null;
  const howToSchema = pageData.howTo ? generateHowToSchema(pageData) : null;

  const allSchemas = [breadcrumbSchema, serviceSchema, faqSchema, articleSchema, howToSchema].filter(Boolean);
  seoData.jsonLdSchema = generateJsonLdScript(allSchemas);
  const viewData = {
    ...seoData,
    canonicalPath: pageData.canonicalPath, // Add canonicalPath to root for interlink helper
    pageData: {
      ...pageData,
      isServicePage: true,
      // Overwrite with our dynamically generated list
      relatedServices: relatedServicesData
    },
    breadcrumbs: breadcrumbsData,
  };

  res.render('klus/service-page', viewData);
});


app.get("/kleine-klussen-den-helder", (req, res) => {
  const klussen = Object.entries(pageDataConfig.klus_pages).map(([slug, klusData]) => ({ ...klusData, slug }));
  const pageConfig = pageDataConfig.kleineKlussen;


  const klussenByCategory = klussen.reduce((acc, klus) => {
    const category = klus.category || "Overig";
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(klus);
    return acc;
  }, {});

  const categories = Object.keys(klussenByCategory).map(category => {
    return {
      name: category,
      klussen: klussenByCategory[category]
    };
  });

  const seoData = generateBaseSeoData(pageConfig, req);

  // Generate JSON-LD using the utility functions
  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Kleine Klussen Den Helder" },
  ];

  const kleineKlussenBreadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

  const kleineKlussenItemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Diensten voor Kleine Klussen",
    "description": "Een overzicht van kleine klussen en diensten aangeboden door Klusbedrijf Henk Oost in Den Helder.",
    "itemListElement": klussen.map((klus, index) => {
      const service = {
        "@type": "Service",
        "name": klus.serviceName,
        "description": klus.metaDescription,
        "url": `https://klusbedrijfhenkoost.nl${klus.canonicalPath}`,
        "provider": {
          "@type": "HomeAndConstructionBusiness",
          "name": "Klusbedrijf Henk Oost"
        }
      };
      if (klus.price) {
        service.offers = {
          "@type": "Offer",
          "price": klus.price,
          "priceCurrency": "EUR"
        };
      }
      return {
        "@type": "ListItem",
        "position": index + 1,
        "item": service
      };
    })
  };

  const kleineKlussenFaqSchema = generateFaqSchema([
    {
      question: "Wat kost een klusjesman voor kleine klussen in Den Helder?",
      answer: "Voor veelvoorkomende kleine klussen hanteer ik vaste, transparante prijzen. Zo weet u vooraf precies waar u aan toe bent, zonder verrassingen. Voor maatwerk of grotere projecten maak ik graag een vrijblijvende offerte."
    },
    {
      question: "Rekent u voorrijkosten in Den Helder en omgeving?",
      answer: "Nee, voor klussen binnen Den Helder, Julianadorp en directe omgeving reken ik geen voorrijkosten. Wel zo eerlijk."
    },
    {
      question: "Hoe snel kunt u een kleine klus uitvoeren?",
      answer: "Ik streef ernaar om kleine klussen zo snel mogelijk in te plannen. Vaak kan dit al binnen enkele dagen. Neem contact op om de actuele beschikbaarheid te bespreken."
    },
    {
      question: "Krijg ik garantie op het uitgevoerde werk?",
      answer: "Absoluut. Ik sta voor de kwaliteit van mijn werk. U krijgt standaard garantie op alle uitgevoerde klussen, zodat u verzekerd bent van een duurzaam en vakkundig resultaat."
    }
  ]);
  // Generate combined JSON-LD script
  seoData.jsonLdSchema = generateJsonLdScript([kleineKlussenBreadcrumbSchema, kleineKlussenItemListSchema, kleineKlussenFaqSchema]);
  res.render("kleine-klussen-den-helder", {
    ...seoData,
    ogImage: '/images/logo.png',
    pageIdentifier: "page-kleine-klussen-overview",
    categories: categories,
    breadcrumbs: breadcrumbsData,
    pageData: {
      processStepsKleineKlussen: pageDataConfig.processStepsKleineKlussen
    }
  });
});


app.get("/projecten", (req, res) => {
  const pageConfig = pageDataConfig.projecten;
  const pagePath = pageConfig.canonicalPath;


  const projectsSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: pageConfig.pageTitle,
    description: pageConfig.schemaDescription,

  };


  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle,
    ogDescription: pageConfig.ogDescription,
    ogImage: pageConfig.ogImage,
    metaKeywords: pageConfig.metaKeywords,
  }, req);


  seoData.jsonLdSchema = generateJsonLdScript([projectsSchema]);




  res.redirect("/");
});


app.get("/over-mij", (req, res) => {
  const pageConfig = pageDataConfig.overOns;
  const pagePath = pageConfig.canonicalPath;


  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Over mij" },
  ];


  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

  const organizationSchema = generateOrganizationSchema(pageConfig.metaDescription, pagePath);


  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle,
    ogDescription: pageConfig.ogDescription,
    ogImage: pageConfig.ogImage,
    ogImageDimensions: pageConfig.ogImageDimensions,
    twitterCard: pageConfig.twitterCard,
    metaKeywords: pageConfig.metaKeywords,
  }, req);

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, organizationSchema]);
  seoData.breadcrumbs = breadcrumbsData;
  seoData.canonicalPath = pageConfig.canonicalPath; // Add canonicalPath for interlink helper

  res.render("over-mij", seoData);
});


app.get("/contact", (req, res) => {
  logger.info(`GET /contact - Rendering contact page`);

  const pageConfig = pageDataConfig.contact;
  const pagePath = pageConfig.canonicalPath;


  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Contact" },
  ];


  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);


  const businessSchema = generateBusinessSchema(pageDataConfig.businessData);



  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle,
    ogDescription: pageConfig.ogDescription,
    ogImage: pageConfig.ogImage,
    ogImageDimensions: pageConfig.ogImageDimensions,
    twitterCard: pageConfig.twitterCard,
    metaKeywords: pageConfig.metaKeywords,
  }, req);


  seoData.jsonLdSchema = generateJsonLdScript([businessSchema, breadcrumbSchema]);
  seoData.breadcrumbs = breadcrumbsData;
  seoData.layout = "main";


  if (req.query.message === 'error') {
    switch (req.query.reason) {
      case 'missing_fields':
        seoData.errorMessage = "Vul alstublieft alle verplichte velden in (naam, e-mail en bericht).";
        break;
      case 'email_sending_failed':
        seoData.errorMessage = "Er was een probleem bij het verzenden van uw bericht. Probeer het later opnieuw of neem direct contact op via telefoon.";
        break;
      case 'processing_failed':
      default:
        seoData.errorMessage = "Er is iets misgegaan bij het verwerken van uw bericht. Probeer het later opnieuw.";
        break;
    }
  }

  seoData.formData = req.query.formData ? JSON.parse(decodeURIComponent(req.query.formData)) : {};


  res.render("contact", seoData);
});


app.post("/contact", async (req, res) => {

  const wantsJson = req.headers.accept && req.headers.accept.includes('application/json');

  logger.info(`POST /contact - Headers: ${JSON.stringify(req.headers)}`);
  logger.info(`POST /contact - Body type: ${typeof req.body}`);
  logger.info(`POST /contact - Body content: ${JSON.stringify(req.body || {})}`);
  logger.info(`POST /contact - Wants JSON response: ${wantsJson}`);


  if (!req.body || Object.keys(req.body).length === 0) {
    logger.error("POST /contact - Empty request body. Form data not parsed correctly.");

    if (wantsJson) {
      return res.status(400).json({
        success: false,
        message: "Form data not received. Please ensure your form is configured correctly."
      });
    } else {
      return res.redirect("/contact?message=error");
    }
  }


  const pageConfig = pageDataConfig.contact;
  const breadcrumbsData = [{ label: "Home", url: "/" }, { label: "Contact" }];
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const seoData = generateBaseSeoData(pageConfig, req);
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
  seoData.breadcrumbs = breadcrumbsData;
  seoData.layout = "main";
  seoData.formData = req.body;

  try {
    const { name, email, phone, message } = req.body;


    if (!name || !email || !message) {
      logger.warn(`POST /contact - Missing required fields: ${!name ? 'name ' : ''}${!email ? 'email ' : ''}${!message ? 'message' : ''}`);

      if (wantsJson) {
        return res.status(400).json({
          success: false,
          message: "Vul alstublieft alle verplichte velden in (naam, e-mail en bericht)."
        });
      } else {

        seoData.errorMessage = "Vul alstublieft alle verplichte velden in (naam, e-mail en bericht).";
        return res.status(400).render("contact", seoData);
      }
    }


    const maskedEmail = email.replace(/(.{2})(.*)(@.*)/, "$1***$3");
    logger.info(`POST /contact - Valid submission from: ${name}, ${maskedEmail}, phone: ${phone || 'Not provided'}`);


    const formattedMessage = message.replace(/\n/g, '<br>');








    const htmlContent = compiledContactTemplate({
      name: escapeHTML(name),
      email: email,
      phone: escapeHTML(phone || 'Niet opgegeven'),
      message: escapeHTML(formattedMessage),
      logoUrl: `${process.env.BASE_URL || 'https://klusbedrijfhenkoost.nl'}/images/logo.png`
    });


    const emailOptions = {
      to: [
        { email: process.env.CONTACT_EMAIL || 'info@klusbedrijfhenkoost.nl', name: 'Klusbedrijf Henk Oost' }
      ],
      subject: `Nieuwe aanvraag via website: ${name}`,
      htmlContent: htmlContent,
      sender: {
        name: 'Website Contactformulier',
        email: 'info@klusbedrijfhenkoost.nl'
      },
      replyTo: {
        name: name,
        email: email
      }
    };


    try {
      await sendTransactionalEmail(emailOptions);
      logger.info(`POST /contact - Email sent successfully to ${process.env.CONTACT_EMAIL || 'info@klusbedrijfhenkoost.nl'}`);

      if (wantsJson) {

        return res.json({
          success: true,
          message: "Bericht succesvol verzonden! We nemen spoedig contact met u op."
        });
      } else {

        return res.redirect("/thank-you");
      }
    } catch (emailError) {
      logger.error(`POST /contact - Error sending email: ${emailError.message}`, { error: emailError });

      if (wantsJson) {
        return res.status(500).json({
          success: false,
          message: "Er was een probleem bij het verzenden van uw bericht. Probeer het later opnieuw of neem direct contact op via telefoon."
        });
      } else {


        seoData.errorMessage = "Er was een probleem bij het verzenden van uw bericht. Probeer het later opnieuw of neem direct contact op via telefoon.";
        seoData.formData = req.body;
        return res.status(500).render("contact", seoData);
      }
    }
  } catch (error) {
    logger.error(`POST /contact - Error processing submission: ${error.message}`, { error });

    if (wantsJson) {
      return res.status(500).json({
        success: false,
        message: "Er is iets misgegaan bij het verwerken van uw bericht. Probeer het later opnieuw."
      });
    } else {

      seoData.errorMessage = "Er is iets misgegaan bij het verwerken van uw bericht. Probeer het later opnieuw.";
      return res.status(500).render("contact", seoData);
    }
  }
});


const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname)
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only JPG, PNG, and PDF are allowed."), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});


app.post("/boeken", upload.array("photos", 3), async (req, res) => {
  const wantsJson =
    req.headers.accept && req.headers.accept.includes("application/json");
  logger.info(`POST /boeken - Received booking request`);

  try {
    const {
      "service-category": serviceCategory,
      "service-type": serviceType,
      name,
      email,
      phone,
      address,
      "postal-code": postalCode,
      city,
      date,
      time,
      comments,
    } = req.body;


    const errors = {};
    if (!name) errors.name = "Naam is verplicht.";
    if (!email) errors.email = "E-mailadres is verplicht.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errors.email = "Voer een geldig e-mailadres in.";
    if (!phone) errors.phone = "Telefoonnummer is verplicht.";
    if (!address) errors.address = "Adres is verplicht.";
    if (!postalCode) errors["postal-code"] = "Postcode is verplicht.";
    if (!city) errors.city = "Woonplaats is verplicht.";
    if (!date) errors.date = "Datum is verplicht.";
    if (!time) errors.time = "Tijd is verplicht.";
    if (!serviceCategory) errors.serviceCategory = "Dienst categorie is verplicht.";
    if (!serviceType) errors.serviceType = "Dienst type is verplicht.";


    if (Object.keys(errors).length > 0) {
      logger.warn(`POST /boeken - Validation failed: ${JSON.stringify(errors)}`);
      return res.status(400).json({ success: false, errors });
    }


    const sanitizedData = {
      serviceCategory: escapeHTML(serviceCategory),
      serviceType: escapeHTML(serviceType),
      name: escapeHTML(name),
      email: email,
      phone: escapeHTML(phone),
      address: escapeHTML(address),
      postalCode: escapeHTML(postalCode),
      city: escapeHTML(city),
      date: escapeHTML(date),
      time: escapeHTML(time),
      comments: escapeHTML(comments || ''),
    };

    const files = req.files;
    logger.info(`POST /boeken - Valid submission from: ${sanitizedData.name} (${sanitizedData.email}). Files uploaded: ${files.length}`);

    try {

      const customerHtmlContent = compiledBookingCustomerTemplate({
        customerName: sanitizedData.name,
        service: `${sanitizedData.serviceCategory} - ${sanitizedData.serviceType}`,
        address: sanitizedData.address,
        city: sanitizedData.city,
        date: sanitizedData.date,
        time: sanitizedData.time,
      });

      await sendTransactionalEmail({
        to: [{ email: sanitizedData.email, name: sanitizedData.name }],
        subject: 'Bevestiging van uw afspraak aanvraag',
        htmlContent: customerHtmlContent,
        sender: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' },
        replyTo: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' },
      });


      const adminHtmlContent = compiledBookingAdminTemplate({
        customerName: sanitizedData.name,
        email: sanitizedData.email,
        phone: sanitizedData.phone,
        address: sanitizedData.address,
        city: sanitizedData.city,
        service: `${sanitizedData.serviceCategory} - ${sanitizedData.serviceType}`,
        date: sanitizedData.date,
        time: sanitizedData.time,
        comments: sanitizedData.comments,
      });

      await sendTransactionalEmail({
        to: [{ email: process.env.CONTACT_EMAIL || 'info@klusbedrijfhenkoost.nl', name: 'Klusbedrijf Henk Oost' }],
        subject: `Nieuwe boeking: ${sanitizedData.serviceType} voor ${sanitizedData.name}`,
        htmlContent: adminHtmlContent,
        sender: { name: 'Website Notificatie', email: 'info@klusbedrijfhenkoost.nl' },
        replyTo: { name: sanitizedData.name, email: sanitizedData.email },
        attachments: files,
      });

      logger.info(`Emails for booking by ${sanitizedData.name} sent successfully.`);

      res.status(200).json({
        success: true,
        message: "Bedankt voor uw aanvraag! U ontvangt een bevestiging per e-mail. We nemen zo spoedig mogelijk contact met u op.",
      });

    } catch (emailError) {
      logger.error(`POST /boeken - Failed to send emails: ${emailError.message}`, { error: emailError });
      res.status(500).json({
        success: false,
        message: "Uw aanvraag is ontvangen, maar er is een fout opgetreden bij het verzenden van de bevestigingsmails. We nemen handmatig contact met u op."
      });
    } finally {

      for (const file of files) {
        try {
          await fs.promises.unlink(file.path);
          logger.info(`Successfully deleted temporary file: ${file.path}`);
        } catch (cleanupError) {
          logger.error(`Failed to delete temporary file: ${file.path}`, { error: cleanupError });
        }
      }
    }

  } catch (error) {
    logger.error(`POST /boeken - Error processing submission: ${error.message}`, { error });
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ success: false, message: `File upload error: ${error.message}` });
    }
    res.status(500).json({
      success: false,
      message: "Er is een onverwachte fout opgetreden bij het verwerken van uw aanvraag. Probeer het later opnieuw.",
    });
  }
});


app.get("/thank-you", (req, res) => {
  logger.info(`GET /thank-you - Rendering thank you page`);
  res.render("thank-you", {
    layout: "main",
    pageTitle: "Bericht Ontvangen - Klusbedrijf Henk Oost",
    metaDescription: "Bedankt voor uw bericht aan Klusbedrijf Henk Oost. We nemen zo spoedig mogelijk contact met u op.",
    metaKeywords: "bedankt, bericht ontvangen, contact, bevestiging, Henk Oost",

  });
});


app.get("/offerte-aanvragen", (req, res) => {
  logger.info(`GET /offerte-aanvragen - Rendering quote request page`);

  const pageConfig = pageDataConfig.offerteAanvragen;
  const pagePath = pageConfig.canonicalPath;


  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Offerte Aanvragen" },
  ];


  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);


  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle,
    ogDescription: pageConfig.ogDescription,
    ogImage: pageConfig.ogImage,
    ogImageDimensions: pageConfig.ogImageDimensions,
    twitterCard: pageConfig.twitterCard,
    metaKeywords: pageConfig.metaKeywords,
  }, req);


  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
  seoData.breadcrumbs = breadcrumbsData;
  seoData.layout = "main";

  res.render("offerte-aanvragen", seoData);
});

app.get("/werkgebied", (req, res) => {
  const pageConfig = pageDataConfig.werkgebied;
  const pagePath = pageConfig.canonicalPath;


  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Werkgebied" },
  ];


  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle,
    ogDescription: pageConfig.ogDescription,
    ogImage: pageConfig.ogImage,
    ogImageDimensions: pageConfig.ogImageDimensions,
    metaKeywords: pageConfig.metaKeywords,
  }, req);


  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
  seoData.breadcrumbs = breadcrumbsData;




  res.render("werkgebied", seoData);
});


app.get("/privacybeleid", (req, res) => {
  const pageConfig = pageDataConfig.privacybeleid;
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: '/privacybeleid'
  }, req);
  res.render("privacybeleid", seoData);
});

app.get("/algemene-voorwaarden", (req, res) => {
  const pageConfig = pageDataConfig.algemeneVoorwaarden;
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: '/algemene-voorwaarden'
  }, req);
  res.render("algemene-voorwaarden", seoData);
});

app.get("/cookie-beleid", (req, res) => {
  const pageConfig = pageDataConfig.cookieBeleid;
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: '/cookie-beleid'
  }, req);
  res.render("cookie-beleid", seoData);
});

app.get('/kleine-klussen/:plaats', (req, res, next) => {
  const plaats = req.params.plaats;
  const locationData = locationsData[plaats];

  if (locationData) {
    const seoData = generateBaseSeoData({
      pageTitle: `Kleine Klussen in ${locationData.name} - Snel & Efficiënt`,
      metaDescription: `Voor al uw kleine klussen in ${locationData.name} en omgeving. Klusbedrijf Henk Oost, uw betrouwbare klusjesman voor snelle en efficiënte service.`,
      canonicalPath: `/kleine-klussen/${plaats}`
    });

    res.render('locaties/kleine-klussen-landing-page', {
      ...seoData,
      locationData,
      klusjes: Object.values(pageDataConfig.klus_pages)
    });
  } else {
    next();
  }
});

app.get('/klus/:serviceSlug/:locationSlug', (req, res, next) => {
  const { serviceSlug, locationSlug } = req.params;
  const serviceData = servicesBySlug[serviceSlug];
  const locationData = locationsData[locationSlug];

  if (serviceData && locationData) {
    const contentPath = path.join(__dirname, 'config', 'page-data', 'klus-content', `${serviceSlug}.js`);
    if (fs.existsSync(contentPath)) {
      try {
        const locationSpecificContent = require(contentPath);
        if (locationSpecificContent[locationSlug]) {
          // Merge all location-specific content into serviceData
          Object.assign(serviceData, locationSpecificContent[locationSlug]);
        }
      } catch (e) {
        logger.error(`Error loading location-specific content for ${serviceSlug}:`, e);
      }
    }

    const pageTitle = `${serviceData.serviceName} in ${locationData.plaats} | Klusbedrijf Henk Oost`;
    const metaDescription = `Vakkundige ${serviceData.serviceName} in ${locationData.plaats} nodig? Klusbedrijf Henk Oost levert topkwaliteit en service. Vraag vandaag nog een offerte aan!`; const seoData = generateBaseSeoData({
      pageTitle,
      metaDescription,
      canonicalPath: `/klus/${serviceSlug}/${locationSlug}`,
      ogImage: serviceData.image?.path || pageDataConfig.businessData.logo,
    });

    // Generate JSON-LD schemas for hyper-local pages
    const breadcrumbsData = [
      { label: "Home", url: "/" },
      { label: "Diensten", url: "/diensten" },
      { label: serviceData.serviceName, url: `/klus/${serviceSlug}` },
      { label: locationData.plaats },
    ];

    const hyperLocalBreadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

    const hyperLocalServiceSchema = generateServiceSchema({
      serviceType: `${serviceData.serviceName} in ${locationData.plaats}`,
      description: metaDescription,
      price: serviceData.price,
      pageUrl: `/klus/${serviceSlug}/${locationSlug}`,
      image: serviceData.image,
    });

    const hyperLocalFaqSchema = (serviceData.faq && Array.isArray(serviceData.faq)) ? generateFaqSchema(serviceData.faq) : null;

    const allHyperLocalSchemas = [hyperLocalBreadcrumbSchema, hyperLocalServiceSchema, hyperLocalFaqSchema].filter(Boolean);
    seoData.jsonLdSchema = generateJsonLdScript(allHyperLocalSchemas);

    let stylesheetPath;
    if (process.env.NODE_ENV === 'production') {
      stylesheetPath = manifest['main.css'];
    } else {
      stylesheetPath = '/css/main.css';
    } const context = {
      ...seoData,
      pageData: {
        ...serviceData,
        // Combine service and location data for the main content area
        serviceName: `${serviceData.serviceName} in ${locationData.plaats}`,
      },
      locationData,
      breadcrumbs: breadcrumbsData,
      stylesheetPath: stylesheetPath,
      layout: false
    };

    res.render('locaties/klus-landing-page', context);
  } else {
    next();
  }
});


app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });


  if (isProduction) {
    res.status(500).send("Something went wrong!");
  } else {
    res.status(500).send(err.stack);
  }
});

let server;
if (require.main === module) {
  server = app.listen(PORT, () => {
    logger.info(`Server listening on port ${PORT}`);
  });
}

module.exports = app;
