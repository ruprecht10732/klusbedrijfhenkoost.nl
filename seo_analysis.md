# SEO Analysis Report - klusbedrijfhenkoost.nl Views

This report tracks the SEO analysis for the Handlebars view templates.

**Note:** The main layout (`views/layouts/main.handlebars`) uses dynamic variables (`{{pageTitle}}`, `{{metaDescription}}`, etc.) for critical SEO tags like `<title>` and `<meta name="description">`. The actual values are likely set in the backend route controllers and need separate verification. This analysis focuses on the structural SEO elements within each template.

## General Findings (from `views/layouts/main.handlebars`)

- **Title Tag:** Dynamically set via `{{ pageTitle }}`. (Verified in `server.js`)
- **Meta Description:** Dynamically set via `{{ metaDescription }}`. (Verified in `server.js`)
- **Canonical URL:** Dynamically set via `{{ canonicalUrl }}`. (Likely set via `createSeoData` in `server.js`)
- **Meta Keywords:** Hardcoded as "klusbedrijf, renovatie, onderhoud, Henk Oost, betrouwbaar". Consider if dynamic keywords per page are needed.
- **Open Graph Tags:** Present and dynamically set (`og:url`, `og:title`, `og:description`, `og:image`). (Likely set via `createSeoData` in `server.js`)
- **Twitter Card Tags:** Present and dynamically set (`twitter:card`, `twitter:url`, `twitter:title`, `twitter:description`, `twitter:image`). (Likely set via `createSeoData` in `server.js`)
- **JSON-LD Schema:** Placeholder `{{{ jsonLdSchema }}}` exists. (Likely set via `createSeoData` in `server.js`)
- **CSS/JS:** Bundled CSS (`main.css`), Font Awesome, `validator.js`, `contact-forms.js`. Looks reasonable.

## Page-Specific Analysis

### `views/index.handlebars`

- **Structure:** Composed entirely of partial includes.
- **Findings:** No direct `<h1>` in this file. The `<h1>` ("Uw Partner voor Vakkundige Renovatie en Onderhoud") is located in `views/partials/index/hero.handlebars`.
- **Backend Data:** `pageTitle` and `metaDescription` are set via `createSeoData` in `server.js`.

### `views/contact.handlebars`

- **Structure:** Uses `<section>` tags. Includes `contact/form` partial. Uses `aria-label` for breadcrumbs.
- **Findings:** Contains `<h1>Contact</h1>`. Has a secondary `<h2>` for a CTA.
- **Backend Data:** `pageTitle` ("Contact - Klusbedrijf Henk Oost") and `metaDescription` ("Neem contact op...") are set directly in `server.js`.

### `views/offerte-aanvragen.handlebars`

- **Structure:** Uses `<section>`, `<h2>`, `<h3>`, `<ul>`, `<ol>`. Uses `aria-label` for breadcrumbs.
- **Findings:** Contains `<h1>Offerte Aanvragen</h1>`. Good heading hierarchy. Notes that the form itself is pending.
- **Backend Data:** `pageTitle` ("Offerte Aanvragen - Klusbedrijf Henk Oost") and `metaDescription` ("Vraag eenvoudig...") are set directly in `server.js`.

### `views/thank-you.handlebars`

- **Structure:** Uses `<section>`, `<h1>`, `<p>`, `<a>`. Uses SVG icons.
- **Findings:** Contains a single `<h1>Bedankt voor uw bericht!</h1>`. Simple, semantic structure. No `<img>` tags.
- **Backend Data:** `pageTitle` ("Bericht Ontvangen - Klusbedrijf Henk Oost") and `metaDescription` ("Bedankt voor uw bericht...") are set directly in `server.js`. `metaKeywords` added.

### `views/diensten.handlebars`

- _Analysis Pending_

### `views/over-ons.handlebars`

- _Analysis Pending_

### `views/diensten/interieur-montage.handlebars`

- _Analysis Pending_

### `views/diensten/tuin-buiten-houtwerk.handlebars`

- _Analysis Pending_

### `views/diensten/houtconstructies-uitbouw.handlebars`

- _Analysis Pending_

### `views/diensten/kozijnen-ramen-deuren.handlebars`

- _Analysis Pending_

### `views/diensten/onderhoud-reparatie.handlebars`

- _Analysis Pending_

### `views/diensten/maatwerk-timmerwerk.handlebars`

- _Analysis Pending_

### `views/diensten/deuren-puien.handlebars`

- _Analysis Pending_

### `views/diensten/houten-kozijnen.handlebars`

- _Analysis Pending_

## Recommendations / Next Steps

1.  **Verify Backend Data (Complete for analyzed pages):** Route handlers in `server.js` set `pageTitle` and `metaDescription`. Further details for other dynamic data (canonical, OG, Twitter, Schema) likely reside within the `createSeoData` function, which should be reviewed if deeper analysis is needed.
2.  **Analyze Template Structure & Partials (Ongoing):** Continue reading remaining page templates and relevant included partials to check for:
    - Presence of a single, relevant `<h1>` tag.
    - Appropriate use of `<h2>`, `<h3>`, etc., for content hierarchy.
    - Use of semantic HTML tags (`<article>`, `<section>`, `<aside>`, `<nav>`, etc.).
    - Presence and content of `alt` attributes for any `<img>` tags within the templates.
3.  **Keyword Strategy (Assessment):** The current approach uses static keywords ("klusbedrijf, renovatie, onderhoud, Henk Oost, betrouwbaar") in `main.handlebars`. Given that `pageTitle` and `metaDescription` are dynamically set per page, **consider also setting `metaKeywords` dynamically** based on the specific page content (e.g., adding "contact", "telefoonnummer" for the contact page, or "offerte", "prijsopgave" for the quote page). While less critical for modern search engines than title/description, relevant keywords can still provide minor benefits and context.
4.  **Analyze Partials (Complete for Index):** The `<h1>` for the index page was found in `views/partials/index/hero.handlebars`.
5.  **Content Quality (Manual Review Needed):** Assess the actual text content within each template for relevance, clarity, and keyword usage. Ensure the text naturally incorporates terms users might search for related to each page's topic.
