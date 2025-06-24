const fs = require('fs');
const path = require('path');
const { generateBaseSeoData, generateBreadcrumbSchema, generateFaqSchema, generateServiceSchema, generateArticleSchema, generateHowToSchema, generateJsonLdScript } = require('../utils/seoUtils');
const { pageData: pageDataConfig, faqData } = require('../config');
const { servicesBySlug, keywordLinkMap, sortedKeywords } = require('../config/data');
const locationsData = require('../config/page-data/locations');

// Add this helper function for shuffling arrays (Fisher-Yates algorithm)
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

const getServicePage = (req, res) => {
    const pageConfigKey = req.params.page;
    const pageConfig = pageDataConfig[pageConfigKey];

    if (!pageConfig) {
        console.error(`Service page configuration not found for key: ${pageConfigKey}`);
        return res.status(404).render('404', {
            layout: 'main',
            pageTitle: '404 - Pagina Niet Gevonden',
            metaDescription: 'De opgevraagde pagina kon niet worden gevonden.'
        });
    }

    const pageFaqs = faqData[pageConfig.faqKey] || [];
    const seoData = generateBaseSeoData(pageConfig, req);

    const breadcrumbsData = [
        { label: "Home", url: "/" },
        { label: "Diensten", url: "/diensten" },
        { label: pageConfig.serviceName },
    ];

    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
    const faqSchema = generateFaqSchema(pageFaqs);
    const serviceSchema = generateServiceSchema({
        serviceType: pageConfig.serviceName,
        description: pageConfig.serviceDescription,
        pageUrl: pageConfig.canonicalPath,
        image: pageConfig.ogImage ? { path: pageConfig.ogImage } : null,
    });

    seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, serviceSchema, faqSchema]);
    const viewData = {
        ...seoData,
        canonicalPath: pageConfig.canonicalPath,
        breadcrumbs: breadcrumbsData,
        faqs: pageFaqs,
        keywordLinkMap,
        sortedKeywords,
    };

    // Correctly determine the view name from the canonical path
    const pathParts = pageConfig.canonicalPath.split('/').filter(part => part);
    const viewFile = pathParts[pathParts.length - 1];
    const viewName = `diensten/${viewFile}`;

    res.render(viewName, viewData);
};

const getKlusPage = (req, res, next) => {
    const slug = req.params.slug;
    const pageData = pageDataConfig.klus_pages[slug];

    if (!pageData) {
        return res.status(404).render('404', {
            layout: 'main',
            pageTitle: '404 - Pagina Niet Gevonden',
            metaDescription: 'De opgevraagde pagina kon niet worden gevonden.'
        });
    }
    let relatedServicesData = [];
    const numberOfRelatedServices = 3;

    if (pageData.category) {
        const servicesInCategory = Object.keys(pageDataConfig.klus_pages).filter(key =>
            pageDataConfig.klus_pages[key].category === pageData.category && key !== slug
        );

        let selectedSlugs = [...servicesInCategory];

        if (selectedSlugs.length < numberOfRelatedServices) {
            const servicesFromOtherCategories = Object.keys(pageDataConfig.klus_pages).filter(key =>
                pageDataConfig.klus_pages[key].category !== pageData.category && key !== slug
            );
            shuffleArray(servicesFromOtherCategories);
            const additionalServices = servicesFromOtherCategories.slice(0, numberOfRelatedServices - selectedSlugs.length);
            selectedSlugs = [...selectedSlugs, ...additionalServices];
        }

        shuffleArray(selectedSlugs);
        const finalSlugs = selectedSlugs.slice(0, numberOfRelatedServices);

        relatedServicesData = finalSlugs.map(relatedSlug => {
            const relatedService = pageDataConfig.klus_pages[relatedSlug];
            return {
                url: relatedService.canonicalPath,
                icon: (relatedService.hero && relatedService.hero.highlights && relatedService.hero.highlights[0].icon) || 'fas fa-tools',
                title: relatedService.serviceName,
                description: relatedService.cardDescription,
                price: relatedService.price,
                pricePrefix: relatedService.pricePrefix
            };
        });
    } else {
        const allOtherServices = Object.keys(pageDataConfig.klus_pages).filter(key => key !== slug);
        shuffleArray(allOtherServices);
        const randomSlugs = allOtherServices.slice(0, numberOfRelatedServices);

        relatedServicesData = randomSlugs.map(relatedSlug => {
            const relatedService = pageDataConfig.klus_pages[relatedSlug];
            return {
                url: relatedService.canonicalPath,
                icon: (relatedService.hero && relatedService.hero.highlights && relatedService.hero.highlights[0].icon) || 'fas fa-tools',
                title: relatedService.serviceName,
                description: relatedService.cardDescription,
                price: relatedService.price,
                pricePrefix: relatedService.pricePrefix
            };
        });
    }

    const seoData = generateBaseSeoData(pageData);

    const breadcrumbsData = [
        { label: "Home", url: "/" },
        { label: "Diensten", url: "/diensten" },
        { label: pageData.serviceName },
    ];
    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
    const faqSchema = (pageData.faq && Array.isArray(pageData.faq)) ? generateFaqSchema(pageData.faq) : null;

    const serviceSchema = generateServiceSchema({
        serviceType: pageData.serviceName,
        description: pageData.metaDescription,
        price: pageData.price,
        pageUrl: pageData.canonicalPath,
        image: pageData.image,
    });

    const articleSchema = pageData.mainContent ? generateArticleSchema(pageData) : null;
    const howToSchema = pageData.howTo ? generateHowToSchema(pageData) : null;

    const allSchemas = [breadcrumbSchema, serviceSchema, faqSchema, articleSchema, howToSchema].filter(Boolean);
    seoData.jsonLdSchema = generateJsonLdScript(allSchemas);
    const viewData = {
        ...seoData,
        canonicalPath: pageData.canonicalPath,
        pageData: {
            ...pageData,
            isServicePage: true,
            relatedServices: relatedServicesData
        },
        breadcrumbs: breadcrumbsData,
        keywordLinkMap,
        sortedKeywords,
    };

    res.render('klus/service-page', viewData);
};

