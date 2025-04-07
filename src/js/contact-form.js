(() => {
    'use strict';

    // --- Configuration ---
    const config = {
        selectors: {
            form: '#contact-form',
            statusAlert: '#form-status-alert',
            nameInput: '#name',
            emailInput: '#email',
            messageTextarea: '#message',
            nameError: '#name-error',
            emailError: '#email-error',
            messageError: '#message-error',
            nameSuccessIcon: '#name-success-icon',
            emailSuccessIcon: '#email-success-icon',
            messageSuccessIcon: '#message-success-icon',
            submitButton: 'button[type="submit"]',
            successCard: '#success-card', // Added
            sendAnotherButton: '#send-another-message' // Added
        },
        classes: {
            alertSuccess: 'alert-success',
            alertError: 'alert-error',
            inputError: 'input-error',
            textareaError: 'textarea-error',
            buttonDisabled: 'btn-disabled'
        },
        messages: {
            success: 'Uw bericht is succesvol verzonden! Wij nemen zo spoedig mogelijk contact met u op.',
            errorServer: 'Er is een fout opgetreden bij het verzenden van uw bericht (server error). Probeer het later opnieuw of neem direct contact op.',
            errorNetwork: 'Netwerkfout bij het verzenden. Controleer uw verbinding en probeer het opnieuw.',
            errorValidation: 'Vul alstublieft alle verplichte velden correct in.',
            errorEmailFormat: 'Voer een geldig emailadres in.',
            errorRequiredField: (fieldName) => `${fieldName} is verplicht.`
        },
        regex: {
            email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        },
        icons: {
            success: `<svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`,
            error: `<svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`,
            validationSuccess: `<i class="fas fa-check text-success"></i>` // Font Awesome checkmark
        }
    };

    // --- DOM Elements ---
    const form = document.querySelector(config.selectors.form);
    const statusAlertDiv = document.getElementById(config.selectors.statusAlert.substring(1)); // getElementById doesn't need #
    const submitButton = form ? form.querySelector(config.selectors.submitButton) : null;
    const successCard = document.querySelector(config.selectors.successCard); // Added
    const sendAnotherButton = successCard ? successCard.querySelector(config.selectors.sendAnotherButton) : null; // Added
    let originalButtonText = ''; // Variable to store original button text
    let submittedData = { name: '', email: '', phone: '' }; // Added: Store submitted data

    if (!form || !submitButton || !statusAlertDiv || !successCard || !sendAnotherButton) {
        console.error("Required contact form elements not found. Check IDs/Selectors:", {
            form: !!form,
            submitButton: !!submitButton,
            statusAlertDiv: !!statusAlertDiv,
            successCard: !!successCard,
            sendAnotherButton: !!sendAnotherButton
        });
        return; // Stop execution if essential elements are missing
    } else {
        originalButtonText = submitButton.textContent || 'Verstuur Bericht'; // Store original text or default
    }

    // --- State ---
    const fieldsToValidate = [
        { id: 'name', input: document.getElementById(config.selectors.nameInput.substring(1)), errorDiv: document.getElementById(config.selectors.nameError.substring(1)), successIconEl: document.getElementById(config.selectors.nameSuccessIcon.substring(1)), required: true, type: 'text', isValid: false },
        { id: 'email', input: document.getElementById(config.selectors.emailInput.substring(1)), errorDiv: document.getElementById(config.selectors.emailError.substring(1)), successIconEl: document.getElementById(config.selectors.emailSuccessIcon.substring(1)), required: true, type: 'email', isValid: false },
        { id: 'message', input: document.getElementById(config.selectors.messageTextarea.substring(1)), errorDiv: document.getElementById(config.selectors.messageError.substring(1)), successIconEl: document.getElementById(config.selectors.messageSuccessIcon.substring(1)), required: true, type: 'textarea', isValid: false }
    ].filter(field => field.input); // Filter out fields where the input element wasn't found

    // --- Helper Functions ---

    const cleanUrlParams = () => {
        if (window.history.replaceState) {
            const cleanURL = window.location.pathname + window.location.hash;
            window.history.replaceState({ path: cleanURL }, '', cleanURL);
        }
    };

    const displayAlert = (type, message) => { // Only used for errors now
        if (type === 'error') {
            const alertClass = config.classes.alertError;
            const svg = config.icons.error;
            statusAlertDiv.innerHTML = `
                <div role="alert" class="alert ${alertClass}">
                    ${svg}
                    <span>${message}</span>
                </div>
            `;
            // Ensure form is visible and success card is hidden on error
            form.classList.remove('hidden');
            successCard.classList.add('hidden');
            statusAlertDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
             statusAlertDiv.innerHTML = ''; // Clear alert div if not an error
        }
    };

    const updateFieldUI = (fieldConfig, validationResult) => {
        const { input, errorDiv, successIconEl, type } = fieldConfig;
        const { isValid, message } = validationResult;
        const errorClass = type === 'textarea' ? config.classes.textareaError : config.classes.inputError;

        // Clear previous state
        input.classList.remove(config.classes.inputError, config.classes.textareaError);
        if (errorDiv) errorDiv.textContent = '';
        if (successIconEl) successIconEl.innerHTML = '';

        if (!isValid) {
            input.classList.add(errorClass);
            if (errorDiv) errorDiv.textContent = message;
        } else if (input.value.trim() !== '') { // Show success only if valid and not empty
            if (successIconEl) successIconEl.innerHTML = config.icons.validationSuccess;
        }
    };

    const validateField = (fieldConfig) => {
        const { input, required, type } = fieldConfig;
        let isValid = true;
        let errorMessage = '';
        const value = input.value.trim();

        if (required && value === '') {
            isValid = false;
            const fieldName = input.labels[0]?.textContent.replace('*', '').trim() || 'Dit veld';
            errorMessage = config.messages.errorRequiredField(fieldName);
        } else if (type === 'email' && value !== '' && !config.regex.email.test(value)) {
            isValid = false;
            errorMessage = config.messages.errorEmailFormat;
        }

        // Update state
        fieldConfig.isValid = isValid;

        return { isValid, message: errorMessage };
    };

    const checkFormValidity = () => {
        const isFormValid = fieldsToValidate.every(field => !field.required || field.isValid);
        submitButton.disabled = !isFormValid;
        submitButton.classList.toggle(config.classes.buttonDisabled, !isFormValid);
        return isFormValid;
    };

    const clearValidationStates = () => {
        fieldsToValidate.forEach(field => {
            field.isValid = !field.required; // Reset validity (true if not required, else false)
            updateFieldUI(field, { isValid: true, message: '' }); // Clear UI state
        });
        checkFormValidity(); // Update button state
    };

     const setLoadingState = (isLoading) => {
        submitButton.disabled = isLoading;
        submitButton.classList.toggle(config.classes.buttonDisabled, isLoading);
        if (isLoading) {
            // Add spinner using daisyUI classes from llms.txt
            submitButton.innerHTML = `<span class="loading loading-spinner loading-sm"></span> Bezig met verzenden...`;
        } else {
            // Restore original button text
            submitButton.innerHTML = originalButtonText;
        }
    };


    // --- Initialization & Event Listeners ---

    // Handle status messages from URL (server-side redirect fallback)
    const urlParams = new URLSearchParams(window.location.search);
    const messageStatus = urlParams.get('message');

    // Remove URL param handling for success, now handled by JS success card
    if (messageStatus === 'error') {
        displayAlert('error', config.messages.errorServer); // Keep error handling from URL
        cleanUrlParams();
    }

    // Setup field validation listeners
    fieldsToValidate.forEach(field => {
        field.input.addEventListener('blur', () => {
            const result = validateField(field);
            updateFieldUI(field, result);
            checkFormValidity();
        });

        field.input.addEventListener('input', () => {
            // Validate and update UI immediately on input
            const result = validateField(field);
            updateFieldUI(field, result);
            checkFormValidity(); // Update button state based on current validity
        });
    });

    // Initial form validity check
    checkFormValidity();

    // Form submission handler
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        statusAlertDiv.innerHTML = ''; // Clear previous status alerts

        // Re-validate all fields on submit attempt
        let isFormValidOnSubmit = true;
        fieldsToValidate.forEach(field => {
            const result = validateField(field);
            updateFieldUI(field, result); // Update UI based on final validation
            if (!result.isValid) {
                isFormValidOnSubmit = false;
            }
        });

        if (!isFormValidOnSubmit) {
            displayAlert('error', config.messages.errorValidation);
            checkFormValidity(); // Ensure button is disabled
            return; // Stop submission
        }

        setLoadingState(true);

        const formData = new FormData(form);
        const formBody = new URLSearchParams(formData).toString();

        try {
            const response = await fetch(form.action, {
                method: form.method,
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formBody
            });

            if (response.ok) {
                // Store submitted data before resetting
                submittedData.name = formData.get('name') || '';
                submittedData.email = formData.get('email') || '';
                submittedData.phone = formData.get('phone') || '';

                form.reset(); // Clear the form fields
                clearValidationStates(); // Clear validation styles and icons
                statusAlertDiv.innerHTML = ''; // Clear any previous error alerts

                // Hide form, show success card
                form.classList.add('hidden');
                successCard.classList.remove('hidden');
                successCard.scrollIntoView({ behavior: 'smooth', block: 'center' });

            } else {
                let serverErrorMsg = config.messages.errorServer;
                try {
                    const errorData = await response.json();
                    if (errorData && errorData.message) serverErrorMsg = errorData.message;
                } catch (e) { /* Ignore parsing error, use default message */ }
                console.error('Server responded with error:', response.status, response.statusText);
                displayAlert('error', serverErrorMsg); // Display error in the alert div
            }

        } catch (error) {
            console.error('Fetch error:', error);
            displayAlert('error', config.messages.errorNetwork); // Display error in the alert div
        } finally {
             // Always remove loading state as the fetch operation is complete.
             setLoadingState(false);
             // Ensure button state reflects validity *after* potential reset
            checkFormValidity();
        }
    });

    // Listener for "Send Another Message" button
    sendAnotherButton.addEventListener('click', () => {
        successCard.classList.add('hidden');
        form.classList.remove('hidden');

        // Prefill fields (find inputs again or use existing references)
        const nameInput = fieldsToValidate.find(f => f.id === 'name')?.input;
        const emailInput = fieldsToValidate.find(f => f.id === 'email')?.input;
        const phoneInput = document.getElementById(config.selectors.phone?.substring(1) || 'phone'); // Get phone input directly if not in validation array
        const messageTextarea = fieldsToValidate.find(f => f.id === 'message')?.input;


        if (nameInput) nameInput.value = submittedData.name;
        if (emailInput) emailInput.value = submittedData.email;
        if (phoneInput) phoneInput.value = submittedData.phone;
        if (messageTextarea) messageTextarea.value = ''; // Clear message field

        clearValidationStates(); // Reset UI feedback
        checkFormValidity(); // Update button state
        form.scrollIntoView({ behavior: 'smooth', block: 'start' }); // Scroll form into view
    });


})(); // End IIFE