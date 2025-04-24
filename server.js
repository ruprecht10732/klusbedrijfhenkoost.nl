require("dotenv").config();

const express = require("express");
const exphbs = require("express-handlebars");
const helmet = require("helmet");
const winston = require("winston");
const fs = require("fs"); // Already here, ensure used for template
const path = require("path"); // Already here, ensure used for template
const Handlebars = require("handlebars"); // Already here, ensure used for template
const { sendTransactionalEmail } = require("./services/emailService");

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
    // Remove the old asset helper if no longer needed, or keep if used for CSS/JS
    asset: function (originalPath) {
      const manifest = app.locals.manifest; // Access manifest from app.locals
      // *** IMPORTANT: This existing asset helper is now potentially incorrect for images ***
      // *** as it returns the webp path. It should only be used for CSS/JS. ***
      // *** We might need a separate helper or adjust logic if images are also passed here. ***
      if (isProduction && manifest && manifest[originalPath]) {
        return manifest[originalPath];
      } else {
        // Fallback logic (adjust if necessary)
        if (originalPath.endsWith(".css")) {
          return `/css/${path.basename(originalPath)}`; // Use basename
        } else if (originalPath.endsWith(".js")) {
          return `/js/${path.basename(originalPath)}`; // Use basename
        } else {
          // Fallback for images or other assets - return original path relative to root
          return `/${originalPath}`; // Assuming input is like 'images/logo.png'
        }
      }
    },
  },
});

app.engine("handlebars", handlebars.engine);
app.set("view engine", "handlebars");
// Define base script sources
const scriptSrcDirectives = [
  "'self'",
  "'unsafe-inline'", // Allow inline scripts (needed for navbar toggle, review later if possible)
  "https://kit.fontawesome.com", // Allow Font Awesome script
];

// Add 'unsafe-eval' only in development for Webpack devtool compatibility
if (!isProduction) {
  scriptSrcDirectives.push("'unsafe-eval'");
}

app.use(
  helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: scriptSrcDirectives,
      styleSrc: [
        "'self'",
        "'unsafe-inline'",
        "https://kit.fontawesome.com",
      ],
      connectSrc: [
        "'self'",
        "https://ka-f.fontawesome.com",
      ],
      imgSrc: [
        "'self'",
        "data:",
        "https://via.placeholder.com",
      ],      fontSrc: [
        "'self'",
        "https://ka-f.fontawesome.com",
      ],
      scriptSrcAttr: ["'unsafe-inline'"],
      frameSrc: ["'self'", "https://snazzymaps.com"], // Added for Snazzy Maps iframe
    },
  })
);

app.set("views", "./views");

// Middleware to parse URL-encoded bodies (needed for form submissions)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files based on environment
if (isProduction) {
  // Serve built assets from dist in production
  app.use(express.static(path.join(__dirname, "dist")));
  logger.info("Serving static assets from ./dist");

  // Serve sitemap.xml and robots.txt from public directory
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
} else {
  // Serve built assets from dist in development (since webpack --watch is running)
  app.use(express.static(path.join(__dirname, "dist")));
  logger.info("Serving static assets from ./dist");

  // Also serve original images from public if needed directly (e.g., for non-webpack processed images)
  app.use("/images", express.static(path.join(__dirname, "public/images")));

  // Serve sitemap.xml and robots.txt from public directory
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
}

app.use((req, res, next) => {
  res.locals.year = new Date().getFullYear();
  next();
});

