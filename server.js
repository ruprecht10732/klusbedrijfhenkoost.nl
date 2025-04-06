require('dotenv').config();

const express = require('express');
const exphbs = require('express-handlebars');
const helmet = require('helmet');
const winston = require('winston');

const app = express();

// Configure Winston logger
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
            return `${timestamp} [${level}]: ${message}`;
        })
    ),
    transports: [
        new winston.transports.Console(),
    ],
});

const PORT = process.env.PORT || 3000;

const handlebars = exphbs.create({
    defaultLayout: 'main',
    layoutsDir: 'views/layouts'
});

app.engine('handlebars', handlebars.engine);
app.set('view engine', 'handlebars');
app.use(
    helmet.contentSecurityPolicy({
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://kit.fontawesome.com"],
            scriptSrcAttr: ["'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
            connectSrc: ["'self'", "https://ka-f.fontawesome.com"], // Allow Font Awesome kit connection
            imgSrc: ["'self'", "data:", "https://via.placeholder.com"], // Allow self, data URIs, and placeholder images
            // Add other directives as needed, or rely on defaultSrc
        },
    })
);

app.set('views', './views');

app.use(express.static('public'));

app.use((req, res, next) => {

    res.locals.year = new Date().getFullYear();
    next();
});

app.get('/', (req, res) => {
    res.render('index');
});

app.listen(PORT, () => {
    logger.info(`Server listening on port ${PORT}`);
});
