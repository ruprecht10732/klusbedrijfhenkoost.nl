/**
 * Contact Forms Implementation
 * This file initializes the form validation for the contact forms
 */
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the main contact form (from form.handlebars)
    initMainContactForm();
    
    // Initialize the homepage contact form (from contact-faq.handlebars)
    initHomepageContactForm();
});

/**
 * Initialize the main contact form (from form.handlebars)
 */
function initMainContactForm() {
    // Check if the form exists on the page
    if (!document.getElementById('contact-page-form')) {
        return;
    }
    
    // Create a new form validator instance
    const mainContactValidator = new FormValidator({
        formId: 'contact-page-form',
        statusAlertId: 'form-status-alert-contact',
        successCardId: 'contact-success-card',
        resetButtonId: 'contact-send-another-message',
        submitEndpoint: '/contact',
        fields: {
            'contact-name': {
                errorId: 'contact-name-error',
                successIconId: 'contact-name-success-icon',
                required: true
            },
            'contact-email': {
                errorId: 'contact-email-error',
                successIconId: 'contact-email-success-icon',
                required: true,
                validator: FormValidator.validateEmail
            },
            'contact-phone': {
                // Phone is optional, so no error element needed
                successIconId: 'contact-phone-success-icon',
                required: false,
                validator: FormValidator.validatePhone
            },
            'contact-message': {
                errorId: 'contact-message-error',
                successIconId: 'contact-message-success-icon',
                required: true
            }
        }
    });
}

/**
 * Initialize the homepage contact form (from contact-faq.handlebars)
 */
function initHomepageContactForm() {
    // Check if the form exists on the page
    if (!document.getElementById('contact-form')) {
        return;
    }
    
    // Create a new form validator instance
    const homepageContactValidator = new FormValidator({
        formId: 'contact-form',
        statusAlertId: 'form-status-alert',
        successCardId: 'success-card',
        resetButtonId: 'send-another-message',
        submitEndpoint: '/contact',
        fields: {
            'name': {
                errorId: 'name-error',
                successIconId: 'name-success-icon',
                required: true
            },
            'email': {
                errorId: 'email-error',
                successIconId: 'email-success-icon',
                required: true,
                validator: FormValidator.validateEmail
            },
            'phone': {
                // Phone is optional, so no error element needed
                successIconId: 'phone-success-icon',
                required: false,
                validator: FormValidator.validatePhone
            },
            'message': {
                errorId: 'message-error',
                successIconId: 'message-success-icon',
                required: true
            }
        }
    });
} 