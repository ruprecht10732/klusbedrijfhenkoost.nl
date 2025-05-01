# Server.js Review and Improvement Plan

This document outlines the plan for reviewing and improving the `server.js` file based on the initial analysis.

## Analysis Summary

The `server.js` file sets up an Express application with Handlebars templating, Helmet security, Winston logging, and extensive routing for serving pages with SEO metadata and JSON-LD schemas. It also handles a contact form submission via email.

## Identified Areas for Improvement

1.  **Code Duplication:**
    *   Duplicate `asset` Handlebars helper.
    *   Repetitive SEO/Schema generation logic in route handlers.
2.  **Maintainability:**
    *   Large amounts of hardcoded data (SEO, FAQs, Schema) within route handlers make the file long and hard to update.
3.  **Security (CSP):**
    *   Use of `'unsafe-inline'` and `'unsafe-eval'` in Content Security Policy.
4.  **Input Handling:**
    *   Lack of explicit input sanitization in the contact form handler.
5.  **Static File Logic:**
    *   Potentially complex conditional logic for serving static files.
6.  **Error Handling (Contact Form):**
    *   Redirects with query parameters for errors are not ideal for user experience.
7.  **Redirects:**
    *   Use of 302 instead of 301 for an old route redirect.
    *   Placeholder redirect for the `/projecten` route.
8.  **Performance:**
    *   Synchronous reading of email template file within the POST handler.

## Proposed Plan

1.  **Code Cleanup:**
    *   Remove the duplicate `asset` helper.
    *   Refactor repetitive SEO/Schema generation logic into reusable functions or middleware.
    *   Move hardcoded page data (SEO, FAQs, Schema details) into separate configuration files (e.g., JSON or JS modules).
2.  **Security Enhancement:**
    *   Analyze if `'unsafe-inline'` can be removed from CSP by refactoring inline JavaScript and CSS.
    *   Add input sanitization (e.g., using a library like `express-validator` or `DOMPurify` if rendering user input) to the contact form handler.
3.  **Refinement:**
    *   Simplify static file serving logic if possible.
    *   Improve contact form error feedback for non-AJAX submissions (e.g., re-render form with errors).
    *   Change the `/diensten/houten-kozijnen` redirect to use status code 301.
    *   Decide on the `/projecten` route (implement the page or confirm the redirect is intentional).
    *   Load email templates at server startup instead of within the request handler.

## Implementation Workflow

```mermaid
graph TD
    A[Start Review server.js] --> B{Read File Content};
    B --> C{Analyze Functionality};
    C --> D{Identify Potential Issues};
    D --> E[Group Issues];
    E --> F[Propose Solutions];
    F --> G[Present Plan to User];
    G --> H{User Feedback};
    H -- Approve --> I[Offer Plan File];
    I -- Yes --> J[Write Plan to MD];
    J --> K[Suggest Mode Switch];
    H -- Changes --> G;
    I -- No --> K;