app.get("/", (req, res) => {
  // Define FAQ data
  const faqData = [
    {
      question: "Wat voor soort klussen voeren jullie uit?",
      answer:
        "Wij zijn gespecialiseerd in een breed scala aan klussen, van kleine reparaties en onderhoud tot complete renovaties van badkamers, keukens en zolders. Denk hierbij aan timmerwerk, tegelzetten, loodgieterswerk, elektra, schilderwerk en meer.",
    },
    {
      question: "Zijn jullie verzekerd?",
      answer:
        "Ja, wij zijn volledig verzekerd tegen eventuele schade die tijdens de werkzaamheden zou kunnen ontstaan. Uw eigendom en onze werkzaamheden zijn gedekt.",
    },
    {
      question: "Hoe vraag ik een offerte aan?",
      answer:
        "U kunt eenvoudig een offerte aanvragen via het contactformulier op deze pagina, door ons te bellen of een e-mail te sturen. Beschrijf uw project zo gedetailleerd mogelijk, dan nemen wij contact met u op voor een afspraak of een prijsindicatie.",
    },
    {
      question: "Wat is jullie werkgebied?",
      answer:
        "Ons primaire werkgebied is regio [Uw Regio/Stad], maar we nemen ook projecten aan in omliggende gemeenten. Neem contact op om te bespreken of uw locatie binnen ons werkgebied valt.", // Placeholder kept
    },
  ];

  // Define combined Schema.org data using @graph
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [
      // Existing HomeAndConstructionBusiness Schema
      {
        "@type": "HomeAndConstructionBusiness",
        name: "Klusbedrijf Henk Oost",
        url: process.env.BASE_URL || "http://localhost:3000/",
        logo: `${
          process.env.BASE_URL || "http://localhost:3000"
        }/images/logo.png`,
        description:
          "Klusbedrijf Henk Oost biedt professionele diensten voor al uw renovatie-, onderhouds- en timmerwerk in kop van noord-holland. Vraag vandaag nog een offerte aan!",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Soembastraat 46",
          addressLocality: "Den Helder",
          postalCode: "1782 SP",
          addressRegion: "Noord-Holland",
          addressCountry: "NL",
        },
        telephone: "+31629397687",
        areaServed: {
          "@type": "Place",
          name: "kop van noord-holland",
        },
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          opens: "08:00",
          closes: "19:00",
        },
      },
      // New FAQPage Schema
      {
        "@type": "FAQPage",
        mainEntity: faqData.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  // Define SEO data including the combined JSON-LD schema and FAQ data
  const seoData = {
    pageTitle:
      "Klusbedrijf Henk Oost | Renovatie & Onderhoud Partner in kop van noord-holland",
    metaDescription:
      "Klusbedrijf Henk Oost biedt professionele diensten voor al uw renovatie-, onderhouds- en timmerwerk in kop van noord-holland. 20+ jaar ervaring en 10 jaar garantie. Vraag vandaag nog een offerte aan!",
    canonicalUrl: process.env.BASE_URL || "http://localhost:3000/",
    ogUrl: process.env.BASE_URL || "http://localhost:3000/",
    ogTitle: "Klusbedrijf Henk Oost - Renovatie & Onderhoud Partner",
    ogDescription:
      "Professionele en betrouwbare klusdiensten in kop van noord-holland. Vakkundige timmerlieden met 20+ jaar ervaring.",
    ogImage: `${process.env.BASE_URL || "http://localhost:3000"}/images/logo.png`,
    twitterCard: "summary_large_image",
    twitterUrl: process.env.BASE_URL || "http://localhost:3000/",
    twitterTitle: "Klusbedrijf Henk Oost - Renovatie & Onderhoud Partner",
    twitterDescription:
      "Professionele en betrouwbare klusdiensten in kop van noord-holland. Vakkundige timmerlieden met 20+ jaar ervaring.",
    twitterImage: `${process.env.BASE_URL || "http://localhost:3000"}/images/logo.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    faqs: faqData, // Pass the raw FAQ data for Handlebars rendering
    metaKeywords: "klusbedrijf, renovatie, onderhoud, timmerwerk, garantie, Henk Oost, Noord-Holland, offerte, betrouwbaar"
  };
  res.render("index", seoData); // Pass all data to the template
});

app.get("/diensten", (req, res) => {
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Diensten", url: null }, // Current page has no URL (not clickable)
  ];

  // Define breadcrumb schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl + "/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Diensten",
        item: baseUrl + "/diensten",
      },
    ],
  };

  // Define Schema.org data for Services page
  const servicesSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Houten Kozijnen",
        url: `${baseUrl}/diensten/houten-kozijnen`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Deuren & Puien",
        url: `${baseUrl}/diensten#deuren-puien`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Overig Timmerwerk",
        url: `${baseUrl}/diensten#overig`,
      },
    ],
  };

  // Combine schemas into a single JSON-LD script
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, servicesSchema],
  };

  // Define SEO data for Services page
  const seoData = {
    pageTitle: "Onze Diensten - Klusbedrijf Henk Oost",
    metaDescription:
      "Ontdek ons complete aanbod van professionele diensten: houten kozijnen, deuren, puien en overig timmerwerk. Vakmanschap en kwaliteit in kop van noord-holland.",
    canonicalUrl: `${baseUrl}/diensten`,
    ogUrl: `${baseUrl}/diensten`,
    ogTitle: "Professionele Timmerdiensten - Klusbedrijf Henk Oost",
    ogDescription:
      "Vakkundig timmerwerk op maat: kozijnen, deuren, puien en meer. Bekijk ons complete aanbod van diensten.",
    ogImage: `${baseUrl}/images/logo.png`,
    twitterCard: "summary_large_image",
    twitterUrl: `${baseUrl}/diensten`,
    twitterTitle: "Professionele Timmerdiensten - Klusbedrijf Henk Oost",
    twitterDescription:
      "Vakkundig timmerwerk op maat: kozijnen, deuren, puien en meer. Bekijk ons complete aanbod van diensten.",
    twitterImage: `${baseUrl}/images/logo.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    metaKeywords: "diensten, timmerwerk, houten kozijnen, deuren, puien, maatwerk, onderhoud, renovatie, Noord-Holland, Henk Oost"
  };

  res.render("diensten", seoData);
});
// Keep the old route for backward compatibility
app.get("/diensten/houten-kozijnen", (req, res) => {
  res.redirect("/diensten/kozijnen-ramen-deuren");
});

app.get("/diensten/kozijnen-ramen-deuren", (req, res) => {
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Diensten", url: baseUrl + "/diensten" },
    { label: "Kozijnen, Ramen & Deuren", url: null }, // Current page has no URL (not clickable)
  ];

  // Define breadcrumb schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl + "/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Diensten",
        item: baseUrl + "/diensten",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Kozijnen, Ramen & Deuren",
        item: baseUrl + "/diensten/kozijnen-ramen-deuren",
      },
    ],
  };

  // Define Schema.org data for Kozijnen, Ramen & Deuren page
  const kozijnenRamenDeurenSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Kozijnen, Ramen & Deuren",
    provider: {
      "@type": "HomeAndConstructionBusiness",
      name: "Klusbedrijf Henk Oost",
      url: baseUrl + "/",
    },
    areaServed: {
      "@type": "Place",
      name: "kop van noord-holland",
    },
    description:
      "Professionele plaatsing, renovatie en onderhoud van houten kozijnen, ramen en deuren. Vakkundige installatie en reparatie voor optimale functionaliteit en uitstraling.",
    offers: {
      "@type": "Offer",
      priceSpecification: {
        "@type": "PriceSpecification",
        price: "Op aanvraag",
        priceCurrency: "EUR",
      },
    },
  };

  // Combine schemas into a single JSON-LD script
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, kozijnenRamenDeurenSchema],
  };

  // Define SEO data for Kozijnen, Ramen & Deuren page
  const seoData = {
    pageTitle: "Kozijnen, Ramen & Deuren Specialist - Klusbedrijf Henk Oost",
    metaDescription:
      "Specialist in houten kozijnen, ramen en deuren: plaatsing, renovatie en onderhoud. Van deurkozijnen tot klemmende ramen, wij bieden vakkundige oplossingen. Vraag een vrijblijvende offerte aan.",
    canonicalUrl: `${baseUrl}/diensten/kozijnen-ramen-deuren`,
    ogUrl: `${baseUrl}/diensten/kozijnen-ramen-deuren`,
    ogTitle: "Kozijnen, Ramen & Deuren Specialist - Klusbedrijf Henk Oost",
    ogDescription:
      "Vakkundige plaatsing, renovatie en reparatie van houten kozijnen, ramen en deuren. Voor optimale functionaliteit en uitstraling van uw woning.",
    ogImage: `${baseUrl}/images/frames_windows.png`,
    twitterCard: "summary_large_image",
    twitterUrl: `${baseUrl}/diensten/kozijnen-ramen-deuren`,
    twitterTitle: "Kozijnen, Ramen & Deuren Specialist - Klusbedrijf Henk Oost",
    twitterDescription:
      "Vakkundige plaatsing, renovatie en reparatie van houten kozijnen, ramen en deuren. Voor optimale functionaliteit en uitstraling van uw woning.",
    twitterImage: `${baseUrl}/images/frames_windows.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    metaKeywords: "kozijnen, ramen, deuren, houten kozijnen, renovatie, onderhoud, plaatsing, reparatie, Noord-Holland, Henk Oost"
  };

  res.render("diensten/kozijnen-ramen-deuren", seoData);
});