const getHyperlocalKlusPage = (req, res, next) => {
    const { serviceSlug, locationSlug } = req.params;
    const serviceData = servicesBySlug[serviceSlug];
    const locationData = locationsData[locationSlug];

    if (serviceData && locationData) {
        const contentPath = path.join(__dirname, '..', 'config', 'page-data', 'klus-content', `${serviceSlug}.js`);
        if (fs.existsSync(contentPath)) {
            try {
                const locationSpecificContent = require(contentPath);
                if (locationSpecificContent[locationSlug]) {
                    Object.assign(serviceData, locationSpecificContent[locationSlug]);
                }
            } catch (e) {
                console.error(`Error loading location-specific content for ${serviceSlug}:`, e);
            }
        }

        const pageTitle = `${serviceData.serviceName} in ${locationData.plaats} | Klusbedrijf Henk Oost`;
        const metaDescription = `Vakkundige ${serviceData.serviceName} in ${locationData.plaats} nodig? Klusbedrijf Henk Oost levert topkwaliteit en service. Vraag vandaag nog een offerte aan!`;
        const seoData = generateBaseSeoData({
            pageTitle,
            metaDescription,
            canonicalPath: `/klus/${serviceSlug}/${locationSlug}`,
            ogImage: serviceData.image?.path || pageDataConfig.businessData.logo,
        });

        const breadcrumbsData = [
            { label: "Home", url: "/" },
            { label: "Diensten", url: "/diensten" },
            { label: serviceData.serviceName, url: `/klus/${serviceSlug}` },
            { label: locationData.plaats },
        ];

        const hyperLocalBreadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

        const hyperLocalServiceSchema = generateServiceSchema({
            serviceType: `${serviceData.serviceName} in ${locationData.plaats}`,
            description: metaDescription,
            price: serviceData.price,
            pageUrl: `/klus/${serviceSlug}/${locationSlug}`,
            image: serviceData.image,
        });

        const hyperLocalFaqSchema = (serviceData.faq && Array.isArray(serviceData.faq)) ? generateFaqSchema(serviceData.faq) : null;

        const allHyperLocalSchemas = [hyperLocalBreadcrumbSchema, hyperLocalServiceSchema, hyperLocalFaqSchema].filter(Boolean);
        seoData.jsonLdSchema = generateJsonLdScript(allHyperLocalSchemas);

        let stylesheetPath;
        if (process.env.NODE_ENV === 'production') {
            const manifest = req.app.locals.manifest;
            stylesheetPath = manifest['main.css'];
        } else {
            stylesheetPath = '/css/main.css';
        }

        const context = {
            ...seoData,
            pageData: {
                ...serviceData,
                serviceName: `${serviceData.serviceName} in ${locationData.plaats}`,
            },
            locationData,
            breadcrumbs: breadcrumbsData,
            layout: false,
            stylesheetPath,
            keywordLinkMap,
            sortedKeywords,
        };

        res.render('locaties/klus-landing-page', context);
    } else {
        next();
    }
};

module.exports = {
    getServicePage,
    getKlusPage,
    getHyperlocalKlusPage,
};