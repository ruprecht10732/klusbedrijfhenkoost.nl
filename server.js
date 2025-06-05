require("dotenv").config();

const express = require("express");
const exphbs = require("express-handlebars");
const helmet = require("helmet");
const winston = require("winston");
const fs = require("fs"); // Already here, ensure used for template
const path = require("path"); // Already here, ensure used for template
const Handlebars = require("handlebars"); // Already here, ensure used for template
const { sendTransactionalEmail } = require("./services/emailService");

const { generateBaseSeoData, generateFaqSchema, generateBusinessSchema, generateBreadcrumbSchema, generateServiceSchema, generateOrganizationSchema, generateJsonLdScript } = require('./utils/seoUtils');
const pageDataConfig = require('./config/pageData');
const { escapeHTML } = require('./utils/sanitizeUtils');
// Load and compile email template at startup
let compiledContactTemplate;
try {
  const templatePath = path.join(__dirname, 'views', 'emails', 'contact-submission.handlebars');
  const emailTemplate = fs.readFileSync(templatePath, 'utf8');
  compiledContactTemplate = Handlebars.compile(emailTemplate);
  console.log("Contact email template compiled successfully."); // Use console for startup info
} catch (err) {
  console.error("FATAL ERROR: Could not load or compile contact email template. Exiting.", err);
  process.exit(1); // Exit if template cannot be loaded/compiled
}

const app = express();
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
    },
    // Helper to generate <picture> elements using the manifest
    picture: function (originalImagePath, altText, options) {
      const manifest = app.locals.manifest || {}; // Access manifest, default to empty object
      const manifestKey = originalImagePath.startsWith("/")
        ? originalImagePath.substring(1)
        : originalImagePath; // Remove leading slash for manifest lookup
      const webpPath = manifest[manifestKey]; // Get the WebP path from manifest

      // Determine original image type
      const ext = path.extname(originalImagePath).toLowerCase();
      let originalType = "image/jpeg"; // Default
      if (ext === ".png") originalType = "image/png";
      else if (ext === ".gif") originalType = "image/gif";
      else if (ext === ".svg") originalType = "image/svg+xml";
      // Add other types if needed

      const classAttr = options.hash.class
        ? ` class="${options.hash.class}"`
        : "";
      const widthAttr = options.hash.width
        ? ` width="${options.hash.width}"`
        : "";
      const heightAttr = options.hash.height
        ? ` height="${options.hash.height}"`
        : "";
      const loadingAttr = options.hash.loading
        ? ` loading="${options.hash.loading}"`
        : ' loading="lazy"'; // Default to lazy loading

      let pictureHtml = "";

      if (isProduction && webpPath) {
        // Production: Output <picture> with WebP source and original fallback
        pictureHtml =
          `<picture>\n` +
          `  <source srcset="${webpPath}" type="image/webp">\n` +
          `  <img src="${originalImagePath}" alt="${altText}"${classAttr}${widthAttr}${heightAttr}${loadingAttr}>\n` + // Removed invalid type attribute
          `</picture>`;
      } else {
        // Development or image not in manifest: Output standard <img> tag
        pictureHtml = `<img src="${originalImagePath}" alt="${altText}"${classAttr}${widthAttr}${heightAttr}${loadingAttr}>`;
      }

      return new Handlebars.SafeString(pictureHtml);
    },
  },
});

app.engine("handlebars", handlebars.engine);
app.set("view engine", "handlebars");
// Define base script sources
const scriptSrcDirectives = [
  "'self'",
  "https://kit.fontawesome.com", // Allow Font Awesome script
  "https://www.googletagmanager.com", // Allow Google Tag Manager script
  "https://www.termsfeed.com", // Allow TermsFeed cookie consent script
  "'unsafe-inline'", // Allow inline scripts (temporary for initial fix)
  "'unsafe-eval'",   // Allow eval (temporary for navbar.js and webpack dev)
];

