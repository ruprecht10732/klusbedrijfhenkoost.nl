const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const formController = require('../controllers/formController');

// Explicitly define each service route
router.get('/houten-kozijnen-plaatsen-renoveren', (req, res) => {
    req.params.page = 'houtenKozijnenPlaatsenRenoveren';
    serviceController.getServicePage(req, res);
});
router.get('/tuin-houtwerk-op-maat', (req, res) => {
    req.params.page = 'tuinHoutwerkOpMaat';
    serviceController.getServicePage(req, res);
});
router.get('/interieur-montage-en-afwerking', (req, res) => {
    req.params.page = 'interieurMontageEnAfwerking';
    serviceController.getServicePage(req, res);
});
router.get('/deuren-en-puien-op-maat', (req, res) => {
    req.params.page = 'deurenEnPuienOpMaat';
    serviceController.getServicePage(req, res);
});
router.get('/maatwerk-timmerwerk-den-helder', (req, res) => {
    req.params.page = 'maatwerkTimmerwerkDenHelder';
    serviceController.getServicePage(req, res);
});
router.get('/onderhoud-en-reparatie-houtwerk', (req, res) => {
    req.params.page = 'onderhoudEnReparatieHoutwerk';
    serviceController.getServicePage(req, res);
});
router.get('/diensten/kunststof-kozijnen-den-helder', (req, res) => {
    req.params.page = 'kunststofKozijnenDenHelder';
    serviceController.getServicePage(req, res);
});
router.get('/woningaanpassingen-den-helder', (req, res) => {
    req.params.page = 'woningaanpassingenDenHelder';
    serviceController.getServicePage(req, res);
});


// Klus pages
router.get('/klus/:slug', serviceController.getKlusPage);

// Hyperlocal pages
router.post('/klus/:serviceSlug/:locationSlug', formController.handleContactForm);
router.get('/klus/:serviceSlug/:locationSlug', serviceController.getHyperlocalKlusPage);

module.exports = router;