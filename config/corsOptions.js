const allowedOrigins = [
    'https://klusbedrijfhenkoost.nl',
    'https://www.klusbedrijfhenkoost.nl',
    'https://klussenbedrijfdenhelder.nl',
    'https://www.klussenbedrijfdenhelder.nl',
    'http://kozijnen-kopvannoordholland.nl',
    'https://kozijnen-kopvannoordholland.nl',
    'http://www.kozijnen-kopvannoordholland.nl',
    'https://www.kozijnen-kopvannoordholland.nl'
];

// Add development origins
if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV !== 'production') {
    allowedOrigins.push(
        'http://localhost:3000',
        'http://localhost:8080',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:8080',
        'http://localhost',
        'http://127.0.0.1'
    );
}

const corsOptions = {
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) {
            return callback(null, true);
        }

        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            console.error('CORS Error - Origin not allowed:', origin);
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
    credentials: true
};

module.exports = corsOptions;