const { generateBaseSeoData, generateFaqSchema, generateBusinessSchema, generateBreadcrumbSchema, generateServiceSchema, generateOrganizationSchema, generateJsonLdScript, generateArticleSchema, generateHowToSchema } = require('../utils/seoUtils');
const { pageData: pageDataConfig, faqData } = require('../config');
const { keywordLinkMap, sortedKeywords } = require('../config/data');
const locationsData = require('../config/page-data/locations');

const getHomePage = (req, res) => {
    const homeFaqs = faqData.home || [];

    const dienstenKeys = [
        'houtenKozijnenPlaatsenRenoveren',
        'tuinHoutwerkOpMaat',
        'interieurMontageEnAfwerking',
        'deurenEnPuienOpMaat',
        'maatwerkTimmerwerkDenHelder',
        'onderhoudEnReparatieHoutwerk',
        'kunststofKozijnenDenHelder',
        'woningaanpassingenDenHelder'
    ];

    const mainServices = dienstenKeys.map(key => {
        const service = pageDataConfig[key];
        return {
            title: service.serviceName,
            description: service.serviceDescription,
            url: service.canonicalPath,
            imageUrl: service.ogImage || '/images/other.png',
            icon: 'fa-solid fa-toolbox'
        };
    });

    const klusServices = Object.values(pageDataConfig.klus_pages).map(service => {
        return {
            title: service.serviceName,
            description: service.metaDescription,
            url: service.canonicalPath,
            imageUrl: service.image ? service.image.path : '/images/other.png',
            icon: 'fa-solid fa-wrench'
        };
    });

    const allServices = [...mainServices, ...klusServices];

    // Top locations for homepage
    const topLocations = [
        { name: 'Den Helder', slug: 'den-helder', description: 'Hoofdvestiging' },
        { name: 'Alkmaar', slug: 'alkmaar', description: 'Kaasstad' },
        { name: 'Schagen', slug: 'schagen', description: 'Centrum' },
        { name: 'Julianadorp', slug: 'julianadorp', description: 'Badplaats' },
        { name: 'Bergen', slug: 'bergen', description: 'Bos & Zee' }
    ];

    const businessSchema = generateBusinessSchema(pageDataConfig.businessData);
    const faqSchema = generateFaqSchema(homeFaqs);

    const homePageData = pageDataConfig.home;
    const seoData = generateBaseSeoData({
        pageTitle: homePageData.pageTitle,
        metaDescription: homePageData.metaDescription,
        canonicalPath: homePageData.canonicalPath,
        ogTitle: homePageData.ogTitle,
        ogDescription: homePageData.ogDescription,
        ogImage: homePageData.ogImage,
        ogImageDimensions: homePageData.ogImageDimensions,
        metaKeywords: homePageData.metaKeywords,
    }, req);

    seoData.jsonLdSchema = generateJsonLdScript([businessSchema, faqSchema]);
    seoData.faqs = homeFaqs;
    seoData.allServices = allServices;
    seoData.topLocations = topLocations;
    seoData.showLoadMoreButton = allServices.length > 4;
    seoData.canonicalPath = "/";
    seoData.keywordLinkMap = keywordLinkMap;
    seoData.sortedKeywords = sortedKeywords;

    res.render("index", seoData);
};

