const {
    sendTransactionalEmail,
    getCompiledContactTemplate,
    getCompiledBookingCustomerTemplate,
    getCompiledBookingAdminTemplate,
    getCompiledConversationalTemplate,
    getCompiledContactConfirmationTemplate,
    getCompiledMultiStepQuoteTemplate
} = require('../services/emailService');
const { escapeHTML } = require('../utils/sanitizeUtils');
const { generateBaseSeoData, generateBreadcrumbSchema, generateJsonLdScript } = require('../utils/seoUtils');
const { pageData: pageDataConfig } = require('../config');
const winston = require('winston');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const logger = winston.createLogger({
    level: "info",
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
            return `${timestamp} [${level}]: ${message}`;
        })
    ),
    transports: [new winston.transports.Console()],
});

const handleContactForm = async (req, res) => {
    const wantsJson = req.headers.accept && req.headers.accept.includes('application/json');

    // Log request details for debugging
    logger.info(`POST /contact - Request received with Content-Type: ${req.headers['content-type']}`);
    logger.info(`POST /contact - Request body: ${JSON.stringify(req.body || {})}`);

    if (!req.body || Object.keys(req.body).length === 0) {
        logger.error("POST /contact - Empty request body.");
        if (wantsJson) {
            return res.status(400).json({
                success: false,
                message: "Form data not received."
            });
        }
        return res.redirect("/contact?message=error");
    }

    const { name, email, phone, message } = req.body;

    if (!name || !email || !message) {
        logger.warn(`POST /contact - Missing required fields.`);
        if (wantsJson) {
            return res.status(400).json({
                success: false,
                message: "Vul alstublieft alle verplichte velden in (naam, e-mail en bericht)."
            });
        }
        const pageConfig = pageDataConfig.contact;
        const breadcrumbsData = [{ label: "Home", url: "/" }, { label: "Contact" }];
        const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
        const seoData = generateBaseSeoData(pageConfig, req);
        seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
        seoData.breadcrumbs = breadcrumbsData;
        seoData.layout = "main";
        seoData.formData = req.body;
        seoData.errorMessage = "Vul alstublieft alle verplichte velden in (naam, e-mail en bericht).";
        return res.status(400).render("contact", seoData);
    }

    const htmlContent = getCompiledContactTemplate()({
        name: escapeHTML(name),
        email: email,
        phone: escapeHTML(phone || 'Niet opgegeven'),
        message: escapeHTML(message.replace(/\n/g, '<br>')),
        logoUrl: `${process.env.BASE_URL || 'https://klusbedrijfhenkoost.nl'}/images/logo.png`
    });

    const emailOptions = {
        to: [{ email: process.env.CONTACT_EMAIL || 'info@klusbedrijfhenkoost.nl', name: 'Klusbedrijf Henk Oost' }],
        subject: `Nieuwe aanvraag via website: ${name}`,
        htmlContent: htmlContent,
        sender: { name: 'Website Contactformulier', email: 'info@klusbedrijfhenkoost.nl' },
        replyTo: { name: name, email: email }
    };

    // Log email configuration for debugging
    logger.info(`POST /contact - Attempting to send business email to: ${emailOptions.to[0].email}`);
    logger.info(`POST /contact - CONTACT_EMAIL env var: ${process.env.CONTACT_EMAIL || 'not set'}`);

    try {
        // Send email to business owner
        let businessEmailSent = false;
        try {
            await sendTransactionalEmail(emailOptions);
            businessEmailSent = true;
            logger.info(`POST /contact - Business email sent successfully to ${emailOptions.to[0].email}`);
        } catch (businessEmailError) {
            logger.error(`POST /contact - Error sending business email: ${businessEmailError.message}`, { error: businessEmailError });
        }

        // Send confirmation email to user
        let userEmailSent = false;
        try {
            const userHtmlContent = getCompiledContactConfirmationTemplate()({
                name: escapeHTML(name),
            });

            const userEmailOptions = {
                to: [{ email: email, name: name }],
                subject: 'Bevestiging van uw contactverzoek',
                htmlContent: userHtmlContent,
                sender: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' },
                replyTo: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' }
            };

            await sendTransactionalEmail(userEmailOptions);
            userEmailSent = true;
            logger.info(`POST /contact - User confirmation email sent successfully to ${email}`);
        } catch (userEmailError) {
            logger.error(`POST /contact - Error sending user confirmation email: ${userEmailError.message}`, { error: userEmailError });
        }

        // Check if at least one email was sent successfully
        if (businessEmailSent || userEmailSent) {
            logger.info(`POST /contact - Email processing completed. Business: ${businessEmailSent}, User: ${userEmailSent}`);
            if (wantsJson) {
                return res.json({
                    success: true,
                    message: "Bericht succesvol verzonden! We nemen spoedig contact met u op.",
                    redirectUrl: "/thank-you"
                });
            }
            return res.redirect("/thank-you");
        } else {
            // Both emails failed
            throw new Error('Both business and user emails failed to send');
        }
    } catch (emailError) {
        logger.error(`POST /contact - Error sending email: ${emailError.message}`, { error: emailError });
        if (wantsJson) {
            return res.status(500).json({
                success: false,
                message: "Er was een probleem bij het verzenden van uw bericht."
            });
        }
        const pageConfig = pageDataConfig.contact;
        const breadcrumbsData = [{ label: "Home", url: "/" }, { label: "Contact" }];
        const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
        const seoData = generateBaseSeoData(pageConfig, req);
        seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
        seoData.breadcrumbs = breadcrumbsData;
        seoData.layout = "main";
        seoData.formData = req.body;
        seoData.errorMessage = "Er was een probleem bij het verzenden van uw bericht. Probeer het later opnieuw of neem direct contact op via telefoon.";
        return res.status(500).render("contact", seoData);
    }
};

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir)
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Invalid file type. Only JPG, PNG, and PDF are allowed."), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
    },
});

