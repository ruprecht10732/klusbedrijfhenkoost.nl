const pageDataConfig = require('./pageData');
const servicesData = require('./page-data/services');

// Create a unified map of all services, keyed by their URL slug for efficient routing.
const servicesBySlug = {};

// Process primary services from services.js
Object.values(servicesData).forEach(service => {
    if (service && service.slug) {
        servicesBySlug[service.slug] = service;
    }
});

// Process klus_pages (small jobs) from pageData.js
if (pageDataConfig.klus_pages) {
    Object.entries(pageDataConfig.klus_pages).forEach(([slug, service]) => {
        if (service) {
            servicesBySlug[slug] = service;
        }
    });
}

// Build the keyword-to-URL map from pageData configuration
const keywordLinkMap = {};
const allServicePages = { ...pageDataConfig.klus_pages, ...pageDataConfig };

// Generate the keyword map at server startup for optimal performance
for (const key in allServicePages) {
    const page = allServicePages[key];
    if (page && page.serviceName && page.canonicalPath) {
        const serviceNameLower = page.serviceName.toLowerCase();
        keywordLinkMap[serviceNameLower] = page.canonicalPath;

        // Add common variations by removing "laten" and "per uur"
        let variation = serviceNameLower.replace(' laten', '').trim();
        if (variation !== serviceNameLower && variation.length > 0) {
            keywordLinkMap[variation] = page.canonicalPath;
        }

        variation = serviceNameLower.replace(' per uur', '').trim();
        if (variation !== serviceNameLower && variation.length > 0) {
            keywordLinkMap[variation] = page.canonicalPath;
        }

        // Also try removing both "laten" and "per uur"
        variation = serviceNameLower.replace(' laten', '').replace(' per uur', '').trim();
        if (variation !== serviceNameLower && variation.length > 0) {
            keywordLinkMap[variation] = page.canonicalPath;
        }
    }
}