app.use(helmet.referrerPolicy({ policy: "strict-origin-when-cross-origin" }));
app.use(
  helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: scriptSrcDirectives,
      scriptSrcAttr: ["'unsafe-inline'"], // Allow inline event handlers (temporary)
      styleSrc: [
        "'self'",
        "'unsafe-inline'",
        "https://kit.fontawesome.com",
        "https://fonts.googleapis.com", // For Google Fonts if used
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
        "https://www.gstatic.com", // For reCAPTCHA etc.
      ],
      fontSrc: [ // Corrected formatting for fontSrc
        "'self'",
        "https://ka-f.fontawesome.com",
        "https://fonts.gstatic.com", // For Google Fonts
      ],
      frameSrc: [
        "'self'",
        "https://snazzymaps.com",
        "https://www.googletagmanager.com", // For GTM debug/preview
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

app.use((req, res, next) => {
  res.locals.year = new Date().getFullYear();
  next();
});

app.get("/", (req, res) => {
  // Import FAQ data
  const faqData = require('./config/faqData');

  // Generate schemas
  const businessSchema = generateBusinessSchema();
  const faqSchema = generateFaqSchema(faqData);

  // Generate base SEO data
  const homePageData = pageDataConfig.home;
  const seoData = generateBaseSeoData({
    pageTitle: homePageData.pageTitle,
    metaDescription: homePageData.metaDescription,
    canonicalPath: homePageData.canonicalPath,
    ogTitle: homePageData.ogTitle,
    ogDescription: homePageData.ogDescription,
    ogImage: homePageData.ogImage, // Use value from config (or default if undefined)
    metaKeywords: homePageData.metaKeywords,
  });

  // Add JSON-LD script and raw FAQ data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([businessSchema, faqSchema]);
  seoData.faqs = faqData; // Pass raw data for Handlebars rendering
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
  // Define Schema.org data specific to the Services page ItemList
  const servicesSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Houten kozijnen", // Label remains "Houten kozijnen"
        url: `${BASE_URL}/diensten/kozijnen-ramen-deuren`, // Points to the general page
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Deuren & puien",
        url: `${BASE_URL}/diensten/deuren-puien`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Maatwerk timmerwerk",
        url: `${BASE_URL}/diensten/maatwerk-timmerwerk`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: "Onderhoud & reparatie",
        url: `${BASE_URL}/diensten/onderhoud-reparatie`,
      },
    ],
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
    metaKeywords: dienstenPageData.metaKeywords,
  });

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, servicesSchema]);
  seoData.breadcrumbs = breadcrumbsData; // Pass data for Handlebars rendering

  res.render("diensten", seoData);
});
// Route /diensten/houten-kozijnen now redirects to /diensten/kozijnen-ramen-deuren
app.get("/diensten/houten-kozijnen", (req, res) => {
  res.redirect(301, "/diensten/kozijnen-ramen-deuren"); // 301 for permanent redirect
});

// Restore the /diensten/kozijnen-ramen-deuren route
app.get("/diensten/kozijnen-ramen-deuren", (req, res) => {
  const pageConfig = pageDataConfig.kozijnenRamenDeuren;
  if (!pageConfig) {
    logger.error("Page config for kozijnenRamenDeuren not found!");
    return res.status(404).render("404", { pageTitle: "Pagina niet gevonden", year: new Date().getFullYear() });
  }
  const pagePath = pageConfig.canonicalPath;

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: "Kozijnen, Ramen & Deuren" },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const serviceSchema = generateServiceSchema({
    serviceType: "Kozijnen, Ramen & Deuren",
    description: pageConfig.serviceDescription,
  });

  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle || pageConfig.pageTitle,
    ogDescription: pageConfig.ogDescription || pageConfig.metaDescription,
    ogImage: pageConfig.ogImage,
    metaKeywords: pageConfig.metaKeywords, // pageData.js provides this as an array
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema]);
  seoData.breadcrumbs = breadcrumbsData;

  res.render("diensten/kozijnen-ramen-deuren", seoData);
});