app.get("/diensten/houtconstructies-uitbouw", (req, res) => {
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Diensten", url: baseUrl + "/diensten" },
    { label: "Houtconstructies & Uitbouw", url: null }, // Current page has no URL (not clickable)
  ];

  // Define breadcrumb schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl + "/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Diensten",
        item: baseUrl + "/diensten",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Houtconstructies & Uitbouw",
        item: baseUrl + "/diensten/houtconstructies-uitbouw",
      },
    ],
  };

  // Define Schema.org data for Houtconstructies & Uitbouw page
  const houtconstructiesSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Houtconstructies & Uitbouw",
    provider: {
      "@type": "HomeAndConstructionBusiness",
      name: "Klusbedrijf Henk Oost",
      url: baseUrl + "/",
    },
    areaServed: {
      "@type": "Place",
      name: "kop van noord-holland",
    },
    description:
      "Vakkundige realisatie van grotere houten constructies en uitbouw. Van dakkapellen en serres tot overkappingen en carports. Duurzaam en op maat gemaakt.",
    offers: {
      "@type": "Offer",
      priceSpecification: {
        "@type": "PriceSpecification",
        price: "Op aanvraag",
        priceCurrency: "EUR",
      },
    },
  };

  // Combine schemas into a single JSON-LD script
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, houtconstructiesSchema],
  };

  // Define SEO data for Houtconstructies & Uitbouw page
  const seoData = {
    pageTitle: "Houtconstructies & Uitbouw Specialist - Klusbedrijf Henk Oost",
    metaDescription:
      "Specialist in houten constructies en uitbouw: dakkapellen, serres, overkappingen, veranda's, carports en dakramen. Vakkundig en duurzaam gerealiseerd. Vraag een vrijblijvende offerte aan.",
    canonicalUrl: `${baseUrl}/diensten/houtconstructies-uitbouw`,
    ogUrl: `${baseUrl}/diensten/houtconstructies-uitbouw`,
    ogTitle: "Houtconstructies & Uitbouw Specialist - Klusbedrijf Henk Oost",
    ogDescription:
      "Vakkundige realisatie van grotere houten constructies en uitbouw. Van dakkapellen en serres tot overkappingen en carports. Duurzaam en op maat gemaakt.",
    ogImage: `${baseUrl}/images/other.png`,
    twitterCard: "summary_large_image",
    twitterUrl: `${baseUrl}/diensten/houtconstructies-uitbouw`,
    twitterTitle:
      "Houtconstructies & Uitbouw Specialist - Klusbedrijf Henk Oost",
    twitterDescription:
      "Vakkundige realisatie van grotere houten constructies en uitbouw. Van dakkapellen en serres tot overkappingen en carports. Duurzaam en op maat gemaakt.",
    twitterImage: `${baseUrl}/images/other.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    metaKeywords: "houtconstructies, uitbouw, dakkapellen, serres, overkappingen, carports, maatwerk, Noord-Holland, Henk Oost"
  };

  res.render("diensten/houtconstructies-uitbouw", seoData);
});

app.get("/diensten/tuin-buiten-houtwerk", (req, res) => {
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Diensten", url: baseUrl + "/diensten" },
    { label: "Tuin & Buiten Houtwerk", url: null }, // Current page has no URL (not clickable)
  ];

  // Define breadcrumb schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl + "/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Diensten",
        item: baseUrl + "/diensten",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Tuin & Buiten Houtwerk",
        item: baseUrl + "/diensten/tuin-buiten-houtwerk",
      },
    ],
  };

  // Define Schema.org data for Tuin & Buiten Houtwerk page
  const tuinHoutwerkSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Tuin & Buiten Houtwerk",
    provider: {
      "@type": "HomeAndConstructionBusiness",
      name: "Klusbedrijf Henk Oost",
      url: baseUrl + "/",
    },
    areaServed: {
      "@type": "Place",
      name: "kop van noord-holland",
    },
    description:
      "Vakkundige realisatie van houten constructies voor uw tuin en buitenruimte. Van schuttingen en tuinhekken tot tuinhuizen en schuren. Duurzaam en op maat gemaakt.",
    offers: {
      "@type": "Offer",
      priceSpecification: {
        "@type": "PriceSpecification",
        price: "Op aanvraag",
        priceCurrency: "EUR",
      },
    },
  };

  // Combine schemas into a single JSON-LD script
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, tuinHoutwerkSchema],
  };

  // Define SEO data for Tuin & Buiten Houtwerk page
  const seoData = {
    pageTitle: "Tuin & Buiten Houtwerk Specialist - Klusbedrijf Henk Oost",
    metaDescription:
      "Specialist in houten constructies voor uw tuin: schuttingen, tuinhekken, balustrades, tuinhuizen en schuren. Vakkundig en duurzaam gerealiseerd. Vraag een vrijblijvende offerte aan.",
    canonicalUrl: `${baseUrl}/diensten/tuin-buiten-houtwerk`,
    ogUrl: `${baseUrl}/diensten/tuin-buiten-houtwerk`,
    ogTitle: "Tuin & Buiten Houtwerk Specialist - Klusbedrijf Henk Oost",
    ogDescription:
      "Vakkundige realisatie van houten constructies voor uw tuin en buitenruimte. Van schuttingen en tuinhekken tot tuinhuizen en schuren. Duurzaam en op maat gemaakt.",
    ogImage: `${baseUrl}/images/other.png`,
    twitterCard: "summary_large_image",
    twitterUrl: `${baseUrl}/diensten/tuin-buiten-houtwerk`,
    twitterTitle: "Tuin & Buiten Houtwerk Specialist - Klusbedrijf Henk Oost",
    twitterDescription:
      "Vakkundige realisatie van houten constructies voor uw tuin en buitenruimte. Van schuttingen en tuinhekken tot tuinhuizen en schuren. Duurzaam en op maat gemaakt.",
    twitterImage: `${baseUrl}/images/other.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    metaKeywords: "tuin, buiten, houtwerk, schuttingen, tuinhuizen, schuren, balustrades, Noord-Holland, Henk Oost"
  };

  res.render("diensten/tuin-buiten-houtwerk", seoData);
});