const getDienstenPage = (req, res) => {
    const { BASE_URL } = require('../utils/seoUtils');

    const breadcrumbsData = [
        { label: "Home", url: "/" },
        { label: "Diensten" },
    ];

    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

    const serviceKeys = [
        'houtenKozijnenPlaatsenRenoveren',
        'kunststofKozijnenDenHelder',
        'deurenEnPuienOpMaat',
        'maatwerkTimmerwerkDenHelder',
        'onderhoudEnReparatieHoutwerk',
        'tuinHoutwerkOpMaat',
        'interieurMontageEnAfwerking',
        'woningaanpassingenDenHelder'
    ];

    const serviceItems = serviceKeys.map(key => {
        const service = pageDataConfig[key];
        return {
            name: service.serviceName,
            urlPath: service.canonicalPath,
            description: service.serviceDescription || service.metaDescription
        };
    });

    const servicesItemListSchema = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Diensten van Klusbedrijf Henk Oost",
        description: "Overzicht van timmerwerk en renovatie diensten aangeboden door Klusbedrijf Henk Oost.",
        itemListElement: serviceItems.map((service, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
                "@type": "Service",
                "@id": `${BASE_URL}${service.urlPath}`,
                name: service.name,
                description: service.description,
                url: `${BASE_URL}${service.urlPath}`,
                provider: {
                    "@type": "HomeAndConstructionBusiness",
                    "@id": `${BASE_URL}/#organization`
                }
            }
        }))
    };

    const dienstenPageData = pageDataConfig.diensten;
    const seoData = generateBaseSeoData({
        pageTitle: dienstenPageData.pageTitle,
        metaDescription: dienstenPageData.metaDescription,
        canonicalPath: dienstenPageData.canonicalPath,
        ogTitle: dienstenPageData.ogTitle,
        ogDescription: dienstenPageData.ogDescription,
        ogImage: dienstenPageData.ogImage,
        ogImageDimensions: dienstenPageData.ogImageDimensions,
        metaKeywords: dienstenPageData.metaKeywords,
    }, req);

    seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, servicesItemListSchema]);
    seoData.breadcrumbs = breadcrumbsData;
    seoData.canonicalPath = "/diensten";
    seoData.keywordLinkMap = keywordLinkMap;
    seoData.sortedKeywords = sortedKeywords;

    res.render("diensten", seoData);
};

const getAboutPage = (req, res) => {
    const pageConfig = pageDataConfig.overOns;
    const pagePath = pageConfig.canonicalPath;

    const breadcrumbsData = [
        { label: "Home", url: "/" },
        { label: "Over mij" },
    ];

    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
    const organizationSchema = generateOrganizationSchema(pageConfig.metaDescription, pagePath);

    const seoData = generateBaseSeoData({
        pageTitle: pageConfig.pageTitle,
        metaDescription: pageConfig.metaDescription,
        canonicalPath: pagePath,
        ogTitle: pageConfig.ogTitle,
        ogDescription: pageConfig.ogDescription,
        ogImage: pageConfig.ogImage,
        ogImageDimensions: pageConfig.ogImageDimensions,
        twitterCard: pageConfig.twitterCard,
        metaKeywords: pageConfig.metaKeywords,
    }, req);

    seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema, organizationSchema]);
    seoData.breadcrumbs = breadcrumbsData;
    seoData.canonicalPath = pageConfig.canonicalPath;
    seoData.keywordLinkMap = keywordLinkMap;
    seoData.sortedKeywords = sortedKeywords;

    res.render("over-mij", seoData);
};

const getContactPage = (req, res) => {
    const pageConfig = pageDataConfig.contact;
    const pagePath = pageConfig.canonicalPath;

    const breadcrumbsData = [
        { label: "Home", url: "/" },
        { label: "Contact" },
    ];

    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);
    const businessSchema = generateBusinessSchema(pageDataConfig.businessData);

    const seoData = generateBaseSeoData({
        pageTitle: pageConfig.pageTitle,
        metaDescription: pageConfig.metaDescription,
        canonicalPath: pagePath,
        ogTitle: pageConfig.ogTitle,
        ogDescription: pageConfig.ogDescription,
        ogImage: pageConfig.ogImage,
        ogImageDimensions: pageConfig.ogImageDimensions,
        twitterCard: pageConfig.twitterCard,
        metaKeywords: pageConfig.metaKeywords,
    }, req);

    seoData.jsonLdSchema = generateJsonLdScript([businessSchema, breadcrumbSchema]);
    seoData.breadcrumbs = breadcrumbsData;
    seoData.layout = "main";
    seoData.keywordLinkMap = keywordLinkMap;
    seoData.sortedKeywords = sortedKeywords;

    if (req.query.message === 'error') {
        switch (req.query.reason) {
            case 'missing_fields':
                seoData.errorMessage = "Vul alstublieft alle verplichte velden in (naam, e-mail en bericht).";
                break;
            case 'email_sending_failed':
                seoData.errorMessage = "Er was een probleem bij het verzenden van uw bericht. Probeer het later opnieuw of neem direct contact op via telefoon.";
                break;
            case 'processing_failed':
            default:
                seoData.errorMessage = "Er is iets misgegaan bij het verwerken van uw bericht. Probeer het later opnieuw.";
                break;
        }
    }

    seoData.formData = req.query.formData ? JSON.parse(decodeURIComponent(req.query.formData)) : {};

    res.render("contact", seoData);
};

