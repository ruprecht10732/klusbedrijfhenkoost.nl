/**
 * FormValidator - A reusable class for handling form validation
 * This can be used across different forms throughout the website
 */
class FormValidator {
    /**
     * Initialize a new FormValidator
     * @param {Object} config - Configuration object
     * @param {string} config.formId - The ID of the form to validate
     * @param {string} config.statusAlertId - The ID of the status alert container
     * @param {string} config.successCardId - The ID of the success card to show on success
     * @param {string} config.resetButtonId - The ID of the button to reset the form
     * @param {string} config.submitEndpoint - The endpoint to submit the form to
     * @param {Object} config.fields - Field configurations keyed by field ID
     */
    constructor(config) {
        this.config = config;
        this.form = document.getElementById(config.formId);
        this.statusAlert = document.getElementById(config.statusAlertId);
        this.successCard = document.getElementById(config.successCardId);
        this.resetButton = document.getElementById(config.resetButtonId);
        this.submitEndpoint = config.submitEndpoint || '/contact';

        this.fields = {};
        this.fieldConfigs = config.fields || {};

        this.formStarted = false;

        this.initialize();
    }

    /**
     * Initialize the validator
     */
    initialize() {
        if (!this.form) {
            console.error(`Form with ID "${this.config.formId}" not found.`);
            return;
        }

        // Initialize fields and event listeners
        this.initializeFields();
        this.initializeEventListeners();
    }

    /**
     * Initialize field objects from config
     */
    initializeFields() {
        for (const fieldId in this.fieldConfigs) {
            const fieldConfig = this.fieldConfigs[fieldId];
            const element = document.getElementById(fieldId);

            if (!element) {
                console.warn(`Field with ID "${fieldId}" not found.`);
                continue;
            }

            this.fields[fieldId] = {
                element,
                errorElement: document.getElementById(fieldConfig.errorId),
                successIcon: document.getElementById(fieldConfig.successIconId),
                required: fieldConfig.required || false,
                validator: fieldConfig.validator || null,
                valid: false
            };

            // Add input event listener for real-time validation
            element.addEventListener('input', () => {
                if (!this.formStarted) {
                    this.formStarted = true;
                    if (typeof gtag_event === 'function') {
                        gtag_event('form_start', {
                            form_id: this.config.formId,
                        });
                    }
                }
                this.validateField(fieldId);
            });

            // Also validate on blur for a better UX
            element.addEventListener('blur', () => {
                this.validateField(fieldId);
            });
        }
    }

