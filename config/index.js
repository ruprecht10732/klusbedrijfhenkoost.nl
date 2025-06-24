const corsOptions = require('./corsOptions');
const createHandlebarsEngine = require('./handlebars');
const { registerMiddleware } = require('./middleware');
const pageData = require('./pageData');
const faqData = require('./faqData');

module.exports = {
    corsOptions,
    createHandlebarsEngine,
    registerMiddleware,
    pageData,
    faqData,
};