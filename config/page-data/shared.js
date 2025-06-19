const processStepsKleineKlussen = {
    steps: [
        {
            icon: "fa-solid fa-list-check",
            title: "Kies uw Klus",
            description: "Bekijk ons overzicht van kleine klussen en kies de dienst die u nodig heeft. Staat uw klus er niet bij? Neem gerust contact op."
        },
        {
            icon: "fa-solid fa-calendar-days",
            title: "Plan Direct In",
            description: "Voor veel klussen ziet u direct een vaste prijs. U kunt online een afspraak inplannen op een moment dat u uitkomt."
        },
        {
            icon: "fa-solid fa-toolbox",
            title: "Vakkundige Uitvoering",
            description: "Ik kom op de afgesproken tijd bij u in Den Helder langs en voer de klus netjes en efficiënt voor u uit."
        },
        {
            icon: "fa-solid fa-star",
            title: "Oplevering & Tevredenheid",
            description: "We lopen het werk samen na. Ik ga pas weg als u 100% tevreden bent met het resultaat."
        }
    ]
};

const businessData = {
    '@type': 'HomeAndConstructionBusiness',
    '@id': 'https://www.klusbedrijfhenkoost.nl/',
    name: 'Klusbedrijf Henk Oost',
    url: 'https://www.klusbedrijfhenkoost.nl/',
    logo: 'https://www.klusbedrijfhenkoost.nl/images/logo.png',
    description: 'Zoekt u een betrouwbare timmerman in Den Helder? Henk Oost biedt 25+ jaar ervaring in renovatie, houten kozijnen & maatwerk. Vraag uw gratis offerte!',
    address: {
        '@type': 'PostalAddress',
        streetAddress: 'Soembastraat 46',
        addressLocality: 'Den Helder',
        postalCode: '1782 SP',
        addressCountry: 'NL'
    },
    telephone: '+31629397687',
    email: 'info@klusbedrijfhenkoost.nl',
    areaServed: [
        {
            '@type': 'City',
            name: 'Den Helder'
        },
        {
            '@type': 'State',
            name: 'Kop van Noord-Holland'
        },
        {
            '@type': 'City',
            name: 'Julianadorp'
        },
        {
            '@type': 'City',
            name: 'Schagen'
        }
    ],
    openingHoursSpecification: [
        {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: [
                'Monday',
                'Tuesday',
                'Wednesday',
                'Thursday',
                'Friday'
            ],
            opens: '08:00',
            closes: '17:00'
        }
    ]
};

module.exports = {
    processStepsKleineKlussen,
    businessData,
};