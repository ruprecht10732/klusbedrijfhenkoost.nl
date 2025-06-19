const path = require('path');

const BASE_URL = process.env.BASE_URL || "https://klusbedrijfhenkoost.nl";
const DEFAULT_LOGO = `${BASE_URL}/images/logo.png`;
const DEFAULT_BUSINESS_NAME = "Klusbedrijf Henk Oost";
const DEFAULT_AREA_SERVED_NAME = "kop van noord-holland";
const DEFAULT_ADDRESS = {
  "@type": "PostalAddress",
  streetAddress: "Soembastraat 46",
  addressLocality: "Den Helder",
  postalCode: "1782 SP",
  addressRegion: "Noord-Holland",
  addressCountry: "NL",
};
const DEFAULT_TELEPHONE = "+31629397687";

/**
 * Generates the base SEO data object.
 * @param {object} config - Page specific configuration.
 * @param {string} config.pageTitle - The title tag content.
 * @param {string} config.metaDescription - The meta description content.
 * @param {string} config.canonicalPath - The canonical URL path (e.g., '/diensten').
 * @param {string} [config.ogImage] - Specific Open Graph image URL. Defaults to logo.
 * @param {string} [config.twitterCard] - Twitter card type. Defaults to 'summary_large_image'.
 * @param {string[]} [config.metaKeywords] - Array of meta keywords.
 * @returns {object} SEO data object.
 */
function generateBaseSeoData(pageData) {
  const defaultTitle = 'Klusbedrijf Henk Oost - Uw Vakkundige Partner in Den Helder';
  const defaultDescription = 'Klusbedrijf Henk Oost is uw betrouwbare partner voor timmerwerk, renovatie, en onderhoud in Den Helder en omstreken.';
  const defaultOgImage = 'https://www.klusbedrijfhenkoost.nl/images/logo.png';

  const title = pageData?.pageTitle || defaultTitle;
  const metaDescription = pageData?.metaDescription || defaultDescription;

  // Safely access the image url, falling back to a default
  const ogImage = pageData?.ogImage || defaultOgImage;

  return {
    title: title,
    metaDescription: metaDescription,
    ogTitle: pageData?.ogTitle || title,
    ogDescription: metaDescription,
    ogImage: ogImage,
    canonicalPath: pageData?.canonicalPath || '/',
  };
}

/**
 * Generates BreadcrumbList schema.
 * @param {Array<{label: string, url?: string}>} breadcrumbs - Array of breadcrumb objects.
 * @returns {object} BreadcrumbList schema object.
 */
function generateBreadcrumbSchema(breadcrumbs) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      // Only add 'item' if a URL is provided
      ...(crumb.url && { item: `${BASE_URL}${crumb.url}` }),
    })),
  };
}

/**
 * Generates Service schema.
 * @param {object} details - Service specific details.
 * @param {string} details.serviceType - Name of the service.
 * @param {string} details.description - Description of the service.
 * @param {string} [details.price] - Price indication (e.g., "Op aanvraag").
 * @param {string} [details.areaServedName] - Specific area served for this service.
 * @param {string} [details.pageUrl] - The canonical URL path of the service page.
 * @param {object} [details.image] - Image object with path property.
 * @returns {object} Service schema object.
 */
function generateServiceSchema(details) {
  const serviceUrl = details.pageUrl ? `${BASE_URL}${details.pageUrl}` : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    ...(serviceUrl && { "@id": serviceUrl }),
    name: details.serviceType,
    serviceType: details.serviceType,
    description: details.description,
    ...(details.image && {
      image: {
        "@type": "ImageObject",
        "url": `${BASE_URL}${details.image.path}`,
        "caption": details.image.alt
      }
    }),
    provider: {
      "@type": "HomeAndConstructionBusiness",
      "@id": `${BASE_URL}/#organization`,
      name: DEFAULT_BUSINESS_NAME,
    },
    areaServed: {
      "@type": "Place",
      name: details.areaServedName || DEFAULT_AREA_SERVED_NAME,
    },
    offers: {
      "@type": "Offer",
      price: details.price,
      priceCurrency: "EUR",
      ...(serviceUrl && { url: serviceUrl }),
    },
    ...(serviceUrl && { mainEntityOfPage: { "@type": "WebPage", "@id": serviceUrl } }),
  };
}
/**
 * Generates FAQPage schema.
 * @param {Array<{question: string, answer: string}>} faqData - Array of FAQ items.
 * @returns {object} FAQPage schema object.
 */