const handleBookingForm = async (req, res) => {
    try {
        // Log request details for debugging
        logger.info(`POST /boeken - Request received with Content-Type: ${req.headers['content-type']}`);
        logger.info(`POST /boeken - Request body: ${JSON.stringify(req.body || {})}`);

        if (!req.body || Object.keys(req.body).length === 0) {
            logger.error("POST /boeken - Empty request body.");
            return res.status(400).json({
                success: false,
                message: "Form data not received."
            });
        }

        const {
            "service-category": serviceCategory,
            "service-type": serviceType,
            name,
            email,
            phone,
            address,
            "postal-code": postalCode,
            city,
            date,
            time,
            comments,
        } = req.body;

        const errors = {};
        if (!name) errors.name = "Naam is verplicht.";
        if (!email) errors.email = "E-mailadres is verplicht.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            errors.email = "Voer een geldig e-mailadres in.";
        if (!phone) errors.phone = "Telefoonnummer is verplicht.";
        if (!address) errors.address = "Adres is verplicht.";
        if (!postalCode) errors["postal-code"] = "Postcode is verplicht.";
        if (!city) errors.city = "Woonplaats is verplicht.";
        if (!date) errors.date = "Datum is verplicht.";
        if (!time) errors.time = "Tijd is verplicht.";
        if (!serviceCategory) errors.serviceCategory = "Dienst categorie is verplicht.";
        if (!serviceType) errors.serviceType = "Dienst type is verplicht.";

        if (Object.keys(errors).length > 0) {
            logger.warn(`POST /boeken - Validation failed: ${JSON.stringify(errors)}`);
            return res.status(400).json({ success: false, errors });
        }

        const sanitizedData = {
            serviceCategory: escapeHTML(serviceCategory),
            serviceType: escapeHTML(serviceType),
            name: escapeHTML(name),
            email: email,
            phone: escapeHTML(phone),
            address: escapeHTML(address),
            postalCode: escapeHTML(postalCode),
            city: escapeHTML(city),
            date: escapeHTML(date),
            time: escapeHTML(time),
            comments: escapeHTML(comments || ''),
        };

        const files = [];
        logger.info(`POST /boeken - Valid submission from: ${sanitizedData.name} (${sanitizedData.email}).`);

        try {
            // Send confirmation email to customer first
            let customerEmailSent = false;
            try {
                const customerHtmlContent = getCompiledBookingCustomerTemplate()({
                    customerName: sanitizedData.name,
                    service: `${sanitizedData.serviceCategory} - ${sanitizedData.serviceType}`,
                    address: sanitizedData.address,
                    city: sanitizedData.city,
                    date: sanitizedData.date,
                    time: sanitizedData.time,
                });

                await sendTransactionalEmail({
                    to: [{ email: sanitizedData.email, name: sanitizedData.name }],
                    subject: 'Bevestiging van uw afspraak aanvraag',
                    htmlContent: customerHtmlContent,
                    sender: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' },
                    replyTo: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' },
                });
                customerEmailSent = true;
                logger.info(`POST /boeken - Customer confirmation email sent successfully to ${sanitizedData.email}`);
            } catch (customerEmailError) {
                logger.error(`POST /boeken - Error sending customer email: ${customerEmailError.message}`, { error: customerEmailError });
            }

            // Send notification email to admin/business
            let adminEmailSent = false;
            try {
                const adminHtmlContent = getCompiledBookingAdminTemplate()({
                    customerName: sanitizedData.name,
                    email: sanitizedData.email,
                    phone: sanitizedData.phone,
                    address: sanitizedData.address,
                    city: sanitizedData.city,
                    service: `${sanitizedData.serviceCategory} - ${sanitizedData.serviceType}`,
                    date: sanitizedData.date,
                    time: sanitizedData.time,
                    comments: sanitizedData.comments,
                });

                const adminEmail = process.env.CONTACT_EMAIL || 'info@klusbedrijfhenkoost.nl';
                logger.info(`POST /boeken - Attempting to send admin email to: ${adminEmail}`);

                await sendTransactionalEmail({
                    to: [{ email: adminEmail, name: 'Klusbedrijf Henk Oost' }],
                    subject: `Nieuwe boeking: ${sanitizedData.serviceType} voor ${sanitizedData.name}`,
                    htmlContent: adminHtmlContent,
                    sender: { name: 'Website Notificatie', email: 'info@klusbedrijfhenkoost.nl' },
                    replyTo: { name: sanitizedData.name, email: sanitizedData.email },
                });
                adminEmailSent = true;
                logger.info(`POST /boeken - Admin notification email sent successfully to ${adminEmail}`);
            } catch (adminEmailError) {
                logger.error(`POST /boeken - Error sending admin email: ${adminEmailError.message}`, { error: adminEmailError });
            }

            // Check if at least one email was sent successfully
            if (customerEmailSent || adminEmailSent) {
                logger.info(`POST /boeken - Email processing completed. Customer: ${customerEmailSent}, Admin: ${adminEmailSent}`);
                res.status(200).json({
                    success: true,
                    message: "Bedankt voor uw aanvraag! U ontvangt een bevestiging per e-mail. We nemen zo spoedig mogelijk contact met u op.",
                    redirectUrl: "/thank-you"
                });
            } else {
                // Both emails failed
                throw new Error('Both customer and admin emails failed to send');
            }

        } catch (emailError) {
            logger.error(`POST /boeken - Failed to send emails: ${emailError.message}`, { error: emailError });
            res.status(500).json({
                success: false,
                message: "Uw aanvraag is ontvangen, maar er is een fout opgetreden bij het verzenden van de bevestigingsmails. We nemen handmatig contact met u op."
            });
        } finally {
            for (const file of files) {
                try {
                    await fs.promises.unlink(file.path);
                    logger.info(`Successfully deleted temporary file: ${file.path}`);
                } catch (cleanupError) {
                    logger.error(`Failed to delete temporary file: ${file.path}`, { error: cleanupError });
                }
            }
        }

    } catch (error) {
        logger.error(`POST /boeken - Error processing submission: ${error.message}`, { error });
        if (error instanceof multer.MulterError) {
            return res.status(400).json({ success: false, message: `File upload error: ${error.message}` });
        }
        res.status(500).json({
            success: false,
            message: "Er is een onverwachte fout opgetreden bij het verwerken van uw aanvraag. Probeer het later opnieuw.",
        });
    }
};