app.get("/diensten/interieur-montage", (req, res) => {
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Diensten", url: baseUrl + "/diensten" },
    { label: "Interieur & Montage", url: null }, // Current page has no URL (not clickable)
  ];

  // Define breadcrumb schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl + "/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Diensten",
        item: baseUrl + "/diensten",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Interieur & Montage",
        item: baseUrl + "/diensten/interieur-montage",
      },
    ],
  };

  // Define Schema.org data for Interieur & Montage page
  const interieurMontageSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Interieur & Montage",
    provider: {
      "@type": "HomeAndConstructionBusiness",
      name: "Klusbedrijf Henk Oost",
      url: baseUrl + "/",
    },
    areaServed: {
      "@type": "Place",
      name: "kop van noord-holland",
    },
    description:
      "Vakkundige montage en installatie van interieur elementen. Van wandpanelen en gordijnrails tot zonwering. Precies en netjes uitgevoerd.",
    offers: {
      "@type": "Offer",
      priceSpecification: {
        "@type": "PriceSpecification",
        price: "Op aanvraag",
        priceCurrency: "EUR",
      },
    },
  };

  // Combine schemas into a single JSON-LD script
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, interieurMontageSchema],
  };

  // Define SEO data for Interieur & Montage page
  const seoData = {
    pageTitle: "Interieur & Montage Specialist - Klusbedrijf Henk Oost",
    metaDescription:
      "Specialist in interieur montage: wandpanelen, gordijnrails, rolgordijnen, vouwgordijnen en zonwering. Vakkundig en netjes gemonteerd. Vraag een vrijblijvende offerte aan.",
    canonicalUrl: `${baseUrl}/diensten/interieur-montage`,
    ogUrl: `${baseUrl}/diensten/interieur-montage`,
    ogTitle: "Interieur & Montage Specialist - Klusbedrijf Henk Oost",
    ogDescription:
      "Vakkundige montage en installatie van interieur elementen. Van wandpanelen en gordijnrails tot zonwering. Precies en netjes uitgevoerd.",
    ogImage: `${baseUrl}/images/other.png`,
    twitterCard: "summary_large_image",
    twitterUrl: `${baseUrl}/diensten/interieur-montage`,
    twitterTitle: "Interieur & Montage Specialist - Klusbedrijf Henk Oost",
    twitterDescription:
      "Vakkundige montage en installatie van interieur elementen. Van wandpanelen en gordijnrails tot zonwering. Precies en netjes uitgevoerd.",
    twitterImage: `${baseUrl}/images/other.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    metaKeywords: "interieur, montage, wandpanelen, gordijnrails, zonwering, installatie, Noord-Holland, Henk Oost"
  };

  res.render("diensten/interieur-montage", seoData);
});

app.get("/diensten/deuren-puien", (req, res) => {
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Diensten", url: baseUrl + "/diensten" },
    { label: "Deuren & Puien", url: null }, // Current page has no URL (not clickable)
  ];

  // Define breadcrumb schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl + "/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Diensten",
        item: baseUrl + "/diensten",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Deuren & Puien",
        item: baseUrl + "/diensten/deuren-puien",
      },
    ],
  };

  // Define Schema.org data for Doors & Frames page
  const deurenPuienSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Deuren & Puien",
    provider: {
      "@type": "HomeAndConstructionBusiness",
      name: "Klusbedrijf Henk Oost",
      url: baseUrl + "/",
    },
    areaServed: {
      "@type": "Place",
      name: "kop van noord-holland",
    },
    description:
      "Vakkundige installatie van stijlvolle en veilige houten binnen- en buitendeuren, en schuifpuien. Maatwerk voor uw woning.",
    offers: {
      "@type": "Offer",
      priceSpecification: {
        "@type": "PriceSpecification",
        price: "Op aanvraag",
        priceCurrency: "EUR",
      },
    },
  };

  // Combine schemas into a single JSON-LD script
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, deurenPuienSchema],
  };

  // Define SEO data for Doors & Frames page
  const seoData = {
    pageTitle: "Deuren & Puien Specialist - Klusbedrijf Henk Oost",
    metaDescription:
      "Specialist in houten deuren en puien: plaatsing, renovatie en onderhoud. Stijlvolle en veilige oplossingen op maat voor uw woning. Vraag een vrijblijvende offerte aan.",
    canonicalUrl: `${baseUrl}/diensten/deuren-puien`,
    ogUrl: `${baseUrl}/diensten/deuren-puien`,
    ogTitle: "Deuren & Puien Specialist - Klusbedrijf Henk Oost",
    ogDescription:
      "Vakkundige installatie van stijlvolle en veilige houten binnen- en buitendeuren, en schuifpuien. Maatwerk voor uw woning.",
    ogImage: `${baseUrl}/images/doors.png`,
    twitterCard: "summary_large_image",
    twitterUrl: `${baseUrl}/diensten/deuren-puien`,
    twitterTitle: "Deuren & Puien Specialist - Klusbedrijf Henk Oost",
    twitterDescription:
      "Vakkundige installatie van stijlvolle en veilige houten binnen- en buitendeuren, en schuifpuien. Maatwerk voor uw woning.",
    twitterImage: `${baseUrl}/images/doors.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    metaKeywords: "deuren, puien, houten deuren, schuifpuien, renovatie, maatwerk, Noord-Holland, Henk Oost"
  };

  res.render("diensten/deuren-puien", seoData);
});

