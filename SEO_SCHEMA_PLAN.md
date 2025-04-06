# JSON-LD Schema Implementation Plan for Klusbedrijf Henk Oost

**Goal:** Embed JSON-LD structured data using the `HomeAndConstructionBusiness` schema from Schema.org on the homepage to enhance local SEO.

## 1. Schema Data Definition

The following data will be used to construct the JSON-LD object:

*   **`@context`**: `https://schema.org`
*   **`@type`**: `HomeAndConstructionBusiness`
*   **`name`**: Klusbedrijf Henk Oost
*   **`url`**: Value from `BASE_URL` environment variable (e.g., `http://localhost:3000` or production domain)
*   **`logo`**: `[BASE_URL]/images/logo.png` (Ensure `logo.png` exists and `BASE_URL` is set)
*   **`description`**: "Klusbedrijf Henk Oost biedt professionele diensten voor al uw renovatie-, onderhouds- en timmerwerk in kop van noord-holland. Vraag vandaag nog een offerte aan!" (Should match meta description)
*   **`address`**:
    *   `@type`: `PostalAddress`
    *   `streetAddress`: Soembastraat 46
    *   `addressLocality`: Den Helder
    *   `postalCode`: 1782 SP
    *   `addressRegion`: Noord-Holland
    *   `addressCountry`: NL
*   **`telephone`**: `+31629397687` (Formatted to E.164 standard)
*   **`areaServed`**:
    *   `@type`: `Place`
    *   `name`: kop van noord-holland
*   **`openingHoursSpecification`**:
    *   `@type`: `OpeningHoursSpecification`
    *   `dayOfWeek`: `["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]`
    *   `opens`: `08:00`
    *   `closes`: `19:00`

## 2. Implementation Steps

```mermaid
graph TD
    A[User Request: Add JSON-LD/Schema] --> B{Plan Steps};
    B --> C[1. Define Schema Data (Done)];
    B --> D[2. Update main.handlebars (Add placeholder)];
    B --> E[3. Update server.js (Build & Pass JSON)];
    B --> F[4. Validation (Test)];
    C --> E;
    D --> E;
    E --> F;
    F --> G[Implementation Complete];
```

### Step 2.1: Update Layout (`views/layouts/main.handlebars`)

Add a placeholder within the `<head>` section to inject the JSON-LD script. Use triple braces `{{{ }}}` to prevent HTML escaping.

```html
<head>
    ... [existing meta tags] ...

    <!-- JSON-LD Schema Markup -->
    {{{ jsonLdSchema }}}
</head>
```

### Step 2.2: Update Server Route (`server.js` - Homepage `/`)

In the existing homepage route handler (`app.get('/', ...)`):
1.  Construct a JavaScript object representing the `HomeAndConstructionBusiness` schema using the data defined in Section 1.
2.  Use `JSON.stringify()` to convert this object into a JSON string.
3.  Add this JSON string (wrapped in a script tag) to the `seoData` object passed to `res.render()`, using the key `jsonLdSchema`.

Example Snippet (within `app.get('/')`):

```javascript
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

    res.render('index', seoData);
```

### Step 2.3: Validation

After implementation:
1.  Load the homepage in a browser.
2.  View the page source and verify the `<script type="application/ld+json">...</script>` tag exists in the `<head>` and contains the correct JSON structure.
3.  Test the URL using Google's [Rich Results Test](https://search.google.com/test/rich-results) or the [Schema Markup Validator](https://validator.schema.org/).

## 3. Next Steps

Switch to Code mode to implement the changes in `views/layouts/main.handlebars` and `server.js`.