function generateFaqSchema(faqData) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqData.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

/**
 * Generates HomeAndConstructionBusiness schema.
 * @param {object} [data] Optional business data object. If provided, it will be used to generate the schema.
 * @returns {object} HomeAndConstructionBusiness schema object.
 */
function generateBusinessSchema(data) {
  if (data) {
    return data;
  }
  return {
    "@type": "HomeAndConstructionBusiness",
    "@id": `${BASE_URL}/#organization`, // Unique ID for the main business entity
    name: DEFAULT_BUSINESS_NAME,
    url: `${BASE_URL}/`,
    logo: DEFAULT_LOGO,
    description: `${DEFAULT_BUSINESS_NAME} biedt professionele diensten voor al uw renovatie-, onderhouds- en timmerwerk in ${DEFAULT_AREA_SERVED_NAME}. Vraag vandaag nog een offerte aan!`,
    address: DEFAULT_ADDRESS,
    telephone: DEFAULT_TELEPHONE,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: DEFAULT_TELEPHONE,
      contactType: "Customer Service", // General contact type
    },
    areaServed: {
      "@type": "Place",
      name: DEFAULT_AREA_SERVED_NAME,
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "07:00",
      closes: "19:00",
    },
  };
}

/**
 * Generates Organization schema (HomeAndConstructionBusiness) for pages like About Us.
 * @param {string} description - Page-specific description for the organization schema.
 * @param {string} pagePath - The canonical path of the page this schema is for (e.g., '/over-mij').
 * @returns {object} Organization schema object.
 */
function generateOrganizationSchema(description, pagePath) {
  return {
    "@type": "HomeAndConstructionBusiness",
    "@id": `${BASE_URL}${pagePath}#organization`, // Unique ID for this page's org representation
    name: DEFAULT_BUSINESS_NAME,
    url: `${BASE_URL}/`, // Main URL of the business
    logo: DEFAULT_LOGO,
    description: description, // Page-specific description
    address: DEFAULT_ADDRESS,
    telephone: DEFAULT_TELEPHONE,
    areaServed: {
      "@type": "Place",
      name: DEFAULT_AREA_SERVED_NAME,
    },
    // Optionally, add openingHoursSpecification if relevant here too
  };
}


/**
 * Wraps multiple schemas in a @graph structure for JSON-LD.
 * @param {object[]} schemas - Array of schema objects.
 * @returns {string} JSON-LD script tag string.
 */
function generateJsonLdScript(schemas) {
  if (!schemas || schemas.length === 0) {
    return "";
  }

  const combinedSchema = {
    "@context": "https://schema.org",
    // If only one schema, output directly, otherwise use @graph
    ...(schemas.length === 1 ? schemas[0] : { "@graph": schemas }),
  };

  // Use JSON.stringify with indentation for readability
  return `<script type="application/ld+json">${JSON.stringify(
    combinedSchema,
    null,
    2
  )}</script>`;
}

function generateArticleSchema(pageData) {
  const firstParagraph = pageData.mainContent.find(item => item.type === 'p');
  const articleDescription = firstParagraph ? firstParagraph.text.replace(/<[^>]*>?/gm, '') : pageData.metaDescription;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${BASE_URL}${pageData.canonicalPath}`
    },
    "headline": pageData.pageTitle,
    "description": articleDescription,
    "image": `${BASE_URL}${pageData.image.path}`,
    "author": {
      "@type": "Organization",
      "name": DEFAULT_BUSINESS_NAME,
      "url": BASE_URL
    },
    "publisher": {
      "@type": "Organization",
      "name": DEFAULT_BUSINESS_NAME,
      "logo": {
        "@type": "ImageObject",
        "url": DEFAULT_LOGO
      }
    },
    "datePublished": "2023-10-26",
    "dateModified": "2023-10-26"
  };
}

function generateHowToSchema(pageData) {
  if (!pageData || !pageData.howTo) {
    return null;
  }

  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: pageData.howTo.name,
    step: pageData.howTo.steps.map(step => ({
      "@type": step['@type'],
      name: step.name,
      text: step.text,
      url: step.url
    }))
  };
}

module.exports = {
  generateBaseSeoData,
  generateBreadcrumbSchema,
  generateServiceSchema,
  generateFaqSchema,
  generateBusinessSchema,
  generateOrganizationSchema,
  generateJsonLdScript,
  generateArticleSchema,
  generateHowToSchema,
  BASE_URL, // Export BASE_URL if needed elsewhere
};