const getOfferteAanvragenPage = (req, res) => {
    const pageConfig = pageDataConfig.offerteAanvragen;
    const pagePath = pageConfig.canonicalPath;

    const breadcrumbsData = [
        { label: "Home", url: "/" },
        { label: "Offerte Aanvragen" },
    ];

    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

    const seoData = generateBaseSeoData({
        pageTitle: pageConfig.pageTitle,
        metaDescription: pageConfig.metaDescription,
        canonicalPath: pagePath,
        ogTitle: pageConfig.ogTitle,
        ogDescription: pageConfig.ogDescription,
        ogImage: pageConfig.ogImage,
        ogImageDimensions: pageConfig.ogImageDimensions,
        twitterCard: pageConfig.twitterCard,
        metaKeywords: pageConfig.metaKeywords,
    }, req);

    seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
    seoData.breadcrumbs = breadcrumbsData;
    seoData.layout = "main";
    seoData.keywordLinkMap = keywordLinkMap;
    seoData.sortedKeywords = sortedKeywords;

    res.render("offerte-aanvragen", seoData);
};

const getWerkgebiedPage = (req, res) => {
    const pageConfig = pageDataConfig.werkgebied;
    const pagePath = pageConfig.canonicalPath;

    const breadcrumbsData = [
        { label: "Home", url: "/" },
        { label: "Werkgebied" },
    ];

    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

    const seoData = generateBaseSeoData({
        pageTitle: pageConfig.pageTitle,
        metaDescription: pageConfig.metaDescription,
        canonicalPath: pagePath,
        ogTitle: pageConfig.ogTitle,
        ogDescription: pageConfig.ogDescription,
        ogImage: pageConfig.ogImage,
        ogImageDimensions: pageConfig.ogImageDimensions,
        metaKeywords: pageConfig.metaKeywords,
    }, req);

    seoData.jsonLdSchema = generateJsonLdScript([breadcrumbSchema]);
    seoData.breadcrumbs = breadcrumbsData;
    seoData.keywordLinkMap = keywordLinkMap;
    seoData.sortedKeywords = sortedKeywords;

    res.render("werkgebied", seoData);
};

const getPrivacybeleidPage = (req, res) => {
    const pageConfig = pageDataConfig.privacybeleid;
    const seoData = generateBaseSeoData({
        pageTitle: pageConfig.pageTitle,
        metaDescription: pageConfig.metaDescription,
        canonicalPath: '/privacybeleid'
    }, req);
    seoData.keywordLinkMap = keywordLinkMap;
    seoData.sortedKeywords = sortedKeywords;
    res.render("privacybeleid", seoData);
};

const getAlgemeneVoorwaardenPage = (req, res) => {
    const pageConfig = pageDataConfig.algemeneVoorwaarden;
    const seoData = generateBaseSeoData({
        pageTitle: pageConfig.pageTitle,
        metaDescription: pageConfig.metaDescription,
        canonicalPath: '/algemene-voorwaarden'
    }, req);
    seoData.keywordLinkMap = keywordLinkMap;
    seoData.sortedKeywords = sortedKeywords;
    res.render("algemene-voorwaarden", seoData);
};

const getCookieBeleidPage = (req, res) => {
    const pageConfig = pageDataConfig.cookieBeleid;
    const seoData = generateBaseSeoData({
        pageTitle: pageConfig.pageTitle,
        metaDescription: pageConfig.metaDescription,
        canonicalPath: '/cookie-beleid'
    }, req);
    seoData.keywordLinkMap = keywordLinkMap;
    seoData.sortedKeywords = sortedKeywords;
    res.render("cookie-beleid", seoData);
};