// Route for Kunststof Kozijnen Den Helder
app.get("/diensten/kunststof-kozijnen-den-helder", (req, res) => {
  const pageConfig = pageDataConfig.kunststofKozijnenDenHelder;
  if (!pageConfig) {
    logger.error("Page config for kunststofKozijnenDenHelder not found!");
    return res.status(404).render("404", { pageTitle: "Pagina niet gevonden", year: new Date().getFullYear() });
  }
  const pagePath = pageConfig.canonicalPath;

  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: "Kunststof Kozijnen Den Helder" },
  ];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const serviceSchema = generateServiceSchema({
    serviceType: "Kunststof Kozijnen Den Helder",
    description: pageConfig.serviceDescription,
    areaServed: "Den Helder",
    provider: {
      "@type": "LocalBusiness",
      name: "Klusbedrijf Henk Oost",
    }
  });

  const kunststofKozijnenDenHelderFaqs = [
    {
      question: "Hoe lang duurt de installatie van kunststof kozijnen gemiddeld in Den Helder?",
      answer: "De installatieduur hangt af van het aantal en type kozijnen. Voor een gemiddelde eengezinswoning in Den Helder duurt het vervangen van alle kozijnen door kunststof kozijnen meestal enkele dagen tot een week. Henk Oost zorgt voor een efficiënte planning om de overlast te minimaliseren."
    },
    {
      question: "Welke garantie geeft Henk Oost op kunststof kozijnen en de montage?",
      answer: "Klusbedrijf Henk Oost biedt standaard 10 jaar garantie op de montage van uw kunststof kozijnen. De garantie op de kozijnen zelf is afhankelijk van de fabrikant, maar wij werken alleen met leveranciers die uitstekende garantievoorwaarden bieden (vaak ook 10 jaar of langer op profielen en kleurvastheid)."
    },
    {
      question: "Zijn kunststof kozijnen echt onderhoudsarm?",
      answer: "Ja, een van de grootste voordelen van kunststof kozijnen is dat ze zeer onderhoudsarm zijn. U hoeft ze nooit meer te schilderen! Regelmatig schoonmaken met een zachte doek en een mild sopje is voldoende om ze jarenlang mooi te houden. Dit bespaart u veel tijd en kosten in vergelijking met houten kozijnen."
    },
    {
      question: "Wat is het verschil tussen kunststof en houten kozijnen qua isolatie, prijs en levensduur?",
      answer: "<strong>Isolatie:</strong> Moderne kunststof kozijnen (vooral met meer-kamerprofielen en HR++ of triple glas) bieden uitstekende thermische en akoestische isolatie, vergelijkbaar met of soms beter dan hout.<br>    <strong>Prijs:</strong> Kunststof kozijnen zijn over het algemeen voordeliger in aanschaf dan hardhouten kozijnen. Ook het onderhoud is goedkoper (geen schilderkosten).<br>    <strong>Levensduur:</strong> Kwalitatieve kunststof kozijnen gaan gemiddeld 50 jaar of langer mee. Houten kozijnen kunnen langer meegaan, mits zeer goed onderhouden."
    },
    {
      question: "Kan ik kunststof kozijnen krijgen met houtlook?",
      answer: "Absoluut! Moderne kunststof kozijnen zijn verkrijgbaar met zeer realistische houtnerfstructuren en zelfs traditionele houtverbindingen (HV-look). Hiermee combineert u de warme uitstraling van hout met de onderhoudsarme voordelen van kunststof. Perfect voor woningen in Den Helder waar een klassieke look gewenst is."
    },
    {
      question: "Hoe zit het met ventilatie bij kunststof kozijnen?",
      answer: "Omdat kunststof kozijnen zeer goed isoleren en afsluiten, is goede ventilatie belangrijk. Wij adviseren en installeren desgewenst ventilatieroosters in uw nieuwe kunststof kozijnen. Dit zorgt voor een gezond binnenklimaat in uw Helderse woning zonder onnodig warmteverlies."
    },
    {
      question: "Helpt Henk Oost ook met de subsidieaanvraag (ISDE) in Den Helder?",
      answer: "Ja, Klusbedrijf Henk Oost voorziet u van de nodige informatie en documentatie over de geplaatste kunststof kozijnen en het glas, zodat u zelf de ISDE-subsidie kunt aanvragen. We wijzen u graag de weg en geven tips voor de aanvraagprocedure specifiek voor inwoners van Den Helder."
    }
  ];
  const faqPageSchema = generateFaqSchema(kunststofKozijnenDenHelderFaqs);

  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle || pageConfig.pageTitle,
    ogDescription: pageConfig.ogDescription || pageConfig.metaDescription,
    ogImage: pageConfig.ogImage,
    metaKeywords: pageConfig.metaKeywords,
  });

  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, generateBusinessSchema(), faqPageSchema]);
  seoData.breadcrumbs = breadcrumbsData;

  res.render("diensten/kunststof-kozijnen-den-helder", seoData);
});

// Routes for /diensten/kozijnen-ramen-deuren, /diensten/tuin-buiten-houtwerk,
// and /diensten/interieur-montage have been removed as per user request
// to only keep services listed in detailed-grid.handlebars.

