# Product Requirements Document: Hyper-Local Content Expansion (Phase 3)

**Author:** Roo, Product Strategy Advisor
**Date:** 2025-06-23
**Version:** 1.0

---

## 1. Introduction & Problem Statement

Following a successful pilot program, this project aims to scale our hyper-local content strategy. The objective is to systematically create unique, high-quality, location-specific content for all primary services across all defined service areas.

The core problem is the lack of targeted, local content, which limits our organic search visibility. By creating dedicated content for each service in each specific town or region, we aim to capture high-intent local search traffic (e.g., "timmerman in Den Helder"), thereby increasing qualified leads and establishing the business as the go-to expert in the region.

## 2. Goals & Objectives

*   **Primary Goal:** Significantly boost the company's local SEO footprint by achieving higher rankings for service- and location-specific keywords.
*   **Secondary Goal:** Increase the number of qualified quote requests originating from the new hyper-local landing pages.
*   **Project Completion Goal:** Have a unique, quality-checked content file for every defined service-location combination.

## 3. Scope

### 3.1. Locations

The project covers all service areas and their respective localities as defined below.

*   **Kop van Noord-Holland:** Den Helder, Julianadorp, Huisduinen, Breezand, Van Ewijcksluis, 't Zand.
*   **Texel:** Den Burg, De Koog, De Cocksdorp, Oosterend, Den Hoorn, Oudeschild, 't Horntje, De Waal.
*   **Anna Paulowna e.o.:** Anna Paulowna, Wieringerwaard, 't Veld, Oudesluis, Waardland.
*   **Kustgebied:** Callantsoog, Petten, Bergen aan Zee, Egmond aan Zee, Groote Keeten.
*   **Schagen e.o.:** Schagen, Schagerbrug, Sint Maarten, Warmenhuizen, Kolhorn.
*   **Wieringermeer:** Middenmeer, Wieringerwerf, Slootdorp, Den Oever, Hippolytushoef, Westerland.
*   **Heerhugowaard e.o.:** Heerhugowaard, Broek op Langedijk, Oudkarspel, Winkel, Alkmaar.
*   **Bergen e.o.:** Bergen, Schoorl, Heiloo.
*   **Opmeer e.o.:** Opmeer, Hoogwoud, Hensbroek, Obdam.
*   **Overige plaatsen:** Oterleek, Stompetoren.

### 3.2. Services

The project must cover all primary services as defined in [`config/page-data/services.js`](config/page-data/services.js:0). The key services for this project are:

*   `houtenKozijnenPlaatsenRenoveren`
*   `tuinHoutwerkOpMaat`
*   `interieurMontageEnAfwerking`
*   `deurenEnPuienOpMaat`
*   `maatwerkTimmerwerkDenHelder`
*   `onderhoudEnReparatieHoutwerk`
*   `kunststofKozijnenDenHelder`
*   `woningaanpassingenDenHelder`

## 4. Requirements & Acceptance Criteria

### 4.1. Content Creation

*   A unique `.js` file must be created for each service-location pair.
*   Files will be located in the [`config/page-data/klus-content/`](config/page-data/klus-content/) directory.
*   The file-naming convention, though not explicitly defined in the prompt, should be logical and consistent (e.g., `houtenKozijnenPlaatsenRenoveren-den-helder.js`).

### 4.2. Content Quality Standard

*   **Uniqueness:** Each `mainContent` field must be 100% unique. No duplicate content between any two files.
*   **Length:** The total text for each `mainContent` entry must have a minimum length of **300 characters**.
*   **Local Flavor:** Content must be tailored to the specific location. Where possible, it should reference local landmarks, common housing styles, neighborhood names, or local terminology to create a genuine connection.
*   **Structure:** Content must adhere to the specified JSON structure:
    ```json
    [
      { "type": "h2", "text": "Your location-specific headline..." },
      { "type": "p", "text": "Your unique, location-specific paragraph of at least 300 characters..." }
    ]
    ```

### 4.3. Technical Implementation

*   The existing technical architecture for rendering these pages is fixed and **must not be altered**.
*   The task is purely content creation within the established system.

## 5. User Personas

*   **Primary Persona (Local Homeowner):**
    *   **Description:** Homeowners aged 30-65 living in the defined service areas. They are typically searching online for a reliable, local carpenter for specific jobs like replacing windows, building a deck, or custom interior work.
    *   **Goal:** To find a trustworthy, skilled, and local professional ("timmerman in [plaats]") who can deliver high-quality work. They value clear communication and local expertise.

*   **Secondary Persona (Local Business Owner):**
    *   **Description:** Owners of small to medium-sized businesses (e.g., shops, offices) in the service areas.
    *   **Goal:** To find a dependable contractor for commercial carpentry needs, such as shop fittings, repairs, or custom installations. They prioritize reliability, efficiency, and minimal disruption to their business operations.

## 6. Success Metrics

*   **Primary Metric:** A measurable increase in organic search traffic to the hyper-local landing pages (URLs following the `/klus/:service/:location` pattern). This will be tracked via web analytics.
*   **Secondary Metric:** An increase in the number of quote requests that are directly attributed to the new local landing pages.
*   **Completion Metric:** 100% coverage. A unique content file has been created, reviewed, and deployed for every service-location combination defined in the scope.