const getThankYouPage = (req, res) => {
    res.render("thank-you", {
        layout: "main",
        pageTitle: "Bericht Ontvangen - Klusbedrijf Henk Oost",
        metaDescription: "Bedankt voor uw bericht aan Klusbedrijf Henk Oost. We nemen zo spoedig mogelijk contact met u op.",
        metaKeywords: "bedankt, bericht ontvangen, contact, bevestiging, Henk Oost",
    });
};

const getProjectenPage = (req, res) => {
    res.redirect("/");
};

const getKleineKlussenDenHelderPage = (req, res) => {
    const klussen = Object.entries(pageDataConfig.klus_pages).map(([slug, klusData]) => ({ ...klusData, slug }));
    const pageConfig = pageDataConfig.kleineKlussen;

    const klussenByCategory = klussen.reduce((acc, klus) => {
        const category = klus.category || "Overig";
        if (!acc[category]) {
            acc[category] = [];
        }
        acc[category].push(klus);
        return acc;
    }, {});

    const categories = Object.keys(klussenByCategory).map(category => {
        return {
            name: category,
            klussen: klussenByCategory[category]
        };
    });

    const seoData = generateBaseSeoData(pageConfig, req);

    const breadcrumbsData = [
        { label: "Home", url: "/" },
        { label: "Kleine Klussen Den Helder" },
    ];

    const kleineKlussenBreadcrumbSchema = generateBreadcrumbSchema(breadcrumbsData);

    const kleineKlussenItemListSchema = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "Diensten voor Kleine Klussen",
        "description": "Een overzicht van kleine klussen en diensten aangeboden door Klusbedrijf Henk Oost in Den Helder.",
        "itemListElement": klussen.map((klus, index) => {
            const service = {
                "@type": "Service",
                "name": klus.serviceName,
                "description": klus.metaDescription,
                "url": `https://klusbedrijfhenkoost.nl${klus.canonicalPath}`,
                "provider": {
                    "@type": "HomeAndConstructionBusiness",
                    "name": "Klusbedrijf Henk Oost"
                }
            };
            if (klus.price) {
                service.offers = {
                    "@type": "Offer",
                    "price": klus.price,
                    "priceCurrency": "EUR"
                };
            }
            return {
                "@type": "ListItem",
                "position": index + 1,
                "item": service
            };
        })
    };

    const kleineKlussenFaqSchema = generateFaqSchema([
        {
            question: "Wat kost een klusjesman voor kleine klussen in Den Helder?",
            answer: "Voor veelvoorkomende kleine klussen hanteer ik vaste, transparante prijzen. Zo weet u vooraf precies waar u aan toe bent, zonder verrassingen. Voor maatwerk of grotere projecten maak ik graag een vrijblijvende offerte."
        },
        {
            question: "Rekent u voorrijkosten in Den Helder en omgeving?",
            answer: "Nee, voor klussen binnen Den Helder, Julianadorp en directe omgeving reken ik geen voorrijkosten. Wel zo eerlijk."
        },
        {
            question: "Hoe snel kunt u een kleine klus uitvoeren?",
            answer: "Ik streef ernaar om kleine klussen zo snel mogelijk in te plannen. Vaak kan dit al binnen enkele dagen. Neem contact op om de actuele beschikbaarheid te bespreken."
        },
        {
            question: "Krijg ik garantie op het uitgevoerde werk?",
            answer: "Absoluut. Ik sta voor de kwaliteit van mijn werk. U krijgt standaard garantie op alle uitgevoerde klussen, zodat u verzekerd bent van een duurzaam en vakkundig resultaat."
        }
    ]);
    seoData.jsonLdSchema = generateJsonLdScript([kleineKlussenBreadcrumbSchema, kleineKlussenItemListSchema, kleineKlussenFaqSchema]);
    res.render("kleine-klussen-den-helder", {
        ...seoData,
        ogImage: '/images/logo.png',
        pageIdentifier: "page-kleine-klussen-overview",
        categories: categories,
        breadcrumbs: breadcrumbsData,
        pageData: {
            processStepsKleineKlussen: pageDataConfig.processStepsKleineKlussen
        },
        keywordLinkMap,
        sortedKeywords,
    });
};

