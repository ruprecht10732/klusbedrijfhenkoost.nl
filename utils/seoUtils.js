const path = require('path');

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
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
function generateBaseSeoData(config) {
  const canonicalUrl = `${BASE_URL}${config.canonicalPath}`;
  const ogImage = config.ogImage ? `${BASE_URL}${config.ogImage}` : DEFAULT_LOGO;

  return {
    pageTitle: config.pageTitle,
    metaDescription: config.metaDescription,
    canonicalUrl: canonicalUrl,
    ogUrl: canonicalUrl,
    ogTitle: config.ogTitle || config.pageTitle, // Default OG title to page title
    ogDescription: config.ogDescription || config.metaDescription, // Default OG description
    ogImage: ogImage,
    twitterCard: config.twitterCard || "summary_large_image",
    twitterUrl: canonicalUrl,
    twitterTitle: config.twitterTitle || config.pageTitle, // Default Twitter title
    twitterDescription: config.twitterDescription || config.metaDescription, // Default Twitter description
    twitterImage: ogImage, // Use the same image for Twitter
    metaKeywords: config.metaKeywords ? config.metaKeywords.join(', ') : '',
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
 * @param {string} [details.price] - Price indication (e.g., "Op aanvraag"). Defaults to "Op aanvraag".
 * @returns {object} Service schema object.
 */
function generateServiceSchema(details) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: details.serviceType,
    provider: {
      "@type": "HomeAndConstructionBusiness",
      name: DEFAULT_BUSINESS_NAME,
      url: BASE_URL + "/",
    },
    areaServed: {
      "@type": "Place",
      name: DEFAULT_AREA_SERVED_NAME,
    },
    description: details.description,
    offers: {
      "@type": "Offer",
      priceSpecification: {
        "@type": "PriceSpecification",
        price: details.price || "Op aanvraag",
        priceCurrency: "EUR",
      },
    },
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
 * @returns {object} HomeAndConstructionBusiness schema object.
 */
function generateBusinessSchema() {
    return {
        "@type": "HomeAndConstructionBusiness",
        name: DEFAULT_BUSINESS_NAME,
        url: BASE_URL + "/",
        logo: DEFAULT_LOGO,
        description: `${DEFAULT_BUSINESS_NAME} biedt professionele diensten voor al uw renovatie-, onderhouds- en timmerwerk in ${DEFAULT_AREA_SERVED_NAME}. Vraag vandaag nog een offerte aan!`,
        address: DEFAULT_ADDRESS,
        telephone: DEFAULT_TELEPHONE,
        areaServed: {
          "@type": "Place",
          name: DEFAULT_AREA_SERVED_NAME,
        },
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          opens: "08:00",
          closes: "19:00",
        },
      };
}

/**
 * Generates Organization schema (simplified version for pages like About Us).
 * @param {string} description - Page-specific description for the organization schema.
 * @returns {object} Organization schema object.
 */
function generateOrganizationSchema(description) {
    return {
        "@type": "HomeAndConstructionBusiness", // Or Organization/LocalBusiness
        name: DEFAULT_BUSINESS_NAME,
        url: BASE_URL,
        logo: DEFAULT_LOGO,
        description: description,
        address: DEFAULT_ADDRESS,
        telephone: DEFAULT_TELEPHONE,
        areaServed: {
          "@type": "Place",
          name: DEFAULT_AREA_SERVED_NAME,
        },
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

module.exports = {
  generateBaseSeoData,
  generateBreadcrumbSchema,
  generateServiceSchema,
  generateFaqSchema,
  generateBusinessSchema,
  generateOrganizationSchema,
  generateJsonLdScript,
  BASE_URL, // Export BASE_URL if needed elsewhere
};