    /**
     * Initialize form event listeners
     */
    initializeEventListeners() {
        // Form submission
        if (this.form) {
            this.form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleSubmit();
            });
        }

        // Reset button
        if (this.resetButton) {
            this.resetButton.addEventListener('click', () => {
                this.resetForm();
            });
        }
    }

    /**
     * Validate a specific field
     * @param {string} fieldId - The ID of the field to validate
     * @returns {boolean} - Whether the field is valid
     */
    validateField(fieldId) {
        const field = this.fields[fieldId];

        if (!field) {
            return false;
        }

        const value = field.element.value.trim();
        let isValid = true;
        let errorMessage = '';

        // Required validation
        if (field.required && value === '') {
            isValid = false;
            errorMessage = 'Dit veld is verplicht';
        }
        // Custom validator if provided and passed the required check
        else if (field.validator && isValid) {
            const validationResult = field.validator(value);
            isValid = validationResult.valid;
            errorMessage = validationResult.message || '';
        }

        // Update UI based on validation result
        this.updateFieldUI(field, isValid, errorMessage);

        // Update field state
        field.valid = isValid;

        return isValid;
    }

    /**
     * Update field UI based on validation result
     * @param {Object} field - The field object
     * @param {boolean} isValid - Whether the field is valid
     * @param {string} errorMessage - The error message to display
     */
    updateFieldUI(field, isValid, errorMessage) {
        // Update error message
        if (field.errorElement) {
            field.errorElement.textContent = errorMessage;
        }

        // Update success icon
        if (field.successIcon) {
            if (isValid && field.element.value.trim() !== '') {
                field.successIcon.innerHTML = this.getSuccessIcon();
                field.successIcon.classList.remove('hidden');
            } else {
                field.successIcon.innerHTML = '';
                field.successIcon.classList.add('hidden');
            }
        }

        // Apply validation classes to the input
        if (isValid) {
            field.element.classList.remove('input-error');
            if (field.element.value.trim() !== '') {
                field.element.classList.add('border-success');
            }
        } else {
            field.element.classList.add('input-error');
            field.element.classList.remove('border-success');
        }
    }

    /**
     * Validate all fields
     * @returns {boolean} - Whether all fields are valid
     */
    validateAllFields() {
        let allValid = true;

        for (const fieldId in this.fields) {
            const isValid = this.validateField(fieldId);
            if (!isValid) {
                allValid = false;
            }
        }

        return allValid;
    }

    /**
     * Handle form submission
     */
    handleSubmit() {
        // Clear previous status alerts
        if (this.statusAlert) {
            this.statusAlert.innerHTML = '';
        }

        // Validate all fields
        const isValid = this.validateAllFields();

        if (!isValid) {
            // Show general error alert
            this.showAlert('error', 'Controleer de invoervelden en probeer het opnieuw.');
            return;
        }

        // Show loading state
        this.showLoadingState(true);

        // Submit form
        this.submitForm();
    }

    /**
     * Submit the form via AJAX
     */
    submitForm() {
        const formData = new FormData(this.form);

        fetch(this.submitEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json'
            },
            body: new URLSearchParams(formData).toString()
        })
            .then(response => {
                // Check if the response is JSON before trying to parse it
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('application/json')) {
                    return response.json();
                } else {
                    // For non-JSON responses (like HTML), create a simple result object
                    return {
                        success: response.ok,
                        message: response.ok ? 'Bericht succesvol verzonden!' : 'Er is een fout opgetreden.'
                    };
                }
            })
            .then(data => {
                this.showLoadingState(false);

                if (data.success) {
                    if (typeof gtag_event === 'function') {
                        gtag_event('generate_lead', {
                            form_id: this.config.formId,
                            value: 1,
                            currency: 'EUR'
                        });
                    }
                    this.showSuccessState();
                } else {
                    this.showAlert('error', data.message || 'Er is een fout opgetreden bij het verzenden van het formulier.');
                }
            })
            .catch(error => {
                this.showLoadingState(false);
                this.showAlert('error', 'Er is een fout opgetreden bij het verzenden van het formulier.');
                console.error('Form submission error:', error);
            });
    }

    /**
     * Show loading state
     * @param {boolean} isLoading - Whether the form is loading
     */
    showLoadingState(isLoading) {
        const submitButton = this.form.querySelector('button[type="submit"]');

        if (submitButton) {
            if (isLoading) {
                submitButton.disabled = true;
                submitButton.innerHTML = '<span class="loading loading-spinner loading-sm mr-2"></span> Verzenden...';
            } else {
                submitButton.disabled = false;
                // Restore original content (depends on your button structure)
                submitButton.innerHTML = 'Verstuur Bericht';
            }
        }
    }

    /**
     * Show success state
     */
    showSuccessState() {
        if (this.form && this.successCard) {
            this.form.style.display = 'none';
            this.successCard.classList.remove('hidden');
        }
    }

    /**
     * Reset the form
     */
    resetForm() {
        if (this.form) {
            this.form.reset();

            // Clear all validation states
            for (const fieldId in this.fields) {
                const field = this.fields[fieldId];
                if (field.errorElement) {
                    field.errorElement.textContent = '';
                }
                if (field.successIcon) {
                    field.successIcon.innerHTML = '';
                }
                field.element.classList.remove('input-error', 'border-success');
            }

            // Hide success card if visible
            if (this.successCard) {
                this.successCard.classList.add('hidden');
                this.form.style.display = 'block';
            }

            // Clear status alert
            if (this.statusAlert) {
                this.statusAlert.innerHTML = '';
            }
        }
    }

    /**
     * Show an alert message
     * @param {string} type - The type of alert (error, success, info, warning)
     * @param {string} message - The message to display
     */
    showAlert(type, message) {
        if (!this.statusAlert) {
            return;
        }

        let alertClass = 'alert ';
        switch (type) {
            case 'error':
                alertClass += 'alert-error';
                break;
            case 'success':
                alertClass += 'alert-success';
                break;
            case 'info':
                alertClass += 'alert-info';
                break;
            case 'warning':
                alertClass += 'alert-warning';
                break;
            default:
                alertClass += 'alert-info';
        }

        this.statusAlert.innerHTML = `
            <div class="${alertClass}">
                <span>${message}</span>
            </div>
        `;
    }

    /**
     * Get success icon SVG
     * @returns {string} - SVG html for success icon
     */
    getSuccessIcon() {
        return `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-success" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
        </svg>`;
    }

    /**
     * Email validation helper
     * @param {string} email - The email to validate
     * @returns {Object} - Validation result object with valid and message properties
     */
    static validateEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return {
            valid: regex.test(email),
            message: regex.test(email) ? '' : 'Voer een geldig e-mailadres in'
        };
    }

    /**
     * Phone validation helper
     * @param {string} phone - The phone number to validate
     * @returns {Object} - Validation result object with valid and message properties
     */
    static validatePhone(phone) {
        // Allow empty for optional phone fields
        if (!phone) {
            return {
                valid: true,
                message: ''
            };
        }

        // Basic Dutch phone number validation (very simplified)
        const regex = /^((\+|00(\s|\s?\-\s?)?)31(\s|\s?\-\s?)?(\(0\)[\-\s]?)?|0)[1-9]((\s|\s?\-\s?)?[0-9]){8}$/; return {
            valid: regex.test(phone),
            message: regex.test(phone) ? '' : 'Voer een geldig telefoonnummer in'
        };
    }
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FormValidator;
}