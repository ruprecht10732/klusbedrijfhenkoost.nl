/**
     * Contact Forms Implementation
     * This file initializes the form validation for all contact forms.
     */
document.addEventListener('DOMContentLoaded', function () {

    initHomepageContactForm();

    initMainContactPageForm();

    initOffertePageForm();

    initServiceContactForms();
});

/**
 * Initialize the homepage contact form.
 * Uses formIdBase: "contact"
 */
function initHomepageContactForm() {
    const formId = 'contact-form';
    if (!document.getElementById(formId)) {
        return;
    }

    new FormValidator({
        formId: formId,
        statusAlertId: 'contact-form-status-alert',
        successCardId: 'contact-success-card',
        resetButtonId: 'contact-send-another-message',
        submitEndpoint: '/contact',
        onSuccess: async (formData) => {
            const email = formData['contact-email'];
            const phone = formData['contact-phone'];
            const name = formData['contact-name'];

            const enhancedConversionData = {};
            if (email) {
                enhancedConversionData.email = await FormValidator.hashSha256(email);
            }
            if (phone) {
                enhancedConversionData.phone_number = await FormValidator.hashSha256(phone);
            }
            if (name) {
                enhancedConversionData.first_name = await FormValidator.hashSha256(name);
            }

            gtag('event', 'conversion', {
                'send_to': 'AW-17238535982/Nt9xCNqykd8aEK7e_JtA',
                'value': 1.0,
                'currency': 'EUR',
                'enhanced_conversion_data': enhancedConversionData
            });
        },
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
 * Initialize the main contact page form.
 * Uses formIdBase: "contact-page"
 */
function initMainContactPageForm() {
    const formId = 'contact-page-form';
    if (!document.getElementById(formId)) {
        return;
    }

    new FormValidator({
        formId: formId,
        statusAlertId: 'contact-page-form-status-alert',
        successCardId: 'contact-page-success-card',
        resetButtonId: 'contact-page-send-another-message',
        submitEndpoint: '/contact',
        onSuccess: async (formData) => {
            const email = formData['contact-page-email'];
            const phone = formData['contact-page-phone'];
            const name = formData['contact-page-name'];

            const enhancedConversionData = {};
            if (email) {
                enhancedConversionData.email = await FormValidator.hashSha256(email);
            }
            if (phone) {
                enhancedConversionData.phone_number = await FormValidator.hashSha256(phone);
            }
            if (name) {
                enhancedConversionData.first_name = await FormValidator.hashSha256(name);
            }

            gtag('event', 'conversion', {
                'send_to': 'AW-17238535982/Nt9xCNqykd8aEK7e_JtA',
                'value': 1.0,
                'currency': 'EUR',
                'enhanced_conversion_data': enhancedConversionData
            });
        },
        fields: {
            'contact-page-name': {
                errorId: 'contact-page-name-error',
                successIconId: 'contact-page-name-success-icon',
                required: true
            },
            'contact-page-email': {
                errorId: 'contact-page-email-error',
                successIconId: 'contact-page-email-success-icon',
                required: true,
                validator: FormValidator.validateEmail
            },
            'contact-page-phone': {
                successIconId: 'contact-page-phone-success-icon',
                required: false,
                validator: FormValidator.validatePhone
            },
            'contact-page-message': {
                errorId: 'contact-page-message-error',
                successIconId: 'contact-page-message-success-icon',
                required: true
            }
        }
    });
}

/**
 * Initialize the offerte page contact form.
 * Uses formIdBase: "offerte-page"
 */
function initOffertePageForm() {
    const formId = 'offerte-page-form';
    if (!document.getElementById(formId)) {
        return;
    }

    new FormValidator({
        formId: formId,
        statusAlertId: 'offerte-page-form-status-alert',
        successCardId: 'offerte-page-success-card',
        resetButtonId: 'offerte-page-send-another-message',
        submitEndpoint: '/contact',
        onSuccess: async (formData) => {
            const email = formData['offerte-page-email'];
            const phone = formData['offerte-page-phone'];
            const name = formData['offerte-page-name'];

            const enhancedConversionData = {};
            if (email) {
                enhancedConversionData.email = await FormValidator.hashSha256(email);
            }
            if (phone) {
                enhancedConversionData.phone_number = await FormValidator.hashSha256(phone);
            }
            if (name) {
                enhancedConversionData.first_name = await FormValidator.hashSha256(name);
            }

            gtag('event', 'conversion', {
                'send_to': 'AW-17238535982/Nt9xCNqykd8aEK7e_JtA',
                'value': 1.0,
                'currency': 'EUR',
                'enhanced_conversion_data': enhancedConversionData
            });
        },
        fields: {
            'offerte-page-name': {
                errorId: 'offerte-page-name-error',
                successIconId: 'offerte-page-name-success-icon',
                required: true
            },
            'offerte-page-email': {
                errorId: 'offerte-page-email-error',
                successIconId: 'offerte-page-email-success-icon',
                required: true,
                validator: FormValidator.validateEmail
            },
            'offerte-page-phone': {
                successIconId: 'offerte-page-phone-success-icon',
                required: false,
                validator: FormValidator.validatePhone
            },
            'offerte-page-message': {
                errorId: 'offerte-page-message-error',
                successIconId: 'offerte-page-message-success-icon',
                required: true
            }
        }
    });
}

/**
 * Initialize service-specific contact forms.
 * Forms IDs are contact-form-[service-slug]
 * Element IDs for status, success, reset are [type]-[service-slug]
 * Field input IDs are [field-name]-[service-slug]
 * Field error/success icon IDs are [field-name]-[service-slug]-[error/success-icon]
 */
function initServiceContactForms() {
    const serviceSlugs = [
        'deuren-puien',
        'kozijnen-ramen-deuren',
        'maatwerk-timmerwerk',
        'onderhoud-reparatie',
        'interieur-montage',
        'tuin-buiten-houtwerk',
        'houten-kozijnen'
    ];
    'kunststof-kozijnen-den-helder',

        serviceSlugs.forEach(slug => {
            const formId = `contact-form-${slug}`;
            const formElement = document.getElementById(formId);
            if (!formElement) {
                return;
            }

            new FormValidator({
                formId: formId,
                statusAlertId: `form-status-alert-${slug}`,
                successCardId: `success-card-${slug}`,
                resetButtonId: `send-another-message-${slug}`,
                submitEndpoint: '/contact',
                onSuccess: async (formData) => {
                    const email = formData[`email-${slug}`];
                    const phone = formData[`phone-${slug}`];
                    const name = formData[`name-${slug}`];

                    const enhancedConversionData = {};
                    if (email) {
                        enhancedConversionData.email = await FormValidator.hashSha256(email);
                    }
                    if (phone) {
                        enhancedConversionData.phone_number = await FormValidator.hashSha256(phone);
                    }
                    if (name) {
                        enhancedConversionData.first_name = await FormValidator.hashSha256(name);
                    }

                    gtag('event', 'conversion', {
                        'send_to': 'AW-17238535982/Nt9xCNqykd8aEK7e_JtA',
                        'value': 1.0,
                        'currency': 'EUR',
                        'enhanced_conversion_data': enhancedConversionData
                    });
                },
                fields: {
                    [`name-${slug}`]: {
                        errorId: `name-${slug}-error`,
                        successIconId: `name-${slug}-success-icon`,
                        required: true
                    },
                    [`email-${slug}`]: {
                        errorId: `email-${slug}-error`,
                        successIconId: `email-${slug}-success-icon`,
                        required: true,
                        validator: FormValidator.validateEmail
                    },
                    [`phone-${slug}`]: {
                        successIconId: `phone-${slug}-success-icon`,
                        required: false,
                        validator: FormValidator.validatePhone
                    },
                    [`message-${slug}`]: {
                        errorId: `message-${slug}-error`,
                        successIconId: `message-${slug}-success-icon`,
                        required: true
                    }
                }
            });
        });
}