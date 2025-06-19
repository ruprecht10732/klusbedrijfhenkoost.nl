require("dotenv").config();

const express = require("express");
const exphbs = require("express-handlebars");
const helmet = require("helmet");
const winston = require("winston");
const fs = require("fs"); // Already here, ensure used for template
const path = require("path"); // Already here, ensure used for template
const Handlebars = require("handlebars"); // Already here, ensure used for template
const { sendTransactionalEmail } = require("./services/emailService");
const multer = require("multer");
const cors = require('cors');

const { generateBaseSeoData, generateFaqSchema, generateBusinessSchema, generateBreadcrumbSchema, generateServiceSchema, generateOrganizationSchema, generateJsonLdScript, generateArticleSchema, generateHowToSchema } = require('./utils/seoUtils');
const pageDataConfig = require('./config/pageData');
const faqData = require('./config/faqData');
const { escapeHTML } = require('./utils/sanitizeUtils');
// Load and compile email templates at startup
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

// --- CORS Configuration --- //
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
// --- CORS Configuration --- //

const isProduction = process.env.NODE_ENV === "production";

// Load manifest in production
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
app.locals.manifest = manifest; // Make manifest available in templates via app.locals

// Force HTTPS redirect in production
if (isProduction) {
  app.use((req, res, next) => {
    // Heroku and other hosts set this header
    if (req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect(`https://${req.hostname}${req.originalUrl}`);
    }
    next();
  });
}

// Middleware for URL normalization and security headers
app.use((req, res, next) => {
  // Set security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');

  // URL normalization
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
    // Preserve query parameters
    const query = req.url.slice(req.path.length);
    return res.redirect(301, newPath + query);
  }

  next();
});

// Configure Winston logger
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

// Check if essential environment variables are set
if (!process.env.BREVO_API_KEY) {
  logger.warn("BREVO_API_KEY environment variable is not set! Email sending will fail.");
}

if (!process.env.CONTACT_EMAIL) {
  logger.warn("CONTACT_EMAIL environment variable is not set. Using default: info@klusbedrijfhenkoost.nl");
}