const handleConversationalForm = async (req, res) => {
    const { service, timeframe, budget, name, email, phone } = req.body;

    if (!service || !timeframe || !budget || !name || !email || !phone) {
        return res.status(400).json({
            success: false,
            message: "Alle velden zijn verplicht."
        });
    }

    try {
        const sanitizedData = {
            service: escapeHTML(service),
            timeframe: escapeHTML(timeframe),
            budget: escapeHTML(budget),
            name: escapeHTML(name),
            email: email,
            phone: escapeHTML(phone),
        };

        const htmlContent = getCompiledConversationalTemplate()(sanitizedData);

        const emailOptions = {
            to: [{ email: process.env.CONTACT_EMAIL || 'info@klusbedrijfhenkoost.nl', name: 'Klusbedrijf Henk Oost' }],
            subject: `Nieuwe conversatieformulier inzending: ${sanitizedData.name}`,
            htmlContent: htmlContent,
            sender: { name: 'Website Conversatieformulier', email: 'info@klusbedrijfhenkoost.nl' },
            replyTo: { name: sanitizedData.name, email: sanitizedData.email }
        };

        // Log email configuration for debugging
        logger.info(`POST /api/contact-form - Attempting to send business email to: ${emailOptions.to[0].email}`);
        logger.info(`POST /api/contact-form - CONTACT_EMAIL env var: ${process.env.CONTACT_EMAIL || 'not set'}`);

        // Send email to business owner
        let businessEmailSent = false;
        try {
            await sendTransactionalEmail(emailOptions);
            businessEmailSent = true;
            logger.info(`POST /api/contact-form - Business email sent successfully to ${emailOptions.to[0].email}`);
        } catch (businessEmailError) {
            logger.error(`POST /api/contact-form - Error sending business email: ${businessEmailError.message}`, { error: businessEmailError });
        }

        // Send confirmation email to user
        let userEmailSent = false;
        try {
            const userHtmlContent = getCompiledContactConfirmationTemplate()({
                name: sanitizedData.name,
            });

            const userEmailOptions = {
                to: [{ email: sanitizedData.email, name: sanitizedData.name }],
                subject: 'Bevestiging van uw contactverzoek',
                htmlContent: userHtmlContent,
                sender: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' },
                replyTo: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' }
            };

            await sendTransactionalEmail(userEmailOptions);
            userEmailSent = true;
            logger.info(`POST /api/contact-form - User confirmation email sent successfully to ${sanitizedData.email}`);
        } catch (userEmailError) {
            logger.error(`POST /api/contact-form - Error sending user confirmation email: ${userEmailError.message}`, { error: userEmailError });
        }

        // Check if at least one email was sent successfully
        if (businessEmailSent || userEmailSent) {
            logger.info(`POST /api/contact-form - Email processing completed. Business: ${businessEmailSent}, User: ${userEmailSent}`);
            res.status(200).json({
                success: true,
                redirectUrl: "/thank-you"
            });
        } else {
            // Both emails failed
            throw new Error('Both business and user emails failed to send');
        }

    } catch (error) {
        logger.error(`POST /api/contact-form - Error processing submission: ${error.message}`, { error });
        res.status(500).json({
            success: false,
            message: "Er is een onverwachte fout opgetreden bij het verwerken van uw aanvraag."
        });
    }
};

