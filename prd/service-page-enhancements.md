# Product Requirements Document: Service Page Enhancements

**Document Status:** Final  
**Author:** Roo, Product Strategy Advisor  
**Date:** 2025-06-19

---

## 1. Introduction & Problem Statement

The current service page template (`views/klus/service-page.handlebars`) provides a solid foundation of information for potential customers. However, it lacks critical elements of **social proof** and **visual evidence** of completed work. For a local, high-trust service business, seeing is believing. Potential customers need to feel confident in the quality and reliability of the service before committing to a booking. The absence of tangible proof points creates a barrier to conversion.

## 2. Goals & Objectives

The primary goal of this initiative is to **increase booking conversions** from the service pages.

This will be achieved by:
*   **Building Trust:** Instill confidence in potential customers by showcasing real-world results and positive feedback.
*   **Validating Quality:** Provide tangible, visual proof of the high-quality workmanship offered.
*   **Reducing Perceived Risk:** Address customer anxieties by offering clear guarantees and managing expectations.

## 3. Target Audience

The target user is a homeowner or property manager in the Den Helder region seeking reliable, professional trade services. They value quality, transparency, and trustworthiness.

## 4. Feature Requirements & Prioritization (MoSCoW Method)

### Must-Haves

These features are critical to achieving the project's goals and must be included in the initial release.

#### M-1: Portfolio/Gallery Section ("Ons Recente Werk")
*   **Description:** A dedicated, visually appealing section to display high-quality images of completed projects relevant to the specific service detailed on the page.
*   **User Story:** As a potential customer, I want to see photos of past work for this specific service, so I can visually assess the quality and feel confident in booking.
*   **Requirements:**
    *   Must display a gallery of images.
    *   Images must be filterable or specific to the service category of the page.
    *   Should include a clear, compelling headline (e.g., "Ons Recente Werk," "Bekijk Ons Vakmanschap").
    *   **Bonus (Could-Have for V1):** Implement a "Before and After" slider for maximum impact on renovation/repair services.

#### M-2: Client Testimonials Section ("Wat Klanten Zeggen")
*   **Description:** A section displaying 2-3 genuine, positive reviews from past clients.
*   **User Story:** As a potential customer, I want to read testimonials from real, local people, so I can trust that the business is reputable and delivers on its promises.
*   **Requirements:**
    *   Display 2-3 curated testimonials.
    *   Each testimonial must include the client's name and city/town (e.g., "Anna B., Julianadorp") to enhance authenticity.
    *   The testimonials should ideally be relevant to the service on the page.

### Should-Haves

These features are important and will significantly enhance the user experience and trust, but the page would still function without them.

#### S-1: Guarantee/Warranty Section ("Onze Garantie")
*   **Description:** A prominent callout box or small, dedicated section that clearly explains the service warranty.
*   **User Story:** As a customer, I want to understand the guarantee on the work, so I feel my investment is protected and the risk is low.
*   **Requirements:**
    *   Expand on the existing "Garantie: Inbegrepen" line.
    *   Clearly state what the guarantee covers and its duration.
    *   The language must be simple, confident, and easy to understand.

#### S-2: Estimated Duration in Service Details
*   **Description:** Add a field to the "Service Overzicht" sidebar or main details section for the estimated time to complete the service.
*   **User Story:** As a customer, I want to know the estimated duration of the service, so I can plan accordingly and manage my expectations.
*   **Requirements:**
    *   Add a line item labeled "Geschatte Doorlooptijd."
    *   Display a realistic time frame (e.g., "1-2 werkdagen," "Circa 4 uur").

### Could-Haves

These features are desirable "nice-to-haves" that would add value but are not essential for the initial release. They can be considered for future iterations.

#### C-1: Materials & Brands Section ("Materialen & Merken")
*   **Description:** A small, visually clean section displaying the logos of high-quality material suppliers or brands used in the service (e.g., Velux, Sigma Coatings).
*   **User Story:** As a quality-conscious customer, I want to see that the business uses reputable brands and materials, so I can be assured of a durable, high-value result.
*   **Requirements:**
    *   Display a row of 3-5 high-quality brand logos.
    *   Should only be displayed if applicable to the service.

### Won't-Haves (For This Iteration)

To maintain focus, the following will not be included in this scope of work:
*   A full, filterable portfolio page (the gallery will be a page-specific component for now).
*   A system for customers to submit reviews directly on the site.
*   Video testimonials.
*   Detailed case studies.