const PORT = process.env.PORT || 3000;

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
    // Helper to resolve hashed asset paths from manifest.json
    asset: function (originalPath) {
      const manifest = app.locals.manifest; // Access manifest from app.locals
      if (isProduction && manifest && manifest[originalPath]) {
        // In production, return the hashed path from the manifest
        return manifest[originalPath];
      } else {
        // In development or if not found, return a standard path
        // Assuming assets are directly under /css, /js, /images in dev or as fallback
        // Adjust this logic if your non-hashed paths are different
        if (originalPath.endsWith(".css")) {
          return `/css/${originalPath}`;
        } else if (originalPath.endsWith(".js")) {
          return `/js/${originalPath}`;
        } else {
          // Assuming images might be nested, return relative to /images
          // This might need refinement based on actual image paths
          return `/images/${originalPath}`;
        }
      }
    },    // Enhanced picture helper with dual system support and better error handling
    picture: function (originalImagePath, altText, options) {
      // Input validation and sanitization
      if (!originalImagePath || typeof originalImagePath !== 'string') {
        console.warn('[picture helper] Invalid originalImagePath provided:', originalImagePath);
        return '<!-- Invalid image path -->';
      }

      const safeAltText = escapeHTML(altText || 'Image');
      const classAttr = options.hash.class ? ` class="${escapeHTML(options.hash.class)}"` : "";
      const widthAttr = options.hash.width ? ` width="${escapeHTML(options.hash.width)}"` : "";
      const heightAttr = options.hash.height ? ` height="${escapeHTML(options.hash.height)}"` : "";
      const loadingAttr = options.hash.loading ? ` loading="${escapeHTML(options.hash.loading)}"` : ' loading="lazy"';
      const decodingAttr = options.hash.decoding ? ` decoding="${escapeHTML(options.hash.decoding)}"` : ' decoding="async"';

      // Development mode: serve directly (consistent behavior)
      if (!isProduction) {
        const devPath = originalImagePath.startsWith('/') ? originalImagePath : `/${originalImagePath}`;
        return new Handlebars.SafeString(
          `<img src="${devPath}" alt="${safeAltText}"${classAttr}${widthAttr}${heightAttr}${loadingAttr}${decodingAttr}>`
        );
      }

      // Production mode: use manifest with multiple fallback strategies
      const manifest = app.locals.manifest;
      if (!manifest) {
        console.error('[picture helper] Manifest not loaded in production mode');
        return '<!-- Manifest not available -->';
      }

      // Try multiple manifest key formats for compatibility
      const possibleKeys = [
        originalImagePath,                                          // e.g., "/images/logo.png"
        originalImagePath.startsWith('/') ? originalImagePath.substring(1) : originalImagePath, // e.g., "images/logo.png"
        `public${originalImagePath}`,                              // e.g., "public/images/logo.png"
        originalImagePath.replace('/images/', 'images/'),          // e.g., "images/logo.png"
      ];

      let hashedOriginalPath = null;
      let hashedWebpPath = null;
      let foundKey = null;

      // Find the correct manifest key
      for (const key of possibleKeys) {
        if (manifest[key]) {
          hashedOriginalPath = manifest[key];
          foundKey = key;
          break;
        }
      }      // Look for WebP version using the same key pattern
      if (foundKey && /\.(jpg|jpeg|png)$/i.test(foundKey)) {
        const webpKey = foundKey.replace(/\.(jpg|jpeg|png)$/i, '.webp');
        hashedWebpPath = manifest[webpKey];
      }

      // Return fallback if no manifest entry found
      if (!hashedOriginalPath) {
        console.warn(`[picture helper] Image not found in manifest: ${originalImagePath}`);
        const fallbackPath = originalImagePath.startsWith('/') ? originalImagePath : `/${originalImagePath}`;
        return new Handlebars.SafeString(
          `<img src="${fallbackPath}" alt="${safeAltText}"${classAttr}${widthAttr}${heightAttr}${loadingAttr}${decodingAttr}>`
        );
      }

      // Generate picture element with WebP support
      let pictureHtml = '<picture>\n';
      if (hashedWebpPath) {
        pictureHtml += `  <source srcset="${hashedWebpPath}" type="image/webp">\n`;
      }
      pictureHtml += `  <img src="${hashedOriginalPath}" alt="${safeAltText}"${classAttr}${widthAttr}${heightAttr}${loadingAttr}${decodingAttr}>\n`;
      pictureHtml += '</picture>';

      return new Handlebars.SafeString(pictureHtml);
    },
    // Helper to generate a range of numbers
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
    // Math helpers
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
      // The last argument is the options object, remove it
      args.pop();
      return args.some(Boolean);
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
      scriptSrc: [ // 'unsafe-eval' is removed from here
        "'self'",
        "https://kit.fontawesome.com",
        "https://www.googletagmanager.com",
        "https://www.termsfeed.com",
        "https://cdn.jsdelivr.net",
        "https://unpkg.com",
        "'unsafe-inline'",
      ],
      scriptSrcElem: [ // 'unsafe-eval' is added here
        "'self'",
        "https://kit.fontawesome.com",
        "https://www.googletagmanager.com",
        "https://www.termsfeed.com",
        "https://cdn.jsdelivr.net",
        "https://unpkg.com",
        "'unsafe-inline'",
        "'unsafe-eval'", // <-- FIX #2: Moved here to resolve console warning
      ],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: [
        "'self'",
        "'unsafe-inline'",
        "https://kit.fontawesome.com",
        "https://fonts.googleapis.com",
        "https://cdn.jsdelivr.net",
        "https://cdnjs.cloudflare.com", // <-- FIX #1: Added to allow Font Awesome styles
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
        "https://cdnjs.cloudflare.com", // It's good practice to also add the font source here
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

// Middleware to parse URL-encoded bodies (needed for form submissions)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files

// Serve built assets from dist (common for both prod and dev)
app.use(express.static(path.join(__dirname, "dist")));
logger.info("Serving static assets from ./dist");
app.use("/processed_images", express.static(path.join(__dirname, "public/processed_images")));

// Serve sitemap.xml and robots.txt from public (common for both prod and dev)
app.use(
  express.static(path.join(__dirname, "public"), {
    index: false, // Don't serve index.html from public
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

// Serve original images from public only in development
if (!isProduction) {
  logger.info("Serving original images from ./public/images in development");
  app.use("/images", express.static(path.join(__dirname, "public/images")));
}

// Handle favicon requests
app.get('/favicon.ico', (req, res) => res.status(204).send());

app.use((req, res, next) => {
  res.locals.year = new Date().getFullYear();
  next();
});
// -- 301 REDIRECTS FOR SEO --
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
// -- END OF REDIRECTS --

app.get("/", (req, res) => {
  const homeFaqs = faqData.home || []; // Get 'home' FAQs, default to empty array if not found

  // Aggregate all services for the homepage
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


  // Generate schemas
  const businessSchema = generateBusinessSchema(pageDataConfig.businessData);
  const faqSchema = generateFaqSchema(homeFaqs);

  // Generate base SEO data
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

  // Add JSON-LD script and raw FAQ data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([businessSchema, faqSchema]);
  seoData.faqs = homeFaqs; // Pass 'home' specific FAQs for Handlebars rendering
  seoData.allServices = allServices;
  seoData.showLoadMoreButton = allServices.length > 4;

  res.render("index", seoData); // Pass all data to the template
});

app.get("/diensten", (req, res) => {
  const { BASE_URL } = require('./utils/seoUtils'); // Import BASE_URL

  // Define breadcrumbs for template rendering
  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten" }, // Current page, no URL needed for schema generation here
  ];

  // Generate schemas
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

  // Define ItemList schema for services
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
        "@type": "Service", // Could also be Product if it's more fitting, or just Thing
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

  // Generate base SEO data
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

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, servicesItemListSchema]);
  seoData.breadcrumbs = breadcrumbsData; // Pass data for Handlebars rendering

  res.render("diensten", seoData);
});
// Dynamic route for all service pages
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
  const pageFaqs = faqData.tuinBuitenHoutwerk || [];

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
// Dynamic route for "klus" service pages
app.get('/klus/:slug', (req, res, next) => {
  const slug = req.params.slug;
  const pageData = pageDataConfig.klus_pages[slug];

  if (!pageData) {
    return res.status(404).render('404', {
      layout: 'main',
      pageTitle: '404 - Pagina Niet Gevonden',
      metaDescription: 'De opgevraagde pagina kon niet worden gevonden.'
    });
  }

  // ... rest of the route handler logic ...
  const seoData = generateBaseSeoData(pageData);

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: pageData.serviceName },
  ];

  // 3. Generate all individual schemas
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const faqSchema = pageData.faq ? generateFaqSchema(pageData.faq) : null;

  const serviceSchema = generateServiceSchema({
    serviceType: pageData.serviceName,
    description: pageData.metaDescription,
    price: pageData.price,
    pageUrl: pageData.canonicalPath,
    image: pageData.image,
  });

  const articleSchema = pageData.mainContent ? generateArticleSchema(pageData) : null;
  const howToSchema = pageData.howTo ? generateHowToSchema(pageData) : null;

  // 4. Combine all schemas into a graph
  const allSchemas = [breadcrumbSchema, serviceSchema, faqSchema, articleSchema, howToSchema].filter(Boolean);
  seoData.jsonLdSchema = generateJsonLdScript(allSchemas);

  // 5. Prepare the final data object for the view
  const viewData = {
    ...seoData,
    pageData: {
      ...pageData,
      isServicePage: true
    },
    breadcrumbs: breadcrumbsData, // Pass breadcrumbs for display in the topbar
  };

  // 6. Render the page with the combined data
  res.render('klus/service-page', viewData);
});

