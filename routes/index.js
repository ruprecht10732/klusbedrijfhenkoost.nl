const express = require('express');
const router = express.Router();

const pageRoutes = require('./pages');
const serviceRoutes = require('./services');
const formRoutes = require('./forms');

const redirects = {
    '/diensten/kozijnen-ramen-deuren': '/houten-kozijnen-plaatsen-renoveren',
    '/diensten/deuren-puien': '/deuren-en-puien-op-maat',
    '/diensten/maatwerk-timmerwerk': '/maatwerk-timmerwerk-den-helder',
    '/diensten/onderhoud-reparatie': '/onderhoud-en-reparatie-houtwerk',
    '/diensten/interieur-montage': '/interieur-montage-en-afwerking',
    '/diensten/tuin-buiten-houtwerk': '/tuin-houtwerk-op-maat',
};

for (const [oldPath, newPath] of Object.entries(redirects)) {
    router.get(oldPath, (req, res) => {
        res.redirect(301, newPath);
    });
}

// Health check route
router.get('/health', (req, res) => {
    res.status(200).send('OK');
});
router.use('/', pageRoutes);
router.use('/', serviceRoutes);
router.use('/', formRoutes);

module.exports = router;