app.get("/diensten/maatwerk-timmerwerk", (req, res) => {
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Diensten", url: baseUrl + "/diensten" },
    { label: "Maatwerk Timmerwerk", url: null }, // Current page has no URL (not clickable)
  ];

  // Define breadcrumb schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl + "/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Diensten",
        item: baseUrl + "/diensten",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Maatwerk Timmerwerk",
        item: baseUrl + "/diensten/maatwerk-timmerwerk",
      },
    ],
  };

  // Define Schema.org data for Custom Carpentry page
  const timmerwerkSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Maatwerk Timmerwerk",
    provider: {
      "@type": "HomeAndConstructionBusiness",
      name: "Klusbedrijf Henk Oost",
      url: baseUrl + "/",
    },
    areaServed: {
      "@type": "Place",
      name: "kop van noord-holland",
    },
    description:
      "Vakkundig maatwerk timmerwerk voor uw woning: van inbouwkasten en lambrisering tot dakramen en schuttingen. Precies volgens uw wensen gerealiseerd.",
    offers: {
      "@type": "Offer",
      priceSpecification: {
        "@type": "PriceSpecification",
        price: "Op aanvraag",
        priceCurrency: "EUR",
      },
    },
  };

  // Combine schemas into a single JSON-LD script
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, timmerwerkSchema],
  };

  // Define SEO data for Custom Carpentry page
  const seoData = {
    pageTitle: "Maatwerk Timmerwerk Specialist - Klusbedrijf Henk Oost",
    metaDescription:
      "Specialist in maatwerk timmerwerk: inbouwkasten, lambrisering, dakramen, schuttingen en meer. Vakkundig en precies volgens uw wensen gerealiseerd. Vraag een vrijblijvende offerte aan.",
    canonicalUrl: `${baseUrl}/diensten/maatwerk-timmerwerk`,
    ogUrl: `${baseUrl}/diensten/maatwerk-timmerwerk`,
    ogTitle: "Maatwerk Timmerwerk Specialist - Klusbedrijf Henk Oost",
    ogDescription:
      "Vakkundig maatwerk timmerwerk voor uw woning: van inbouwkasten en lambrisering tot dakramen en schuttingen. Precies volgens uw wensen gerealiseerd.",
    ogImage: `${baseUrl}/images/other.png`,
    twitterCard: "summary_large_image",
    twitterUrl: `${baseUrl}/diensten/maatwerk-timmerwerk`,
    twitterTitle: "Maatwerk Timmerwerk Specialist - Klusbedrijf Henk Oost",
    twitterDescription:
      "Vakkundig maatwerk timmerwerk voor uw woning: van inbouwkasten en lambrisering tot dakramen en schuttingen. Precies volgens uw wensen gerealiseerd.",
    twitterImage: `${baseUrl}/images/other.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    metaKeywords: "maatwerk, timmerwerk, inbouwkasten, lambrisering, dakramen, schuttingen, Noord-Holland, Henk Oost"
  };

  res.render("diensten/maatwerk-timmerwerk", seoData);
});

app.get("/diensten/onderhoud-reparatie", (req, res) => {
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Diensten", url: baseUrl + "/diensten" },
    { label: "Onderhoud & Reparatie", url: null }, // Current page has no URL (not clickable)
  ];

  // Define breadcrumb schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl + "/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Diensten",
        item: baseUrl + "/diensten",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Onderhoud & Reparatie",
        item: baseUrl + "/diensten/onderhoud-reparatie",
      },
    ],
  };

  // Define Schema.org data for Maintenance & Repair page
  const onderhoudSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Onderhoud & Reparatie",
    provider: {
      "@type": "HomeAndConstructionBusiness",
      name: "Klusbedrijf Henk Oost",
      url: baseUrl + "/",
    },
    areaServed: {
      "@type": "Place",
      name: "kop van noord-holland",
    },
    description:
      "Professioneel onderhoud en reparatie van houten kozijnen, deuren, vloeren en ander timmerwerk. Verlengt de levensduur en voorkomt kostbare vervangingen.",
    offers: {
      "@type": "Offer",
      priceSpecification: {
        "@type": "PriceSpecification",
        price: "Op aanvraag",
        priceCurrency: "EUR",
      },
    },
  };

  // Combine schemas into a single JSON-LD script
  const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, onderhoudSchema],
  };

  // Define SEO data for Maintenance & Repair page
  const seoData = {
    pageTitle: "Onderhoud & Reparatie Specialist - Klusbedrijf Henk Oost",
    metaDescription:
      "Specialist in onderhoud en reparatie van houten kozijnen, deuren, vloeren en ander timmerwerk. Verlengt de levensduur en voorkomt kostbare vervangingen. Vraag een vrijblijvende offerte aan.",
    canonicalUrl: `${baseUrl}/diensten/onderhoud-reparatie`,
    ogUrl: `${baseUrl}/diensten/onderhoud-reparatie`,
    ogTitle: "Onderhoud & Reparatie Specialist - Klusbedrijf Henk Oost",
    ogDescription:
      "Professioneel onderhoud en reparatie van houten kozijnen, deuren, vloeren en ander timmerwerk. Verlengt de levensduur en voorkomt kostbare vervangingen.",
    ogImage: `${baseUrl}/images/onderhoud-reparatie.jpg`,
    twitterCard: "summary_large_image",
    twitterUrl: `${baseUrl}/diensten/onderhoud-reparatie`,
    twitterTitle: "Onderhoud & Reparatie Specialist - Klusbedrijf Henk Oost",
    twitterDescription:
      "Professioneel onderhoud en reparatie van houten kozijnen, deuren, vloeren en ander timmerwerk. Verlengt de levensduur en voorkomt kostbare vervangingen.",
    twitterImage: `${baseUrl}/images/onderhoud-reparatie.jpg`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    metaKeywords: "onderhoud, reparatie, kozijnen, deuren, vloeren, timmerwerk, levensduur, Noord-Holland, Henk Oost"
  };

  res.render("diensten/onderhoud-reparatie", seoData);
});

// Projecten page route (placeholder for future implementation)
app.get("/projecten", (req, res) => {
  // Define Schema.org data for Projects page
  const projectsSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Projecten - Klusbedrijf Henk Oost",
    description:
      "Bekijk onze recente projecten en realisaties. Van kozijnrenovaties tot complete verbouwingen in kop van noord-holland.",
    publisher: {
      "@type": "Organization",
      name: "Klusbedrijf Henk Oost",
      logo: {
        "@type": "ImageObject",
        url: `${
          process.env.BASE_URL || "http://localhost:3000"
        }/images/logo.png`,
      },
    },
  };

  // Define SEO data for Projects page
  const seoData = {
    pageTitle: "Onze Projecten - Klusbedrijf Henk Oost",
    metaDescription:
      "Bekijk onze recente projecten en realisaties. Van kozijnrenovaties tot complete verbouwingen in kop van noord-holland. Vakmanschap en kwaliteit in elk project.",
    canonicalUrl: `${
      process.env.BASE_URL || "http://localhost:3000"
    }/projecten`,
    ogUrl: `${process.env.BASE_URL || "http://localhost:3000"}/projecten`,
    ogTitle: "Projecten & Realisaties - Klusbedrijf Henk Oost",
    ogDescription:
      "Bekijk onze recente projecten en realisaties. Vakmanschap en kwaliteit in elk project.",
    ogImage: `${
      process.env.BASE_URL || "http://localhost:3000"
    }/images/logo.png`,
    twitterCard: "summary_large_image",
    twitterUrl: `${process.env.BASE_URL || "http://localhost:3000"}/projecten`,
    twitterTitle: "Projecten & Realisaties - Klusbedrijf Henk Oost",
    twitterDescription:
      "Bekijk onze recente projecten en realisaties. Vakmanschap en kwaliteit in elk project.",
    twitterImage: `${
      process.env.BASE_URL || "http://localhost:3000"
    }/images/logo.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      projectsSchema,
      null,
      2
    )}</script>`,
  };

  // For now, redirect to home page since the page is not implemented yet
  // When the page is implemented, change this to: res.render('projecten', seoData);
  res.redirect("/");
});

// Route for Over Ons page
app.get("/over-ons", (req, res) => {
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";

  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Over Ons", url: null }, // Current page
  ];

  // Define breadcrumb schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl + "/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Over Ons",
        item: baseUrl + "/over-ons",
      },
    ],
  };

  // Define Organization Schema (can reuse parts from homepage schema if desired)
  const organizationSchema = {
      "@context": "https://schema.org",
      "@type": "HomeAndConstructionBusiness", // Or Organization/LocalBusiness
      name: "Klusbedrijf Henk Oost",
      url: baseUrl,
      logo: `${baseUrl}/images/logo.png`,
      description: "Leer meer over Klusbedrijf Henk Oost, uw betrouwbare partner voor renovatie en timmerwerk in de kop van Noord-Holland. Ontdek onze ervaring, waarden en werkwijze.",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Soembastraat 46",
        addressLocality: "Den Helder",
        postalCode: "1782 SP",
        addressRegion: "Noord-Holland",
        addressCountry: "NL",
      },
      telephone: "+31629397687",
      areaServed: {
        "@type": "Place",
        name: "kop van noord-holland",
      },
      // Add more details like founder, foundingDate, etc. if available
  };

  // Combine schemas
   const combinedSchema = {
    "@context": "https://schema.org",
    "@graph": [breadcrumbSchema, organizationSchema], // Combine breadcrumbs and organization info
  };


  // Define SEO data for Over Ons page
  const seoData = {
    pageTitle: "Over Ons - Klusbedrijf Henk Oost | Ervaring & Vakmanschap",
    metaDescription: "Leer meer over Klusbedrijf Henk Oost, uw betrouwbare partner voor renovatie en timmerwerk in de kop van Noord-Holland. Ontdek onze ervaring, waarden en werkwijze.",
    canonicalUrl: `${baseUrl}/over-ons`,
    ogUrl: `${baseUrl}/over-ons`,
    ogTitle: "Over Klusbedrijf Henk Oost - Uw Partner in Vakmanschap",
    ogDescription: "Ontdek het verhaal achter Klusbedrijf Henk Oost, onze expertise en toewijding aan kwaliteit in timmerwerk en renovaties.",
    ogImage: `${baseUrl}/images/logo.png`, // Use a relevant image if available, else logo
    twitterCard: "summary",
    twitterUrl: `${baseUrl}/over-ons`,
    twitterTitle: "Over Klusbedrijf Henk Oost - Uw Partner in Vakmanschap",
    twitterDescription: "Ontdek het verhaal achter Klusbedrijf Henk Oost, onze expertise en toewijding aan kwaliteit.",
    twitterImage: `${baseUrl}/images/logo.png`,
    jsonLdSchema: `<script type="application/ld+json">${JSON.stringify(
      combinedSchema,
      null,
      2
    )}</script>`,
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    metaKeywords: "over ons, klusbedrijf, ervaring, vakmanschap, Henk Oost, Noord-Holland, timmerwerk, renovatie"
  };

  res.render("over-ons", seoData);
});

// GET route for the contact page
app.get("/contact", (req, res) => {
  logger.info(`GET /contact - Rendering contact page`);
  
  // Define breadcrumbs for this page
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Contact", url: null } // Current page has no URL (not clickable)
  ];
  
  res.render("contact", {
    layout: "main", // Ensure the main layout is used
    pageTitle: "Contact - Klusbedrijf Henk Oost",
    metaDescription: "Neem contact op met Klusbedrijf Henk Oost voor vragen, offertes of advies over uw klusproject. Bel, mail of vul het formulier in.",
    // Add any other necessary variables for the contact page context
    ogTitle: "Contacteer Klusbedrijf Henk Oost",
    ogDescription: "Stel uw vraag of vraag een offerte aan bij Klusbedrijf Henk Oost.",
    ogUrl: `${process.env.BASE_URL || 'http://localhost:' + PORT}/contact`,
    // ogImage: `${process.env.BASE_URL || 'http://localhost:' + PORT}/images/og-contact.jpg`, // Optional: Add specific OG image
    twitterCard: "summary",
    twitterTitle: "Contacteer Klusbedrijf Henk Oost",
    twitterDescription: "Stel uw vraag of vraag een offerte aan bij Klusbedrijf Henk Oost.",
    // twitterImage: `${process.env.BASE_URL || 'http://localhost:' + PORT}/images/twitter-contact.jpg`, // Optional: Add specific Twitter image
    // jsonLdSchema: JSON.stringify({...}) // Optional: Add specific JSON-LD for contact page
    breadcrumbs: breadcrumbs,
    metaKeywords: "contact, telefoonnummer, e-mail, offerte, vraag, advies, Henk Oost, Noord-Holland, klusbedrijf"
  });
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
        return res.redirect("/contact?message=error&reason=missing_fields");
      }
    }
    
    // Log successful submission details (but mask email for privacy)
    const maskedEmail = email.replace(/(.{2})(.*)(@.*)/, "$1***$3");
    logger.info(`POST /contact - Valid submission from: ${name}, ${maskedEmail}, phone: ${phone || 'Not provided'}`);
    
    // Format the message by replacing newlines with <br> tags for HTML email
    const formattedMessage = message.replace(/\n/g, '<br>');
    
    // Load the email template
    const templatePath = path.join(__dirname, 'views', 'emails', 'contact-submission.handlebars');
    let emailTemplate;
    
    try {
      emailTemplate = fs.readFileSync(templatePath, 'utf8');
    } catch (templateError) {
      logger.error(`POST /contact - Error loading email template: ${templateError.message}`);
      throw new Error('Failed to load email template');
    }
    
    // Compile the template with Handlebars
    const compiledTemplate = Handlebars.compile(emailTemplate);
    
    // Render the template with data
    const htmlContent = compiledTemplate({
      name,
      email,
      phone: phone || 'Niet opgegeven',
      message: formattedMessage,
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
        // Use query param to indicate error on redirect
        return res.redirect("/contact?message=error&reason=email_sending_failed");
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
      // Use query param to indicate error on redirect
      return res.redirect("/contact?message=error&reason=processing_failed");
    }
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
  
  // Define breadcrumbs for this page
  const baseUrl = process.env.BASE_URL || "http://localhost:3000";
  const breadcrumbs = [
    { label: "Home", url: baseUrl + "/" },
    { label: "Offerte Aanvragen", url: null } // Current page has no URL (not clickable)
  ];
  
  res.render("offerte-aanvragen", {
    layout: "main",
    pageTitle: "Offerte Aanvragen - Klusbedrijf Henk Oost",
    metaDescription: "Vraag eenvoudig en vrijblijvend een offerte aan bij Klusbedrijf Henk Oost voor uw renovatie-, verbouw- of onderhoudsproject.",
    ogTitle: "Offerte Aanvragen - Klusbedrijf Henk Oost",
    ogDescription: "Vraag eenvoudig en vrijblijvend een offerte aan voor uw project. Wij reageren binnen 48 uur met een passend voorstel.",
    ogUrl: `${baseUrl}/offerte-aanvragen`,
    twitterCard: "summary",
    twitterTitle: "Offerte Aanvragen - Klusbedrijf Henk Oost",
    twitterDescription: "Vraag eenvoudig en vrijblijvend een offerte aan voor uw project. Wij reageren binnen 48 uur met een passend voorstel.",
    breadcrumbs: breadcrumbs,
    metaKeywords: "offerte, prijsopgave, aanvraag, renovatie, onderhoud, timmerwerk, Henk Oost, Noord-Holland, klusbedrijf"
  });
});

app.get("/werkgebied", (req, res) => {
  // Define breadcrumbs for this page
  const breadcrumbs = [
    { label: "Home", url: "/" },
    { label: "Werkgebied" }
  ];

  // Define breadcrumb schema for SEO
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": crumb.label,
      "item": crumb.url ? `${process.env.BASE_URL || "http://localhost:3000"}${crumb.url}` : undefined
    }))
  };

  res.render("werkgebied", {
    title: "Werkgebied | Klusbedrijf Henk Oost",
    description: "Bekijk ons werkgebied in Den Helder en de Kop van Noord-Holland. Klusbedrijf Henk Oost staat voor u klaar in de regio Den Helder, Anna Paulowna, Callantsoog, Julianadorp, Breezand, en 't Zand.",
    metaImage: "/images/hero_image_1.png",
    breadcrumbs: breadcrumbs, // Pass breadcrumbs to the template
    schema: breadcrumbSchema // Pass schema for SEO
  });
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