// Route for the "Kleine Klussen Den Helder" overview page
app.get("/kleine-klussen-den-helder", (req, res) => {
  const klussen = Object.values(pageDataConfig.klus_pages);
  const pageConfig = pageDataConfig.kleineKlussen;

  // Group klussen by category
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

  // Generate base SEO data
  const seoData = generateBaseSeoData(pageConfig, req);

  // 1. BreadcrumbList Schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [{
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": "https://www.klusbedrijfhenkoost.nl/"
    }, {
      "@type": "ListItem",
      "position": 2,
      "name": "Kleine Klussen Den Helder",
      "item": "https://www.klusbedrijfhenkoost.nl/kleine-klussen-den-helder"
    }]
  };

  // 2. ItemList Schema for Services
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Diensten voor Kleine Klussen",
    "description": "Een overzicht van kleine klussen en diensten aangeboden door Klusbedrijf Henk Oost in Den Helder.",
    "itemListElement": klussen.map((klus, index) => {
      const service = {
        "@type": "Service",
        "name": klus.serviceName,
        "description": klus.metaDescription,
        "url": `https://www.klusbedrijfhenkoost.nl${klus.canonicalPath}`,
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

  // 3. FAQPage Schema
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [{
      "@type": "Question",
      "name": "Wat kost een klusjesman voor kleine klussen in Den Helder?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Voor veelvoorkomende kleine klussen hanteer ik vaste, transparante prijzen. Zo weet u vooraf precies waar u aan toe bent, zonder verrassingen. Voor maatwerk of grotere projecten maak ik graag een vrijblijvende offerte."
      }
    }, {
      "@type": "Question",
      "name": "Rekent u voorrijkosten in Den Helder en omgeving?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Nee, voor klussen binnen Den Helder, Julianadorp en directe omgeving reken ik geen voorrijkosten. Wel zo eerlijk."
      }
    }, {
      "@type": "Question",
      "name": "Hoe snel kunt u een kleine klus uitvoeren?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Ik streef ernaar om kleine klussen zo snel mogelijk in te plannen. Vaak kan dit al binnen enkele dagen. Neem contact op om de actuele beschikbaarheid te bespreken."
      }
    }, {
      "@type": "Question",
      "name": "Krijg ik garantie op het uitgevoerde werk?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Absoluut. Ik sta voor de kwaliteit van mijn werk. U krijgt standaard garantie op alle uitgevoerde klussen, zodat u verzekerd bent van een duurzaam en vakkundig resultaat."
      }
    }]
  };

  // 4. Combine schemas into a @graph
  const finalSchema = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbSchema,
      itemListSchema,
      faqSchema
    ]
  };

  // 5. Pass data to the template
  res.render("kleine-klussen-den-helder", {
    ...seoData,
    ogImage: '/images/logo.png',
    pageIdentifier: "page-kleine-klussen-overview",
    categories: categories, // Pass categorized data
    pageData: {
      processStepsKleineKlussen: pageDataConfig.processStepsKleineKlussen
    },
    schema: JSON.stringify(finalSchema, null, 2) // Pass the stringified schema
  });
});