const getLocationHubPage = (req, res) => {
    const { locationSlug } = req.params;

    // Get location data
    const locationData = locationsData[locationSlug];
    if (!locationData) {
        return res.status(404).render('404');
    }

    // Get all services available for this location
    const mainServices = [
        'houtenKozijnenPlaatsenRenoveren',
        'tuinHoutwerkOpMaat',
        'interieurMontageEnAfwerking',
        'deurenEnPuienOpMaat',
        'maatwerkTimmerwerkDenHelder',
        'onderhoudEnReparatieHoutwerk'
    ];

    const klusServices = Object.keys(pageDataConfig.klus_pages);

    // Build service links for this location
    const availableServices = [];

    // Add main services
    mainServices.forEach(serviceKey => {
        const service = pageDataConfig[serviceKey];
        if (service) {
            availableServices.push({
                title: service.serviceName.replace('Den Helder', locationData.plaats),
                description: service.serviceDescription,
                url: service.canonicalPath,
                type: 'main'
            });
        }
    });

    // Add klus services that have location-specific content
    klusServices.forEach(serviceSlug => {
        const service = pageDataConfig.klus_pages[serviceSlug];
        if (service && service.canonicalPath) {
            // Check if this service has location-specific content
            const locationUrl = `/klus/${serviceSlug}/${locationSlug}`;
            availableServices.push({
                title: service.serviceName.replace('Den Helder', locationData.plaats),
                description: service.metaDescription,
                url: locationUrl,
                type: 'klus'
            });
        }
    });

    const seoData = generateBaseSeoData({
        pageTitle: `Alle Diensten in ${locationData.plaats} | Klusbedrijf Henk Oost`,
        metaDescription: `Ontdek alle diensten van Klusbedrijf Henk Oost in ${locationData.plaats}. Van timmerwerk tot kleine klussen - uw lokale vakman voor alle klussen.`,
        canonicalPath: `/locaties/${locationSlug}`,
        ogTitle: `Klusbedrijf Henk Oost - Alle Diensten in ${locationData.plaats}`
    });

    const breadcrumbs = [
        { label: 'Home', url: '/' },
        { label: 'Locaties', url: '/werkgebied' },
        { label: locationData.plaats }
    ];

    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbs);
    const businessSchema = generateBusinessSchema();

    const schemas = [businessSchema, breadcrumbSchema];
    const jsonLdScript = generateJsonLdScript(schemas);

    res.render('locaties/location-hub', {
        seoData,
        locationData,
        availableServices,
        breadcrumbs,
        jsonLdScript
    });
};

const getHtmlSitemapPage = (req, res) => {
    // Get all locations
    const allLocations = Object.keys(locationsData).map(slug => ({
        slug,
        name: locationsData[slug].plaats,
        url: `/locaties/${slug}`
    }));

    // Get all main services
    const mainServices = [
        'houtenKozijnenPlaatsenRenoveren',
        'tuinHoutwerkOpMaat',
        'interieurMontageEnAfwerking',
        'deurenEnPuienOpMaat',
        'maatwerkTimmerwerkDenHelder',
        'onderhoudEnReparatieHoutwerk'
    ].map(serviceKey => {
        const service = pageDataConfig[serviceKey];
        return {
            name: service.serviceName,
            url: service.canonicalPath,
            slug: service.slug
        };
    });

    // Get all klus services
    const klusServices = Object.keys(pageDataConfig.klus_pages).map(serviceSlug => {
        const service = pageDataConfig.klus_pages[serviceSlug];
        return {
            name: service.serviceName,
            url: service.canonicalPath,
            slug: serviceSlug
        };
    });

    // Generate all service-location combinations
    const serviceLocationCombinations = [];

    klusServices.forEach(service => {
        allLocations.forEach(location => {
            serviceLocationCombinations.push({
                serviceName: service.name.replace('Den Helder', location.name),
                locationName: location.name,
                url: `/klus/${service.slug}/${location.slug}`,
                serviceSlug: service.slug,
                locationSlug: location.slug
            });
        });
    });

    const seoData = generateBaseSeoData({
        pageTitle: 'Alle Locaties en Diensten | Klusbedrijf Henk Oost',
        metaDescription: 'Overzicht van alle diensten van Klusbedrijf Henk Oost per locatie in Noord-Holland. Van Den Helder tot Alkmaar - uw lokale timmerman.',
        canonicalPath: '/alle-locaties-en-diensten'
    });

    const breadcrumbs = [
        { label: 'Home', url: '/' },
        { label: 'Alle Locaties en Diensten' }
    ];

    const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbs);
    const businessSchema = generateBusinessSchema();

    const schemas = [businessSchema, breadcrumbSchema];
    const jsonLdScript = generateJsonLdScript(schemas);

    res.render('sitemap', {
        seoData,
        allLocations,
        mainServices,
        klusServices,
        serviceLocationCombinations,
        breadcrumbs,
        jsonLdScript
    });
};

