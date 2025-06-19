# Descriptive Mockup: Service Page v2

**Author:** Roo, UI/UX Engineer
**Date:** 2025-06-19
**Source PRD:** [Service Page Enhancements](prd/service-page-enhancements.md)
**Base Template:** [service-page.handlebars](views/klus/service-page.handlebars)

---

## 1. Page Structure & Placement

This mockup details the new sections to be added to the service page. The recommended order for these new sections is designed to build trust and provide value early in the user's journey.

**Proposed Page Flow:**

1.  **Hero Section** (Existing)
2.  **"Hoe werkt het?" Section** (Existing)
3.  **Portfolio/Gallery Section ("Ons Recente Werk")** (New)
4.  **Client Testimonials Section ("Wat Klanten Zeggen")** (New)
5.  **Guarantee/Warranty Section ("Onze Garantie")** (New)
6.  **Details Section** (Existing - with modifications)
7.  **"Waarom Henk Oost?" Section** (Existing)
8.  **FAQ Section** (Existing)
9.  **Extra Info / Related Services** (Existing)

---

## 2. Mockup of New & Modified Sections

### 2.1. Modification: Service Overzicht Sidebar

**Location:** Inside the existing "Details Section" (`#details`), within the sidebar.
**File:** `views/klus/service-page.handlebars` (around line 424)

**Description:** A new line item will be added to the summary box to manage user expectations about the service timeline.

**Visual Mockup:**

```
+--------------------------------------+
| Service Overzicht                    |
|--------------------------------------|
| Prijs vanaf:      €{{pageData.price}}|
|--------------------------------------|
| Inclusief BTW:           [x] Ja      |
|--------------------------------------|
| Garantie:                [x] Inbegrepen|
|--------------------------------------|
| Geschatte Doorlooptijd:  1-2 werkdagen|  <-- NEW
|--------------------------------------|
| Werkgebied:         [loc] Den Helder |
+--------------------------------------+
|             [ Boek Nu ]              |
+--------------------------------------+
```

**Styling Notes:**
*   Follow the existing `flex justify-between items-center py-3 border-b border-gray-100` structure for the new row.
*   **Label:** `Geschatte Doorlooptijd:` (uses `text-gray-600`)
*   **Value:** `{{pageData.estimatedDuration}}` (e.g., "1-2 werkdagen", uses `font-semibold` and a neutral color like `text-gray-800` or `text-blue-700`).

---

### 2.2. New Section: Portfolio/Gallery ("Ons Recente Werk")

**Location:** Insert directly after the "Hoe werkt het?" section.

**Description:** A clean, spacious, and visually engaging gallery section. It uses the established page background and heading styles.

**Visual Mockup (ASCII Art):**

```
================================================================================
|                                                                              |
|                       <sub-heading>Bekijk ons Vakmanschap</sub-heading>         |
|                      <h2-heading>Ons Recente Werk</h2>                        |
|   <p-text>Hier ziet u een selectie van [Service Name] projecten die we met    |
|                     trots hebben afgerond in de regio.</p>                     |
|                                                                              |
|   +----------------------+  +----------------------+  +----------------------+   |
|   |                      |  |                      |  |                      |   |
|   | [ Image 1: After ]   |  | [ Image 2: After ]   |  | [ Image 3: After ]   |   |
|   |                      |  |                      |  |                      |   |
|   |                      |  |                      |  |                      |   |
|   +----------------------+  +----------------------+  +----------------------+   |
|   | Project: Badkamer    |  | Project: Keuken      |  | Project: Dakkapel    |   |
|   | Locatie: Julianadorp |  | Locatie: Den Helder  |  | Locatie: Schagen     |   |
|   +----------------------+  +----------------------+  +----------------------+   |
|                                                                              |
|           (Optional: "Before & After" Toggle/Slider on hover)                |
|                                                                              |
================================================================================
```

**Component Breakdown:**

*   **Wrapper:** A `<section>` with a light background (`bg-white` or `bg-gray-50`) and standard vertical padding (`py-20 md:py-32`).
*   **Header:** Centered text, consistent with other section headers.
    *   **Sub-heading:** `text-orange-600 font-semibold tracking-wide uppercase` (e.g., "Bekijk ons Vakmanschap").
    *   **Main Heading:** `text-4xl md:text-5xl font-black text-gray-900` (e.g., "Ons Recente Werk").
    *   **Description:** `text-xl text-gray-600 max-w-3xl mx-auto`.
