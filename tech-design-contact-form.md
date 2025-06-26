# Technical Design Document: Header Contact Form

**Version:** 1.0
**Date:** 2025-06-26
**Author:** Roo, Software Architect Pro

## 1. High-Level Architecture

The new contact form feature will be implemented using the existing technology stack (Node.js, Express, Handlebars, Vanilla JavaScript, Tailwind CSS). It will consist of a new set of frontend components that are globally available and a new backend API endpoint to handle form submissions.

```mermaid
graph TD
    subgraph Browser
        A[Floating "Get a Quote" Button] -->|Click| B{Modal Window};
        B --> C[Conversational Form (JS Component)];
        C -->|User Input| D[State Management (JS Object)];
        C -->|Submit| E{fetch API};
    end

    subgraph Server (Node.js/Express)
        E --> F[/api/contact-form];
        F --> G[ContactFormController];
        G -->|Validate Data| G;
        G -->|Use| H[EmailService];
        H -->|Send Email| I[Brevo API];
        G -->|Redirect| J[/thank-you page];
    end

    I --> K[Email to henk@klusbedrijfhenkoost.nl];

    style A fill:#f9f,stroke:#333,stroke-width:2px
    style B fill:#f9f,stroke:#333,stroke-width:2px
    style C fill:#f9f,stroke:#333,stroke-width:2px
    style D fill:#f9f,stroke:#333,stroke-width:2px
    style F fill:#bbf,stroke:#333,stroke-width:2px
    style G fill:#bbf,stroke:#333,stroke-width:2px
    style H fill:#bbf,stroke:#333,stroke-width:2px
    style J fill:#bbf,stroke:#333,stroke-width:2px
```

## 2. Frontend Design

The frontend will be responsible for rendering the floating button, the modal, and managing the multi-step conversational form.

### 2.1. New Files

*   **`public/js/conversational-form.js`**: This new file will contain all the JavaScript logic for the floating button, modal, and the form itself. It will be loaded globally.
*   **`public/css/conversational-form.css`**: A new CSS file for styles specific to the form that are not covered by Tailwind utility classes. This will primarily handle animations and the modal overlay.
*   **`views/partials/shared/conversational-form.handlebars`**: A new partial that will contain the HTML structure for the modal and form. This partial will be included in the main layout file.

### 2.2. Component Breakdown

1.  **Floating Action Button (FAB):**
    *   **HTML:** A simple `<button>` element with fixed positioning.
    *   **CSS:** Styled to be in the bottom-right corner, with appropriate `z-index`.
    *   **JS:** An event listener will be attached to toggle the visibility of the modal.

2.  **Modal Component:**
    *   **HTML:** A `<div>` that acts as an overlay and a container for the form.
    *   **CSS:** The overlay will cover the entire viewport. The modal itself will be centered. A class will be added to the `<body>` tag to prevent scrolling when the modal is open (`overflow: hidden`).
    *   **JS:** Logic to show/hide the modal, handle closing via an "X" button or by clicking the overlay.

3.  **Conversational Form Component:**
    *   **HTML:** A single form element containing different `div`s for each step. Only one step `div` will be visible at a time.
    *   **JS:** This will be the core of the frontend logic.
        *   It will manage the current step.
        *   It will handle the "next step" transition when a user makes a selection.
        *   It will display the correct question and options for the current step.
        *   It will manage the progress bar.
        *   It will handle the final summary and submission.

### 2.3. State Management

A single JavaScript object will be used to manage the form's state on the client side. This object will be updated at each step.

```javascript
// Example state object in conversational-form.js
const formState = {
  service: null,      // "Timmerwerk"
  timeframe: null,    // "This Quarter"
  budget: null,       // "Medium Project (€500 - €2500)"
  contact: {
    name: '',
    email: '',
    phone: ''
  },
  currentStep: 0
};
```

This object will be populated as the user progresses through the form. On the final step, this object will be sent to the backend.

## 3. Backend Design

The backend will expose a single new API endpoint to handle the form submission.

### 3.1. API Endpoint

*   **Route:** `POST /api/contact-form`
*   **File:** The new route will be added to [`routes/forms.js`](routes/forms.js:1).
*   **Request Payload Structure:** The server will expect a JSON object with the following structure, matching the frontend state object.

```json
{
  "service": "Timmerwerk",
  "timeframe": "This Quarter",
  "budget": "Medium Project (€500 - €2500)",
  "name": "Jan de Vries",
  "email": "jan.devries@example.com",
  "phone": "0612345678"
}
```

### 3.2. Controller Logic

*   **File:** A new controller function, `handleConversationalForm`, will be created in [`controllers/formController.js`](controllers/formController.js:1).
*   **Validation:**
    *   The controller will perform server-side validation to ensure all required fields (`service`, `timeframe`, `budget`, `name`, `email`, `phone`) are present and not empty.
    *   It will also validate that the email is in a valid format.
    *   If validation fails, it will return a `400 Bad Request` response with a JSON error message.
*   **Email Dispatch:**
    *   If validation is successful, the controller will sanitize all inputs using the existing `escapeHTML` utility.
    *   It will then call the `sendTransactionalEmail` function from the [`emailService.js`](services/emailService.js:1).

### 3.3. Email Service Integration

*   A new Handlebars email template will be created at `views/emails/conversational-form-submission.handlebars`.
*   This template will be designed to clearly display all the submitted information.
*   The `emailService` will be used to compile this template with the form data and send it via the Brevo API to `henk@klusbedrijfhenkoost.nl`.

## 4. Data Flow

1.  **Initiation:** User clicks the "Get a Quote" button.
2.  **Interaction:** The `conversational-form.js` script displays the modal and the first question. As the user answers, the `formState` JavaScript object is updated.
3.  **Submission:** On the final step, the user clicks "Submit". The `conversational-form.js` script performs a `fetch` request with a `POST` method to the `/api/contact-form` endpoint, sending the `formState` object as the JSON body.
4.  **Processing:** The `handleConversationalForm` controller function receives the request. It validates and sanitizes the data.
5.  **Notification:** The controller uses the `emailService` to compile the `conversational-form-submission.handlebars` template and sends the email to the business owner.
6.  **Confirmation:** Upon successful email dispatch, the controller responds to the `fetch` request with a success status and a JSON object indicating the redirect URL: `{ "success": true, "redirectUrl": "/thank-you" }`.
7.  **Redirection:** The frontend JavaScript receives the successful response and programmatically redirects the user to the `/thank-you` page using `window.location.href`.

## 5. Out-of-Scope Technical Considerations

The following items are technically feasible but are considered out of scope for this initial implementation, as per the PRD:

*   **CRM Integration:** No data will be sent to a CRM. The email notification is the sole record of the submission.
*   **Database Storage:** Form submissions will not be stored in a database.
*   **Persistent State:** If the user closes the modal or refreshes the page, the form progress will be lost. State will not be saved in `localStorage` or `sessionStorage`.
*   **File Uploads:** The form will not support file attachments. The existing `multer` configuration will not be used for this form.