# Product Requirements Document: Header Contact Form

**Version:** 1.0

**Date:** 2025-06-26

**Author:** Roo, Product Strategy Advisor

## 1. Overview

This document outlines the requirements for a new "typeform-style" contact form accessible from the header of every page on the Klusbedrijf Henk Oost website. The goal is to provide a user-friendly, conversational way for potential customers to request a quote, thereby increasing lead generation.

## 2. Goals

*   Increase the number of qualified leads generated through the website.
*   Improve the user experience of submitting a contact request.
*   Provide clear, actionable information to the business owner for each new lead.

## 3. User Personas

*   **Primary Persona:** Homeowners in the Den Helder region looking for a reliable contractor for home improvement projects. They are moderately tech-savvy and value a quick and straightforward way to get in touch and receive a quote.

## 4. Functional Requirements

### 4.1. Access Point

*   A floating "Get a Quote" button shall be persistently visible at the bottom-right corner of the screen on all pages of the website.
*   Clicking this button will open the contact form in a modal window that overlays the current page.

### 4.2. Form Style & Interaction

*   The form will adopt a conversational, "typeform-style" user interface.
*   Questions will be presented one at a time to the user.
*   The form will primarily use tappable/clickable buttons for predefined answers to minimize typing.
*   A progress indicator will be displayed to show the user how far they are in the process.

### 4.3. Form Steps & Fields

The form will consist of the following steps:

1.  **Step 1: Service of Interest**
    *   **Question:** "Waar kunnen we u mee helpen?" (What can we help you with?)
    *   **Field Type:** Tappable Buttons
    *   **Options:**
        *   Kozijnen, Ramen & Deuren
        *   Timmerwerk
        *   Montage & Afwerking
        *   Onderhoud & Reparatie
        *   Woningaanpassingen
        *   Anders

2.  **Step 2: Timeframe**
    *   **Question:** "Wanneer zou u het werk willen laten uitvoeren?" (When would you like the work to be done?)
    *   **Field Type:** Tappable Buttons
    *   **Options:**
        *   Urgent
        *   This Quarter
        *   Flexible

3.  **Step 3: Budget**
    *   **Question:** "Wat is uw geschatte budget?" (What is your estimated budget?)
    *   **Field Type:** Tappable Buttons
    *   **Options:**
        *   Small Job (€0 - €500)
        *   Medium Project (€500 - €2500)
        *   Large Project (€2500+)

4.  **Step 4: Contact Information**
    *   **Question:** "Hoe kunnen we u bereiken?" (How can we reach you?)
    *   **Fields:**
        *   **Name:** Text Input (Required)
        *   **Email:** Email Input (Required, must be a valid email format)
        *   **Phone:** Phone Input (Required)

5.  **Step 5: Confirmation**
    *   A summary of all the user's selections will be displayed for review.
    *   A "Submit" button will be present.

### 4.4. Direct Contact Buttons

*   Within the form modal, two prominent buttons will be always visible:
    *   **"Bel direct" (Call Now):** This button will trigger a call to `tel:+31687654321`.
    *   **"WhatsApp ons" (WhatsApp Us):** This button will open a new chat with `https://wa.me/31687654321`.

### 4.5. Submission Flow

*   Upon clicking the "Submit" button on the confirmation step:
    1.  The form data will be validated.
    2.  An email notification containing all the submitted data will be sent to `henk@klusbedrijfhenkoost.nl`.
    3.  The user will be redirected to a new "Thank You" page located at `/thank-you`.

## 5. Non-Functional Requirements

*   **Performance:** The form should load quickly and not impact the overall site performance.
*   **Responsiveness:** The form must be fully responsive and easy to use on all devices (desktop, tablet, and mobile).
*   **Security:** All data transmission will be secure. Standard form security practices (e.g., sanitization of inputs) will be implemented to prevent vulnerabilities.

## 6. Out of Scope

*   Saving form progress for users who leave and come back.
*   Integration with a CRM system (v1).
*   File uploads (e.g., for users to share photos of the job).