app.get("/diensten/deuren-puien", (req, res) => {
  const pageConfig = pageDataConfig.deurenPuien;
  const pagePath = pageConfig.canonicalPath;

  // Define breadcrumbs for template rendering
  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: "Deuren & Puien" }, // Current page
  ];

  // Generate schemas
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const serviceSchema = generateServiceSchema({
    serviceType: "Deuren & Puien",
    description: pageConfig.serviceDescription,
  });

  // Generate base SEO data using config
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.pageTitle,
    ogDescription: pageConfig.serviceDescription,
    ogImage: pageConfig.ogImage,
    metaKeywords: pageConfig.metaKeywords,
  });

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema]);
  seoData.breadcrumbs = breadcrumbsData; // Pass data for Handlebars rendering

  res.render("diensten/deuren-puien", seoData);
});

app.get("/diensten/maatwerk-timmerwerk", (req, res) => {
  const pageConfig = pageDataConfig.maatwerkTimmerwerk;
  const pagePath = pageConfig.canonicalPath;

  // Define breadcrumbs for template rendering
  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: "Maatwerk Timmerwerk" }, // Current page
  ];

  // Generate schemas
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const serviceSchema = generateServiceSchema({
    serviceType: "Maatwerk Timmerwerk",
    description: pageConfig.serviceDescription,
  });

  // Generate base SEO data using config
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.pageTitle,
    ogDescription: pageConfig.serviceDescription,
    ogImage: pageConfig.ogImage,
    metaKeywords: pageConfig.metaKeywords,
  });

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema]);
  seoData.breadcrumbs = breadcrumbsData; // Pass data for Handlebars rendering

  res.render("diensten/maatwerk-timmerwerk", seoData);
});

app.get("/diensten/onderhoud-reparatie", (req, res) => {
  const pageConfig = pageDataConfig.onderhoudReparatie;
  const pagePath = pageConfig.canonicalPath;

  // Define breadcrumbs for template rendering
  const breadcrumbsData = [
    { label: "Home", url: "/" },
    { label: "Diensten", url: "/diensten" },
    { label: "Onderhoud & Reparatie" }, // Current page
  ];

  // Generate schemas
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
  const serviceSchema = generateServiceSchema({
    serviceType: "Onderhoud & Reparatie",
    description: pageConfig.serviceDescription,
  });

  // Generate base SEO data using config
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.pageTitle,
    ogDescription: pageConfig.serviceDescription,
    ogImage: pageConfig.ogImage,
    metaKeywords: pageConfig.metaKeywords,
  });

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema]);
  seoData.breadcrumbs = breadcrumbsData; // Pass data for Handlebars rendering

  res.render("diensten/onderhoud-reparatie", seoData);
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
  });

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
  // Use the specific organization schema generator for this page
  const organizationSchema = generateOrganizationSchema(pageConfig.metaDescription); // Pass description from config

  // Generate base SEO data using config
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle, // Use OG title from config
    ogDescription: pageConfig.ogDescription, // Use OG description from config
    ogImage: pageConfig.ogImage,
    twitterCard: pageConfig.twitterCard, // Use twitter card from config
    metaKeywords: pageConfig.metaKeywords,
  });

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

  // Generate schemas (only breadcrumbs needed for contact page)
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

  // Generate base SEO data using config
  const seoData = generateBaseSeoData({
    pageTitle: pageConfig.pageTitle,
    metaDescription: pageConfig.metaDescription,
    canonicalPath: pagePath,
    ogTitle: pageConfig.ogTitle,
    ogDescription: pageConfig.ogDescription,
    ogImage: pageConfig.ogImage, // Will use default logo if not specified in config
    twitterCard: pageConfig.twitterCard,
    metaKeywords: pageConfig.metaKeywords,
  });

  // Add JSON-LD script and breadcrumbs data to SEO data
  seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]); // Only breadcrumb schema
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
  const seoData = generateBaseSeoData(pageConfig);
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
      message: escapeHTML(formattedMessage), // Escape the already formatted message
      logoUrl: `${process.env.BASE_URL || 'http://localhost:' + PORT}/images/logo.png`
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
    ogImage: pageConfig.ogImage, // Will use default logo if not specified
    twitterCard: pageConfig.twitterCard,
    metaKeywords: pageConfig.metaKeywords,
  });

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
    metaKeywords: pageConfig.metaKeywords,
  });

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
  // Basic SEO and breadcrumbs can be added here if needed in the future
  // For now, just rendering with the pageData
  res.render("privacybeleid", pageConfig);
});

app.get("/algemene-voorwaarden", (req, res) => {
  const pageConfig = pageDataConfig.algemeneVoorwaarden;
  res.render("algemene-voorwaarden", pageConfig);
});

app.get("/cookie-beleid", (req, res) => {
  const pageConfig = pageDataConfig.cookieBeleid;
  res.render("cookie-beleid", pageConfig);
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