*   **Gallery Grid:** A `grid` with `md:grid-cols-2 lg:grid-cols-3` and `gap-8`.
*   **Image Card:**
    *   A container with `rounded-2xl shadow-lg overflow-hidden group`.
    *   **Image:** `<img>` tag within a container that has a `aspect-ratio-4/3`. The image should have a subtle zoom effect on hover (`group-hover:scale-105 transition-transform duration-300`).
    *   **Caption:** A `div` below the image with padding (`p-6`).
        *   **Project Title:** `font-bold text-lg text-gray-900`.
        *   **Location:** `text-sm text-gray-600`.
*   **"Before/After" (Bonus):**
    *   If implemented, a small badge could appear on hover, e.g., "Show Before". Clicking it could transition the image to the "before" state. A slider is more complex but would be ideal. For V1, a simple image gallery is sufficient.

---

### 2.3. New Section: Client Testimonials ("Wat Klanten Zeggen")

**Location:** Insert directly after the new Portfolio/Gallery section.

**Description:** This section builds trust using authentic-looking testimonial cards. The design is clean and focuses on the client's words. It will be visually distinct with a slightly different background color.

**Visual Mockup (ASCII Art):**

```
================================================================================
|                                                                              |
|                       <sub-heading>Betrouwbaar & Vakkundig</sub-heading>        |
|                     <h2-heading>Wat Onze Klanten Zeggen</h2>                   |
|                                                                              |
|   +----------------------------------+   +----------------------------------+  |
|   |  "                               |   |  "                               |  |
|   |    De klus is perfect uitgevoerd.|   |    Henk werkt netjes en is een   |  |
|   |    Precies zoals afgesproken en   |   |    echte vakman. Zeer tevreden   |  |
|   |    binnen de tijd. Een aanrader! |   |    met mijn nieuwe kozijnen.     |  |
|   |                                " |   |                                " |  |
|   |                                  |   |                                  |  |
|   |    - Anna B., Julianadorp        |   |    - Peter V., Den Helder        |  |
|   +----------------------------------+   +----------------------------------+  |
|                                                                              |
================================================================================
```

**Component Breakdown:**

*   **Wrapper:** A `<section>` with a contrasting background (e.g., `bg-orange-50/50` or `bg-gray-100`) and standard padding.
*   **Header:** Centered text, similar style to other sections.
*   **Testimonial Grid:** A `grid` with `md:grid-cols-2` and `gap-8 lg:gap-12`, with `max-w-5xl mx-auto`.
*   **Testimonial Card:**
    *   Container: `div` with `bg-white p-8 rounded-2xl shadow-xl`. A subtle border could be added (`border border-gray-100`).
    *   **Quotation Mark Icon:** An `svg` of a large, decorative quotation mark at the top-left, styled with `text-orange-200/50` to be subtle.
    *   **Testimonial Text:** `p` tag with `text-lg text-gray-700 italic mb-6`.
    *   **Client Info:** `p` tag with `font-bold text-gray-900`. The city should be a lighter weight, e.g., `<span class="font-medium text-gray-600">, Julianadorp</span>`.

---

### 2.4. New Section: Guarantee/Warranty ("Onze Garantie")

**Location:** Insert directly after the Testimonials section, just before the main Details section.

**Description:** A compact, high-impact section designed as a callout. It's not a full-width section but a focused box that draws attention to the guarantee, reinforcing trust.

**Visual Mockup (ASCII Art):**

```
================================================================================
|                                                                              |
|       +----------------------------------------------------------------+       |
|       |                                                                |       |
|       |  [Shield Icon]   <h3-heading>Onze Kwaliteitsgarantie</h3>       |       |
|       |                                                                |       |
|       |  <p-text>Wij staan 100% achter ons werk. Daarom ontvangt u      |       |
|       |  standaard [X] jaar garantie op al het door ons uitgevoerde    |       |
|       |  werk. Kwaliteit en uw tevredenheid staan voorop.</p>           |       |
|       |                                                                |       |
|       +----------------------------------------------------------------+       |
|                                                                              |
================================================================================
```

**Component Breakdown:**

*   **Wrapper:** A `<section>` with standard vertical padding.
*   **Callout Box:**
    *   A `div` with `max-w-4xl mx-auto`.
    *   Styled with `bg-gradient-to-br from-gray-800 to-gray-900`, `text-white`, `rounded-3xl`, `p-10 md:p-12`, and a subtle glow (`shadow-2xl shadow-orange-500/10`).
    *   Uses `flex` or `grid` to align the icon and text.
*   **Icon:** A large `svg` shield icon (`w-16 h-16`), styled with `text-orange-500`.
*   **Content:**
    *   **Heading:** `h3` with `text-3xl font-bold`.
    *   **Text:** `p` with `text-lg text-white/80 mt-4`. The specific guarantee duration (`[X] jaar`) should be highlighted with `font-bold text-orange-400`.