// Add important page keywords manually - Very elaborate keyword mapping
const importantPageKeywords = {
    // About/Contact Pages
    'over mij': '/over-mij',
    'over henk oost': '/over-mij',
    'over ons': '/over-mij',
    'mijn verhaal': '/over-mij',
    'kennis maken': '/over-mij',
    'persoonlijke aanpak': '/over-mij',
    'vakman': '/over-mij',
    'ervaring': '/over-mij',
    'betrouwbaar': '/over-mij',
    'contact': '/contact',
    'contactpagina': '/contact',
    'neem contact op': '/contact',
    'bellen': '/contact',
    'telefoonnummer': '/contact',
    'bereikbaarheid': '/contact',
    'afspraak maken': '/contact',
    'advies': '/contact',
    'persoonlijk advies': '/contact',

    // Quote/Pricing
    'offerte': '/offerte-aanvragen',
    'offerte aanvragen': '/offerte-aanvragen',
    'prijsopgave': '/offerte-aanvragen',
    'gratis offerte': '/offerte-aanvragen',
    'vrijblijvende offerte': '/offerte-aanvragen',
    'kosten': '/offerte-aanvragen',
    'prijs': '/offerte-aanvragen',
    'tarieven': '/offerte-aanvragen',
    'budget': '/offerte-aanvragen',
    'kostenplaatje': '/offerte-aanvragen',
    'wat kost het': '/offerte-aanvragen',
    'investering': '/offerte-aanvragen',

    // Services
    'diensten': '/diensten',
    'alle diensten': '/diensten',
    'onze diensten': '/diensten',
    'timmerdiensten': '/diensten',
    'timmerwerk': '/diensten',
    'renovatie': '/diensten',
    'verbouwing': '/diensten',
    'klussen': '/diensten',
    'onderhoud': '/diensten',
    'reparatie': '/diensten',
    'maatwerk': '/maatwerk-timmerwerk-den-helder',
    'op maat': '/maatwerk-timmerwerk-den-helder',
    'maatwerk timmerwerk': '/maatwerk-timmerwerk-den-helder',
    'custom made': '/maatwerk-timmerwerk-den-helder',

    // Location Keywords
    'werkgebied': '/werkgebied',
    'den helder': '/werkgebied',
    'kop van noord-holland': '/werkgebied',
    'julianadorp': '/werkgebied',
    'anna paulowna': '/werkgebied',
    'callantsoog': '/werkgebied',
    'texel': '/werkgebied',
    'schagen': '/werkgebied',
    'alkmaar': '/werkgebied',
    'bergen': '/werkgebied',
    'schoorl': '/werkgebied',
    'heerhugowaard': '/werkgebied',
    'petten': '/werkgebied',
    'bergen aan zee': '/werkgebied',
    'egmond aan zee': '/werkgebied',
    'breezand': '/werkgebied',
    'hippolytushoef': '/werkgebied',
    'den oever': '/werkgebied',
    'wieringerwerf': '/werkgebied',
    'middenmeer': '/werkgebied',
    'groote keeten': '/werkgebied',
    'lokale timmerman': '/werkgebied',
    'regionale vakman': '/werkgebied',
    'buurt': '/werkgebied',
    'omgeving': '/werkgebied',
    'regio': '/werkgebied',

    // Small Jobs
    'kleine klussen': '/kleine-klussen-den-helder',
    'klusjesman': '/kleine-klussen-den-helder',
    'klusjes': '/kleine-klussen-den-helder',
    'klein onderhoud': '/kleine-klussen-den-helder',
    'huishoudelijke klussen': '/kleine-klussen-den-helder',
    'dagelijks onderhoud': '/kleine-klussen-den-helder',
    'handyman': '/kleine-klussen-den-helder',
    'allround vakman': '/kleine-klussen-den-helder',

    // Home Adaptations
    'woningaanpassingen': '/woningaanpassingen-den-helder',
    'woningaanpassing': '/woningaanpassingen-den-helder',
    'toegankelijkheid': '/woningaanpassingen-den-helder',
    'drempels verlagen': '/woningaanpassingen-den-helder',
    'leuningen': '/woningaanpassingen-den-helder',
    'badkamer aanpassing': '/woningaanpassingen-den-helder',
    'toilet aanpassing': '/woningaanpassingen-den-helder',
    'veiligheid': '/woningaanpassingen-den-helder',
    'ouderen': '/woningaanpassingen-den-helder',
    'rolstoel toegankelijk': '/woningaanpassingen-den-helder',
    'beugels': '/woningaanpassingen-den-helder',
    'steun': '/woningaanpassingen-den-helder',

    // Business Identity
    'klusbedrijf': '/',
    'timmerman': '/',
    'henk oost': '/',
    'timmerbedrijf': '/',
    'vakmanschap': '/',
    'kwaliteit': '/',
    'betrouwbaarheid': '/',
    'garantie': '/',
    'service': '/',
    'persoonlijke service': '/',
    'één aanspreekpunt': '/',
    'lokaal bedrijf': '/',
    'familiebedrijf': '/',
    'zelfstandig ondernemer': '/',
    'eenmanszaak': '/',

    // Materials & Quality
    'duurzaam hout': '/diensten',
    'kwaliteitsmaterialen': '/diensten',
    'materialen': '/diensten',
    'houtsoorten': '/diensten',
    'grenen': '/diensten',
    'eiken': '/diensten',
    'mahonie': '/diensten',
    'meranti': '/diensten',
    'hardhout': '/diensten',
    'zachthout': '/diensten',
    'behandeld hout': '/diensten',
    'duurzaamheid': '/diensten',
    'levensduur': '/diensten',
    'onderhoudsarm': '/diensten',

    // Tools & Craftsmanship
    'gereedschap': '/over-mij',
    'professioneel gereedschap': '/over-mij',
    'vakkundig': '/over-mij',
    'precisie': '/over-mij',
    'nauwkeurig': '/over-mij',
    'oog voor detail': '/over-mij',
    'afwerking': '/over-mij',
    'eindresultaat': '/over-mij',
    'perfectie': '/over-mij',
    'traditioneel timmerwerk': '/over-mij',
    'moderne technieken': '/over-mij',

    // Communication & Process
    'communicatie': '/over-mij',
    'duidelijke afspraken': '/over-mij',
    'transparant': '/over-mij',
    'betrouwbaar': '/over-mij',
    'op tijd': '/over-mij',
    'planning': '/over-mij',
    'projectmanagement': '/over-mij',
    'voortgang': '/over-mij',
    'oplevering': '/over-mij',
    'nazorg': '/over-mij',
    'klantenservice': '/over-mij',
    'klantgericht': '/over-mij',
    'tevreden klanten': '/over-mij',

    // Specific Services (more elaborate)
    'kozijnen': '/houten-kozijnen-plaatsen-renoveren',
    'houten kozijnen': '/houten-kozijnen-plaatsen-renoveren',
    'kunststof kozijnen': '/diensten/kunststof-kozijnen-den-helder',
    'ramen': '/houten-kozijnen-plaatsen-renoveren',
    'vensters': '/houten-kozijnen-plaatsen-renoveren',
    'draairamen': '/houten-kozijnen-plaatsen-renoveren',
    'kiepramen': '/houten-kozijnen-plaatsen-renoveren',
    'schuiframen': '/houten-kozijnen-plaatsen-renoveren',
    'isolatieglas': '/houten-kozijnen-plaatsen-renoveren',
    'dubbel glas': '/houten-kozijnen-plaatsen-renoveren',
    'energiezuinig': '/houten-kozijnen-plaatsen-renoveren',
    'warmtewering': '/houten-kozijnen-plaatsen-renoveren',
    'geluidsisolatie': '/houten-kozijnen-plaatsen-renoveren',
    'tocht': '/houten-kozijnen-plaatsen-renoveren',
    'tochtstrip': '/klus/tochtstrips-laten-plaatsen',
    'tochtstrips': '/klus/tochtstrips-laten-plaatsen',
    // Doors
    'deuren': '/deuren-en-puien-op-maat',
    'binnendeur': '/klus/binnendeur-plaatsen',
    'binnendeur plaatsen': '/klus/binnendeur-plaatsen',
    'buitendeur': '/klus/buitendeur-plaatsen',
    'voordeur': '/klus/buitendeur-plaatsen',
    'achterdeur': '/klus/buitendeur-plaatsen',
    'openslaande deuren': '/deuren-en-puien-op-maat',
    'schuifdeuren': '/klus/schuifdeur-laten-plaatsen',
    'schuifdeur': '/klus/schuifdeur-laten-plaatsen',
    'deurkozijn': '/klus/deurkozijn-laten-plaatsen',
    'dorpel': '/klus/deurkozijn-laten-plaatsen',
    'hang en sluitwerk': '/deuren-en-puien-op-maat',
    'scharnieren': '/deuren-en-puien-op-maat',
    'sloten': '/deuren-en-puien-op-maat',
    'krukken': '/deuren-en-puien-op-maat',
    'beslag': '/deuren-en-puien-op-maat',
    // Interior Work
    'interieur': '/interieur-montage-en-afwerking',
    'kast': '/klus/stellingkast-laten-monteren',
    'kasten': '/klus/stellingkast-laten-monteren',
    'inbouwkast': '/klus/stellingkast-laten-monteren',
    'stellingkast': '/klus/stellingkast-laten-monteren',
    'boekenkast': '/klus/stellingkast-laten-monteren',
    'kledingkast': '/klus/stellingkast-laten-monteren',
    'wandmeubel': '/interieur-montage-en-afwerking',
    'op maat gemaakt': '/maatwerk-timmerwerk-den-helder',
    'maatkasten': '/maatwerk-timmerwerk-den-helder', 'wandbekleding': '/klus/wandpaneel-laten-plaatsen',
    'wandpaneel': '/klus/wandpaneel-laten-plaatsen',
    'lambrisering': '/klus/wandpaneel-laten-plaatsen', 'plafond': '/interieur-montage-en-afwerking',
    'balken': '/interieur-montage-en-afwerking',
    'houten vloer': '/interieur-montage-en-afwerking',
    'parket': '/interieur-montage-en-afwerking',
    'laminaat': '/interieur-montage-en-afwerking',

    // Hanging Services
    'ophangen': '/klus/ophangservice',
    'ophangservice': '/klus/ophangservice',
    'tv ophangen': '/klus/tv-laten-ophangen',
    'televisie ophangen': '/klus/tv-laten-ophangen',
    'schilderij ophangen': '/klus/ophangservice',
    'spiegel ophangen': '/klus/ophangservice', 'lamp ophangen': '/klus/lamp-laten-ophangen',
    'verlichting': '/klus/lamp-laten-ophangen',
    'kroonluchter': '/klus/lamp-laten-ophangen',
    'hanglamp': '/klus/lamp-laten-ophangen',
    'plafondlamp': '/klus/lamp-laten-ophangen',
    'wandlamp': '/klus/lamp-laten-ophangen',

    // Window Treatments
    'gordijnen': '/klus/gordijn-laten-ophangen',
    'gordijn': '/klus/gordijn-laten-ophangen',
    'gordijnrail': '/klus/gordijnrail-laten-monteren',
    'gordijnroede': '/klus/gordijnrail-laten-monteren',
    'rolgordijn': '/klus/rolgordijn-laten-ophangen',
    'vouwgordijn': '/klus/vouwgordijn-laten-ophangen',
    'jaloezie': '/interieur-montage-en-afwerking', 'zonwering': '/klus/buiten-zonnescherm-laten-plaatsen',
    'zonnescherm': '/klus/buiten-zonnescherm-laten-plaatsen',
    'markies': '/klus/buiten-zonnescherm-laten-plaatsen',
    'screens': '/interieur-montage-en-afwerking',

    // Specialized Services
    'dakraam': '/klus/dakraam-laten-plaatsen',
    'velux': '/klus/dakraam-laten-plaatsen',
    'daglicht': '/klus/dakraam-laten-plaatsen',
    'kattenluik': '/klus/kattenluik-laten-plaatsen',
    'hondenluik': '/klus/kattenluik-laten-plaatsen',
    'huisdierluik': '/klus/kattenluik-laten-plaatsen',
    'traphek': '/klus/traphekje-laten-plaatsen',
    'veiligheidshek': '/klus/traphekje-laten-plaatsen',
    'kinderveiligheid': '/klus/traphekje-laten-plaatsen',
    'beveiliging': '/klus/traphekje-laten-plaatsen', 'schutting': '/klus/schutting-laten-plaatsen',
    'tuinschutting': '/klus/schutting-laten-plaatsen',
    'privacy': '/klus/schutting-laten-plaatsen',
    'afscheiding': '/klus/schutting-laten-plaatsen',

    // Repairs
    'repareren': '/klus/reparatie-en-onderhoud-service',
    'reparatie': '/klus/reparatie-en-onderhoud-service',
    'herstel': '/klus/reparatie-en-onderhoud-service',
    'restauratie': '/klus/reparatie-en-onderhoud-service', 'houtrot': '/klus/houtrot-laten-repareren',
    'rot hout': '/klus/houtrot-laten-repareren', 'vervangen': '/klus/reparatie-en-onderhoud-service',
    'opknappen': '/klus/reparatie-en-onderhoud-service',
    'renoveren': '/klus/reparatie-en-onderhoud-service',
    'vernieuwen': '/klus/reparatie-en-onderhoud-service',
    'bijwerken': '/klus/reparatie-en-onderhoud-service', 'onderhoudswerkzaamheden': '/klus/reparatie-en-onderhoud-service',

    // Time-based Services
    'per uur': '/klus/timmerman-per-uur',
    'uurtarief': '/klus/timmerman-per-uur',
    'uurloon': '/klus/timmerman-per-uur',
    'klusjesman per uur': '/klus/klusjesman-per-uur-boeken',
    'dagdeel': '/klus/timmerman-per-uur',
    'halve dag': '/klus/timmerman-per-uur',
    'hele dag': '/klus/timmerman-per-uur',
    'flexibel': '/klus/timmerman-per-uur',
    'beschikbaarheid': '/klus/timmerman-per-uur',

    // Specific Tasks
    'inmeten': '/klus/inmeetservice',
    'inmeetservice': '/klus/inmeetservice', 'opmeten': '/klus/inmeetservice',
    'maten nemen': '/klus/inmeetservice',
    'maatvoering': '/klus/inmeetservice', 'gaten boren': '/klus/gaten-laten-boren',
    'boren': '/klus/gaten-laten-boren',
    'bevestigen': '/klus/gaten-laten-boren', 'monteren': '/interieur-montage-en-afwerking',
    'installeren': '/interieur-montage-en-afwerking',
    'assembleren': '/interieur-montage-en-afwerking',
    'in elkaar zetten': '/interieur-montage-en-afwerking', 'deur inkorten': '/klus/deur-laten-inkorten',
    'op maat maken': '/klus/deur-laten-inkorten',
    'aanpassen': '/klus/deur-laten-inkorten',
    'afstellen': '/klus/reparatie-en-onderhoud-service',

    // Weather & Climate Terms
    'zeelucht': '/werkgebied',
    'zout': '/werkgebied',
    'corrosie': '/diensten',
    'wind': '/werkgebied',
    'weer': '/werkgebied',
    'klimaat': '/werkgebied',
    'kust': '/werkgebied',
    'zeeklimaat': '/werkgebied',
    'weerbestendig': '/diensten',
    'duurzaam tegen weer': '/diensten'
};

// Add important page keywords to the main keyword map
Object.assign(keywordLinkMap, importantPageKeywords);

// Sort keywords by length in descending order for prioritization
const sortedKeywords = Object.keys(keywordLinkMap).sort((a, b) => b.length - a.length);

console.log(`Generated ${sortedKeywords.length} keywords for internal linking.`);

module.exports = {
    servicesBySlug,
    keywordLinkMap,
    sortedKeywords
};