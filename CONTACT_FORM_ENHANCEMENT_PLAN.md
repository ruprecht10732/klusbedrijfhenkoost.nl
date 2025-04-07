# Contact Form Enhancement Plan

## Goal

Add client-side validation and success/error status messages to the contact form in `views/partials/index/contact-faq.handlebars` to improve user experience.

## Implementation Steps

1.  **Modify HTML (`views/partials/index/contact-faq.handlebars`):**
    *   Add `id="contact-form"` to the `<form>` element.
    *   Add `<div id="form-status-alert" class="mb-4"></div>` above the `<form>` tag as a placeholder for status messages.
    *   For each required field (`name`, `email`, `message`), add a corresponding error placeholder div below the input/textarea: `<div id="[field]-error" class="text-error text-xs mt-1 h-4"></div>`.

2.  **Create JavaScript File (`src/js/contact-form.js` - *New File*):**
    *   **Status Message Handling (On Load):**
        *   Add `DOMContentLoaded` event listener.
        *   Parse URL query parameters for `?message=success` or `?message=error`.
        *   Select `#form-status-alert`.
        *   Inject appropriate **DaisyUI `alert alert-success` or `alert alert-error`** components (with icons) based on the message parameter.
    *   **Client-Side Validation (On Form Submit):**
        *   Get references to the form (`#contact-form`), input fields (`#name`, `#email`, `#message`), and error divs (`#name-error`, etc.).
        *   Add a `submit` event listener to the form.
        *   Inside the listener:
            *   Call `event.preventDefault()`.
            *   Clear previous errors/success states (remove DaisyUI `input-error`/`textarea-error` AND `input-success`/`textarea-success` classes, clear error div text).
            *   Initialize `isValid = true`.
            *   **Validate Name:** If empty, set `isValid = false`, add `input-error` class, set `#name-error` text. If valid, add `input-success` class.
            *   **Validate Email:** If empty or invalid format (using regex like `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`), set `isValid = false`, add `input-error` class, set `#email-error` text. If valid, add `input-success` class.
            *   **Validate Message:** If empty, set `isValid = false`, add `textarea-error` class, set `#message-error` text. If valid, add `textarea-success` class.
            *   **Submit if Valid:** If `isValid` is still `true`, call `form.submit()`.

3.  **Integrate JavaScript with Build Process:**
    *   Add `src/js/contact-form.js` as a new entry point or import it into the main entry file within the Webpack configuration (`webpack.config.js`).
    *   Ensure the bundled JavaScript output is included via a `<script>` tag in the main layout (`views/layouts/main.handlebars`).

## Flow Diagram

```mermaid
graph TD
    subgraph Page Load
        A[Load Page] --> B{URL has ?message=...};
        B -- success --> C[Inject Success Alert into #form-status-alert];
        B -- error --> D[Inject Error Alert into #form-status-alert];
        B -- none --> E[Wait for Form Interaction];
    end

    subgraph Form Interaction
        F[User fills form] --> G[User clicks Submit];
        G --> H[JS: event.preventDefault()];
        H --> I[JS: Clear Previous Errors & Success Styles];
        I --> J[JS: Validate Name];
        J -- Invalid --> K[JS: Show Name Error & Style];
        J -- Valid --> J_OK[JS: Add Name Success Style];
        K --> L[JS: Validate Email];
        J_OK --> L;
        L -- Invalid --> M[JS: Show Email Error & Style];
        L -- Valid --> L_OK[JS: Add Email Success Style];
        M --> N[JS: Validate Message];
        L_OK --> N;
        N -- Invalid --> O[JS: Show Message Error & Style];
        N -- Valid --> N_OK[JS: Add Message Success Style];
        O --> P{JS: All Valid?};
        N_OK --> P;
        P -- No --> Q[Stop];
        P -- Yes --> R[JS: form.submit()];
    end

    R --> S[Browser Submits to POST /contact];

    style C fill:#dcfce7,stroke:#16a34a
    style D fill:#fee2e2,stroke:#dc2626
    style K fill:#fee2e2,stroke:#dc2626
    style M fill:#fee2e2,stroke:#dc2626
    style O fill:#fee2e2,stroke:#dc2626
    style J_OK fill:#dcfce7,stroke:#16a34a
    style L_OK fill:#dcfce7,stroke:#16a34a
    style N_OK fill:#dcfce7,stroke:#16a34a