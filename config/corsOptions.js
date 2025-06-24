const allowedOrigins = [
    'https://klusbedrijfhenkoost.nl',
    'https://www.klusbedrijfhenkoost.nl',
    'https://klussenbedrijfdenhelder.nl',
    'https://www.klussenbedrijfdenhelder.nl'
];

const corsOptions = {
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            console.warn(`CORS: Blocked origin - ${origin}`);
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
    credentials: true
};

module.exports = corsOptions;