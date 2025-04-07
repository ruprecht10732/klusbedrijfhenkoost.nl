document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contact-form');
    const statusAlertDiv = document.getElementById('form-status-alert');
    const submitButton = form ? form.querySelector('button[type="submit"]') : null;

    // --- Status Message Handling (from URL redirect - fallback if JS fails/disabled) ---
    const urlParams = new URLSearchParams(window.location.search);
    const messageStatus = urlParams.get('message');

    const displayAlert = (type, message) => {
        const successSvg = `<svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;
        const errorSvg = `<svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;
        const alertClass = type === 'success' ? 'alert-success' : 'alert-error';
        const svg = type === 'success' ? successSvg : errorSvg;
        statusAlertDiv.innerHTML = `
            <div role="alert" class="alert ${alertClass}">
                ${svg}
                <span>${message}</span>
            </div>
        `;
         // Scroll to the alert smoothly
         statusAlertDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    if (statusAlertDiv && messageStatus === 'success') {
        displayAlert('success', 'Uw bericht is succesvol verzonden! Wij nemen zo spoedig mogelijk contact met u op.');
        if (window.history.replaceState) {
            const cleanURL = window.location.pathname + window.location.hash;
            window.history.replaceState({ path: cleanURL }, '', cleanURL);
        }
    } else if (statusAlertDiv && messageStatus === 'error') {
        displayAlert('error', 'Er is een fout opgetreden bij het verzenden van uw bericht (server error). Probeer het later opnieuw of neem direct contact op.');
         if (window.history.replaceState) {
            const cleanURL = window.location.pathname + window.location.hash;
            window.history.replaceState({ path: cleanURL }, '', cleanURL);
        }
    }

    // --- Client-Side Validation & AJAX Submission ---
    if (form && submitButton) {
        const nameInput = document.getElementById('name');
        const emailInput = document.getElementById('email');
        const messageTextarea = document.getElementById('message');
        const nameErrorDiv = document.getElementById('name-error');
        const emailErrorDiv = document.getElementById('email-error');
        const messageErrorDiv = document.getElementById('message-error');
        // Get icon placeholders
        const nameSuccessIcon = document.getElementById('name-success-icon');
        const emailSuccessIcon = document.getElementById('email-success-icon');
        const messageSuccessIcon = document.getElementById('message-success-icon');

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const successIconHtml = `<i class="fas fa-check text-success"></i>`; // Font Awesome checkmark

        const fieldsToValidate = [
            { input: nameInput, errorDiv: nameErrorDiv, successIconEl: nameSuccessIcon, required: true, type: 'text' },
            { input: emailInput, errorDiv: emailErrorDiv, successIconEl: emailSuccessIcon, required: true, type: 'email' },
            { input: messageTextarea, errorDiv: messageErrorDiv, successIconEl: messageSuccessIcon, required: true, type: 'textarea' }
        ];

        // Function to clear all validation states
        const clearValidationStates = () => {
             fieldsToValidate.forEach(field => {
                field.input.classList.remove('input-error', 'textarea-error'); // Keep success class removal separate if needed
                if (field.errorDiv) field.errorDiv.textContent = '';
                if (field.successIconEl) field.successIconEl.innerHTML = ''; // Clear icon
            });
        };

        // Function to validate a single field
        const validateField = (fieldConfig) => {
            const { input, errorDiv, successIconEl, required, type } = fieldConfig;
            let isValid = true;
            let errorMessage = '';

            // Clear previous state for this field
            input.classList.remove('input-error', 'textarea-error');
            if (errorDiv) errorDiv.textContent = '';
            if (successIconEl) successIconEl.innerHTML = ''; // Clear icon first

            const value = input.value.trim();

            if (required && value === '') {
                isValid = false;
                errorMessage = `${input.labels[0]?.textContent.replace('*','').trim() || 'Dit veld'} is verplicht.`;
            } else if (type === 'email' && value !== '' && !emailRegex.test(value)) {
                isValid = false;
                errorMessage = 'Voer een geldig emailadres in.';
            }

            if (!isValid) {
                input.classList.add(type === 'textarea' ? 'textarea-error' : 'input-error');
                if (errorDiv) errorDiv.textContent = errorMessage;
            } else if (value !== '') { // Only show success if not empty and valid
                 if (successIconEl) successIconEl.innerHTML = successIconHtml;
            }

            return isValid;
        };

        // Function to check overall form validity and toggle button state
        const checkFormValidity = () => {
            let isFormValid = true;
            fieldsToValidate.forEach(field => {
                if (field.required) {
                    const value = field.input.value.trim();
                    if (value === '') {
                        isFormValid = false;
                    } else if (field.type === 'email' && !emailRegex.test(value)) {
                        isFormValid = false;
                    }
                }
            });

            submitButton.disabled = !isFormValid;
            if (isFormValid) {
                submitButton.classList.remove('btn-disabled');
            } else {
                submitButton.classList.add('btn-disabled');
            }
            return isFormValid;
        };

        // Add blur listeners for real-time feedback
        fieldsToValidate.forEach(field => {
            field.input.addEventListener('blur', () => {
                validateField(field);
                checkFormValidity();
            });
             field.input.addEventListener('input', () => {
                 if (field.input.classList.contains('input-error') || field.input.classList.contains('textarea-error')) {
                     field.input.classList.remove('input-error', 'textarea-error');
                     if(field.errorDiv) field.errorDiv.textContent = '';
                 }
                 // Clear success icon on input, re-validate on blur
                 if (field.successIconEl) field.successIconEl.innerHTML = '';
                 checkFormValidity();
             });
        });

        // Initial check
        checkFormValidity();

        // Submit handler with AJAX
        form.addEventListener('submit', async (event) => {
            event.preventDefault(); // ALWAYS prevent default first
            statusAlertDiv.innerHTML = ''; // Clear previous status alerts

            let isFormValidOnSubmit = true;
            fieldsToValidate.forEach(field => {
                if (!validateField(field)) {
                    isFormValidOnSubmit = false;
                }
            });

            if (isFormValidOnSubmit) {
                submitButton.disabled = true;
                submitButton.classList.add('btn-disabled');
                // Add loading state maybe? e.g., submitButton.innerHTML = '<span class="loading loading-spinner loading-sm"></span> Sending...';

                const formData = new FormData(form);
                const formBody = new URLSearchParams(formData).toString(); // Encode for application/x-www-form-urlencoded

                try {
                    const response = await fetch(form.action, {
                        method: form.method,
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                        },
                        body: formBody
                    });

                    // Check if server indicated success (even if redirecting, fetch follows redirects by default)
                    // A simple check for ok status might suffice, or check for a specific success indicator if server provides one
                    if (response.ok) { // Check if status code is 2xx
                         displayAlert('success', 'Uw bericht is succesvol verzonden! Wij nemen zo spoedig mogelijk contact met u op.');
                         form.reset(); // Clear the form fields
                         clearValidationStates(); // Clear validation styles and icons
                         checkFormValidity(); // Re-disable button after reset
                    } else {
                        // Attempt to get error message from server if possible, otherwise generic
                        let serverErrorMsg = 'Er is een serverfout opgetreden. Probeer het later opnieuw.';
                        try { // Try parsing JSON error response if server sends one
                            const errorData = await response.json();
                            if(errorData && errorData.message) serverErrorMsg = errorData.message;
                        } catch(e) { /* Ignore parsing error, use generic message */ }
                        console.error('Server responded with error:', response.status, response.statusText);
                        displayAlert('error', serverErrorMsg);
                    }

                } catch (error) {
                    console.error('Fetch error:', error);
                    displayAlert('error', 'Netwerkfout bij het verzenden. Controleer uw verbinding en probeer het opnieuw.');
                } finally {
                    // Re-enable button unless form was successfully reset
                    if (messageStatus !== 'success') { // Check if success alert was just displayed
                       submitButton.disabled = false;
                       submitButton.classList.remove('btn-disabled');
                       // Restore button text if loading state was added
                       // submitButton.innerHTML = 'Verstuur Bericht';
                    }
                     checkFormValidity(); // Ensure button state is correct after everything
                }

            } else {
                 // Optionally display a general message if submit is clicked with errors
                 displayAlert('error', 'Vul alstublieft alle verplichte velden correct in.');
                 checkFormValidity(); // Ensure button is disabled
            }
        });
    } else {
        if (!form) console.error("Contact form with ID 'contact-form' not found.");
        if (!submitButton) console.error("Submit button within the contact form not found.");
    }
});