const getPMaxLandingPage = (req, res) => {
    const allServices = Object.values(pageDataConfig).filter(item => item.serviceName && item.canonicalPath);
    const klusServices = Object.values(pageDataConfig.klus_pages).map(service => ({
        ...service,
        serviceName: service.serviceName,
        cardDescription: service.metaDescription,
        ogImage: service.image ? service.image.path : '/images/other.png',
        canonicalPath: service.canonicalPath
    }));

    const combinedServices = [...allServices, ...klusServices];

    const seoData = generateBaseSeoData({
        pageTitle: "Al uw klussen en timmerwerk | Klusbedrijf Henk Oost",
        metaDescription: "Ontdek het complete aanbod van Klusbedrijf Henk Oost. Van timmerwerk tot kleine klussen, wij staan voor u klaar.",
        canonicalPath: "/alle-diensten",
        ogTitle: "Klusbedrijf Henk Oost - Al uw klussen en timmerwerk",
        ogDescription: "Ontdek het complete aanbod van Klusbedrijf Henk Oost. Van timmerwerk tot kleine klussen, wij staan voor u klaar.",
        ogImage: "/images/logo.png",
        noindex: true
    }, req);

    const faqDataPMax = [
        {
            question: "Welke diensten biedt Klusbedrijf Henk Oost aan?",
            answer: "Klusbedrijf Henk Oost biedt een breed scala aan diensten, waaronder het plaatsen en renoveren van houten kozijnen, maatwerk timmerwerk, interieurmontage, deuren en schuifpuien op maat, onderhoud en reparatie van houtwerk, en diverse kleine klussen."
        },
        {
            question: "Werkt Klusbedrijf Henk Oost ook buiten Den Helder?",
            answer: "Ja, Klusbedrijf Henk Oost is voornamelijk actief in Den Helder en omgeving, maar voor grotere projecten of specifieke aanvragen kunnen we ook daarbuiten werken. Neem contact op voor de mogelijkheden."
        },
        {
            question: "Hoe kan ik een offerte aanvragen?",
            answer: "U kunt eenvoudig een offerte aanvragen via het contactformulier op onze website, door ons te bellen, of een e-mail te sturen. We bespreken graag uw project en maken een vrijblijvende prijsopgave."
        }
    ];

    seoData.faqData = faqDataPMax;
    seoData.services = combinedServices;
    seoData.isPMaxPage = true;

    res.render("pmax-landing-page", seoData);
};

module.exports = {
    getHomePage,
    getDienstenPage,
    getAboutPage,
    getContactPage,
    getOfferteAanvragenPage,
    getWerkgebiedPage,
    getPrivacybeleidPage,
    getAlgemeneVoorwaardenPage,
    getCookieBeleidPage,
    getThankYouPage,
    getProjectenPage,
    getKleineKlussenDenHelderPage,
    getLocationHubPage,
    getHtmlSitemapPage,
    getPMaxLandingPage
};