// Projecten page route (placeholder for future implementation)
app.get("/projecten", (req, res) => {
  const pageConfig = pageDataConfig.projecten;
  const pagePath = pageConfig.canonicalPath;

  // Define Schema.org data (CollectionPage)
  const projectsSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: pageConfig.pageTitle, // Use title from config
    description: pageConfig.schemaDescription, // Use schema description from config
    // publisher details are implicitly handled by Organization schema if needed later
  };

  // Generate base SEO data using config (will not be used due to redirect, but kept for consistency)
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle,
    ogDescription: pageConfig.ogDescription,
    ogImage: pageConfig.ogImage,
    metaKeywords: pageConfig.metaKeywords, // Will be undefined, resulting in empty string
  }, req);

  // Add JSON-LD script (will not be used due to redirect)
  seoData.jsonLdSchema = generateJsonLdScript([projectsSchema]);
  // No breadcrumbs needed for a redirecting page

  // For now, redirect to home page since the page is not implemented yet
  // When the page is implemented, change this to: res.render('projecten', seoData);
  res.redirect("/");
});

// Route for Over Ons page
app.get("/over-mij", (req, res) => {
  const pageConfig = pageDataConfig.overOns;
  const pagePath = pageConfig.canonicalPath;

  // Define breadcrumbs for template rendering
  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Over mij" }, // Current page
  ];

  // Generate schemas
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  // Use the specific organization schema generator for this page, passing the pagePath
  const organizationSchema = generateOrganizationSchema(pageConfig.metaDescription, pagePath);

  // Generate base SEO data using config
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle, // Use OG title from config
    ogDescription: pageConfig.ogDescription, // Use OG description from config
    ogImage: pageConfig.ogImage,
    ogImageDimensions: pageConfig.ogImageDimensions,
    twitterCard: pageConfig.twitterCard, // Use twitter card from config
    metaKeywords: pageConfig.metaKeywords,
  }, req);

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, organizationSchema]);
  seoData.breadcrumbs = breadcrumbsData; // Pass data for Handlebars rendering

  res.render("over-mij", seoData);
});