const handleMultiStepQuote = async (req, res) => {
    try {
        const {
            service_clicked,
            job_type,
            timeline,
            street,
            city,
            description,
            name,
            phone,
            email
        } = req.body;

        // Basic validation
        if (!service_clicked || !job_type || !timeline || !street || !city || !name || !phone || !email) {
            return res.status(400).json({
                success: false,
                message: "Alle verplichte velden moeten worden ingevuld."
            });
        }

        // Sanitize data
        const sanitizedData = {
            service_clicked: escapeHTML(service_clicked),
            job_type: escapeHTML(job_type),
            timeline: escapeHTML(timeline),
            street: escapeHTML(street),
            city: escapeHTML(city),
            description: escapeHTML(description || 'Geen beschrijving gegeven'),
            name: escapeHTML(name),
            email: email,
            phone: escapeHTML(phone),
            currentYear: new Date().getFullYear()
        };

        // Prepare email content
        const htmlContent = getCompiledMultiStepQuoteTemplate()(sanitizedData);

        const emailOptions = {
            to: [{ email: process.env.CONTACT_EMAIL || 'info@klusbedrijfhenkoost.nl', name: 'Klusbedrijf Henk Oost' }],
            subject: `Nieuwe Offerte-aanvraag: ${sanitizedData.service_clicked}`,
            htmlContent: htmlContent,
            sender: { name: 'Website Offerte Formulier', email: 'info@klusbedrijfhenkoost.nl' },
            replyTo: { name: sanitizedData.name, email: sanitizedData.email }
        };

        // Log email configuration
        logger.info(`POST /api/multi-step-quote - Attempting to send business email to: ${emailOptions.to[0].email}`);

        // Send email to business
        let businessEmailSent = false;
        try {
            await sendTransactionalEmail(emailOptions);
            businessEmailSent = true;
            logger.info(`POST /api/multi-step-quote - Business email sent successfully to ${emailOptions.to[0].email}`);
        } catch (businessEmailError) {
            logger.error(`POST /api/multi-step-quote - Error sending business email: ${businessEmailError.message}`, { error: businessEmailError });
        }

        // Send confirmation email to customer
        let userEmailSent = false;
        try {
            const userHtmlContent = getCompiledContactConfirmationTemplate()({
                name: sanitizedData.name,
            });

            const userEmailOptions = {
                to: [{ email: sanitizedData.email, name: sanitizedData.name }],
                subject: 'Bevestiging van uw offerte-aanvraag',
                htmlContent: userHtmlContent,
                sender: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' },
                replyTo: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' }
            };

            await sendTransactionalEmail(userEmailOptions);
            userEmailSent = true;
            logger.info(`POST /api/multi-step-quote - User confirmation email sent successfully to ${sanitizedData.email}`);
        } catch (userEmailError) {
            logger.error(`POST /api/multi-step-quote - Error sending user confirmation email: ${userEmailError.message}`, { error: userEmailError });
        }

        // Check if at least one email was sent successfully
        if (businessEmailSent || userEmailSent) {
            logger.info(`POST /api/multi-step-quote - Email processing completed. Business: ${businessEmailSent}, User: ${userEmailSent}`);
            return res.status(200).json({
                success: true,
                message: "Uw offerte-aanvraag is succesvol verzonden. We nemen zo spoedig mogelijk contact met u op.",
                redirectUrl: "/thank-you"
            });
        } else {
            // Both emails failed
            throw new Error('Both business and user emails failed to send');
        }

    } catch (error) {
        logger.error(`POST /api/multi-step-quote - Error processing submission: ${error.message}`, { error });
        return res.status(500).json({
            success: false,
            message: "Er is een onverwachte fout opgetreden bij het verwerken van uw aanvraag. Probeer het later opnieuw."
        });
    }
};