// GET route for the contact page
app.get("/contact", (req, res) => {
  logger.info(`GET /contact - Rendering contact page`);

  const pageConfig = pageDataConfig.contact;
  const pagePath = pageConfig.canonicalPath;

  // Define breadcrumbs for template rendering
  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Contact" }, // Current page
  ];

  // Generate schemas
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  // The main business schema already contains contactPoint details.
  // We should include the main business schema here.
  const businessSchema = generateBusinessSchema(pageDataConfig.businessData);


  // Generate base SEO data using config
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

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([businessSchema, breadcrumbSchema]);
  seoData.breadcrumbs = breadcrumbsData; // Pass data for Handlebars rendering
  seoData.layout = "main"; // Ensure layout is still passed

  // Check for error messages from POST redirect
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
  // Pass submitted data back to refill form (if available from POST error)
  seoData.formData = req.query.formData ? JSON.parse(decodeURIComponent(req.query.formData)) : {};


  res.render("contact", seoData);
});

// POST route for handling contact form submission
app.post("/contact", async (req, res) => {
  // Check if this is an AJAX request (expecting JSON)
  const wantsJson = req.headers.accept && req.headers.accept.includes('application/json');

  logger.info(`POST /contact - Headers: ${JSON.stringify(req.headers)}`);
  logger.info(`POST /contact - Body type: ${typeof req.body}`);
  logger.info(`POST /contact - Body content: ${JSON.stringify(req.body || {})}`);
  logger.info(`POST /contact - Wants JSON response: ${wantsJson}`);

  // If body is empty, return more detailed error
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

  // Prepare common data for rendering the contact page in case of errors
  const pageConfig = pageDataConfig.contact;
  const breadcrumbsData = [{ label: "Home", url: "/" }, { label: "Contact" }];
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const seoData = generateBaseSeoData(pageConfig, req);
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
  seoData.breadcrumbs = breadcrumbsData;
  seoData.layout = "main";
  seoData.formData = req.body; // Pre-populate form data

  try {
    const { name, email, phone, message } = req.body;

    // Basic validation
    if (!name || !email || !message) {
      logger.warn(`POST /contact - Missing required fields: ${!name ? 'name ' : ''}${!email ? 'email ' : ''}${!message ? 'message' : ''}`);

      if (wantsJson) {
        return res.status(400).json({
          success: false,
          message: "Vul alstublieft alle verplichte velden in (naam, e-mail en bericht)."
        });
      } else {
        // Re-render form with validation error
        seoData.errorMessage = "Vul alstublieft alle verplichte velden in (naam, e-mail en bericht).";
        return res.status(400).render("contact", seoData); // Send 400 status
      }
    }

    // Log successful submission details (but mask email for privacy)
    const maskedEmail = email.replace(/(.{2})(.*)(@.*)/, "$1***$3");
    logger.info(`POST /contact - Valid submission from: ${name}, ${maskedEmail}, phone: ${phone || 'Not provided'}`);

    // Format the message by replacing newlines with <br> tags for HTML email
    const formattedMessage = message.replace(/\n/g, '<br>');

    // Email template is now loaded and compiled at startup (compiledContactTemplate)

    // Removed template compilation - using pre-compiled template
    // const compiledTemplate = Handlebars.compile(emailTemplate); // Removed

    // Render the template with data
    // Sanitize user input before rendering in template
    const htmlContent = compiledContactTemplate({ // Use pre-compiled template
      name: escapeHTML(name),
      email: email, // Email is used in replyTo, assumed valid format
      phone: escapeHTML(phone || 'Niet opgegeven'),
      message: escapeHTML(formattedMessage),
      logoUrl: `${process.env.BASE_URL || 'https://klusbedrijfhenkoost.nl'}/images/logo.png`
    });

    // Prepare email options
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

    // Send the email
    try {
      await sendTransactionalEmail(emailOptions);
      logger.info(`POST /contact - Email sent successfully to ${process.env.CONTACT_EMAIL || 'info@klusbedrijfhenkoost.nl'}`);

      if (wantsJson) {
        // Return JSON response for AJAX requests
        return res.json({
          success: true,
          message: "Bericht succesvol verzonden! We nemen spoedig contact met u op."
        });
      } else {
        // Redirect for traditional form submits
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
        // Re-render form with error and submitted data
        // Set the correct error message for email failure
        seoData.errorMessage = "Er was een probleem bij het verzenden van uw bericht. Probeer het later opnieuw of neem direct contact op via telefoon.";
        seoData.formData = req.body; // Pass submitted data back
        return res.status(500).render("contact", seoData); // Send 500 status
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
      // Re-render form with general processing error
      seoData.errorMessage = "Er is iets misgegaan bij het verwerken van uw bericht. Probeer het later opnieuw.";
      return res.status(500).render("contact", seoData); // Send 500 status
    } // Correct closing brace for the 'else' block in catch(error)
  } // Correct closing brace for the main try...catch block
});

// Multer configuration for file uploads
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
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

// POST route for handling booking form submission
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

    // --- Server-side Validation ---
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

    // Sanitize all text inputs
    const sanitizedData = {
      serviceCategory: escapeHTML(serviceCategory),
      serviceType: escapeHTML(serviceType),
      name: escapeHTML(name),
      email: email, // Email is validated, not escaped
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
      // 1. Send confirmation email to customer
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

      // 2. Send notification email to admin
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
      // 3. Clean up uploaded files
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

// GET route for the thank-you page
app.get("/thank-you", (req, res) => {
  logger.info(`GET /thank-you - Rendering thank you page`);
  res.render("thank-you", {
    layout: "main",
    pageTitle: "Bericht Ontvangen - Klusbedrijf Henk Oost",
    metaDescription: "Bedankt voor uw bericht aan Klusbedrijf Henk Oost. We nemen zo spoedig mogelijk contact met u op.",
    metaKeywords: "bedankt, bericht ontvangen, contact, bevestiging, Henk Oost", // Added keywords
    // You can add specific OG/Twitter data if desired
  });
});

// GET route for the quote request page
app.get("/offerte-aanvragen", (req, res) => {
  logger.info(`GET /offerte-aanvragen - Rendering quote request page`);

  const pageConfig = pageDataConfig.offerteAanvragen;
  const pagePath = pageConfig.canonicalPath;

  // Define breadcrumbs for template rendering
  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Offerte Aanvragen" }, // Current page
  ];

  // Generate schemas (only breadcrumbs needed for this page)
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

  // Generate base SEO data using config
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

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
  seoData.breadcrumbs = breadcrumbsData; // Pass data for Handlebars rendering
  seoData.layout = "main"; // Ensure layout is still passed

  res.render("offerte-aanvragen", seoData);
});

app.get("/werkgebied", (req, res) => {
  const pageConfig = pageDataConfig.werkgebied;
  const pagePath = pageConfig.canonicalPath;

  // Define breadcrumbs for template rendering
  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Werkgebied" }, // Current page
  ];

  // Generate schemas (only breadcrumbs needed)
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  // Generate base SEO data using config
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle, // Use defaults if not specified in config
    ogDescription: pageConfig.ogDescription,
    ogImage: pageConfig.ogImage,
    ogImageDimensions: pageConfig.ogImageDimensions,
    metaKeywords: pageConfig.metaKeywords,
  }, req);

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
  seoData.breadcrumbs = breadcrumbsData; // Pass data for Handlebars rendering
  // Pass title and description separately if the template expects them directly
  // seoData.title = pageConfig.pageTitle;
  // seoData.description = pageConfig.metaDescription;

  res.render("werkgebied", seoData);
});

// Legal Pages Routes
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

// Generic Error Handler (Must be the LAST middleware)
app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });

  // Avoid sending stack trace in production
  if (isProduction) {
    res.status(500).send("Something went wrong!");
  } else {
    res.status(500).send(err.stack);
  }
});

app.listen(PORT, () => {
  logger.info(`Server listening on port ${PORT}`);
});