const handleQuickQuote = async (req, res) => {
    try {
        const {
            service,
            name,
            phone,
            email,
            description,
            source
        } = req.body;

        // Basic validation
        if (!service || !name || !phone || !email) {
            return res.status(400).json({
                success: false,
                message: "Alle verplichte velden moeten worden ingevuld."
            });
        }

        // Sanitize data
        const sanitizedData = {
            service: escapeHTML(service),
            name: escapeHTML(name),
            email: email,
            phone: escapeHTML(phone),
            description: escapeHTML(description || 'Geen specifieke beschrijving gegeven'),
            source: escapeHTML(source || 'hero-quick-form'),
            currentYear: new Date().getFullYear()
        };

        // Create message for quick quote
        const message = `Snelle offerte aanvraag voor: ${sanitizedData.service}\n\nKlant: ${sanitizedData.name}\nTelefoon: ${sanitizedData.phone}\nE-mail: ${sanitizedData.email}\nBeschrijving: ${sanitizedData.description}\n\nBron: ${sanitizedData.source}`;

        // Prepare email content using existing contact template
        const htmlContent = getCompiledContactTemplate()({
            name: sanitizedData.name,
            email: sanitizedData.email,
            phone: sanitizedData.phone,
            message: message.replace(/\n/g, '<br>'),
            logoUrl: `${process.env.BASE_URL || 'https://klusbedrijfhenkoost.nl'}/images/logo.png`
        });

        const emailOptions = {
            to: [{ email: process.env.CONTACT_EMAIL || 'info@klusbedrijfhenkoost.nl', name: 'Klusbedrijf Henk Oost' }],
            subject: `URGENT: Snelle Offerte - ${sanitizedData.service} | ${sanitizedData.name}`,
            htmlContent: htmlContent,
            sender: { name: 'Website Quick Quote', email: 'info@klusbedrijfhenkoost.nl' },
            replyTo: { name: sanitizedData.name, email: sanitizedData.email }
        };

        // Log email configuration
        logger.info(`POST /api/quick-quote - Attempting to send business email to: ${emailOptions.to[0].email}`);

        // Send email to business
        let businessEmailSent = false;
        try {
            await sendTransactionalEmail(emailOptions);
            businessEmailSent = true;
            logger.info(`POST /api/quick-quote - Business email sent successfully to ${emailOptions.to[0].email}`);
        } catch (businessEmailError) {
            logger.error(`POST /api/quick-quote - Error sending business email: ${businessEmailError.message}`, { error: businessEmailError });
        }

        // Send confirmation email to customer
        let userEmailSent = false;
        try {
            const userHtmlContent = getCompiledContactConfirmationTemplate()({
                name: sanitizedData.name,
            });

            const userEmailOptions = {
                to: [{ email: sanitizedData.email, name: sanitizedData.name }],
                subject: 'Bevestiging van uw snelle offerte-aanvraag',
                htmlContent: userHtmlContent,
                sender: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' },
                replyTo: { name: 'Klusbedrijf Henk Oost', email: 'info@klusbedrijfhenkoost.nl' }
            };

            await sendTransactionalEmail(userEmailOptions);
            userEmailSent = true;
            logger.info(`POST /api/quick-quote - User confirmation email sent successfully to ${sanitizedData.email}`);
        } catch (userEmailError) {
            logger.error(`POST /api/quick-quote - Error sending user confirmation email: ${userEmailError.message}`, { error: userEmailError });
        }

        // Check if at least one email was sent successfully
        if (businessEmailSent || userEmailSent) {
            logger.info(`POST /api/quick-quote - Email processing completed. Business: ${businessEmailSent}, User: ${userEmailSent}`);
            return res.status(200).json({
                success: true,
                message: "Uw snelle offerte-aanvraag is succesvol verzonden. We nemen zo spoedig mogelijk contact met u op.",
                redirectUrl: "/thank-you"
            });
        } else {
            // Both emails failed
            throw new Error('Both business and user emails failed to send');
        }

    } catch (error) {
        logger.error(`POST /api/quick-quote - Error processing submission: ${error.message}`, { error });
        return res.status(500).json({
            success: false,
            message: "Er is een onverwachte fout opgetreden bij het verwerken van uw aanvraag. Probeer het later opnieuw."
        });
    }
};

module.exports = {
    handleContactForm,
    handleBookingForm,
    upload,
    handleConversationalForm,
    handleMultiStepQuote,
    handleQuickQuote,
};