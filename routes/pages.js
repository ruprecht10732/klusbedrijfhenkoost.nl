const express = require('express');
const path = require('path');
const router = express.Router();
const pageController = require('../controllers/pageController');

router.get('/', pageController.getHomePage);
router.get('/diensten', pageController.getDienstenPage);
router.get('/over-mij', pageController.getAboutPage);
router.get('/contact', pageController.getContactPage);
router.get('/offerte-aanvragen', pageController.getOfferteAanvragenPage);
router.get('/werkgebied', pageController.getWerkgebiedPage);
router.get('/privacybeleid', pageController.getPrivacybeleidPage);
router.get('/algemene-voorwaarden', pageController.getAlgemeneVoorwaardenPage);
router.get('/cookie-beleid', pageController.getCookieBeleidPage);
router.get('/thank-you', pageController.getThankYouPage);
router.get('/projecten', pageController.getProjectenPage);
router.get('/kleine-klussen-den-helder', pageController.getKleineKlussenDenHelderPage);

// New location hub routes
router.get('/locaties/:locationSlug', pageController.getLocationHubPage);
router.get('/alle-locaties-en-diensten', pageController.getHtmlSitemapPage);

// Standalone HTML pages (no layout)
router.get('/deuren-en-ramen-specialist', (req, res) => {
    res.sendFile('deuren-en-ramen-specialist.html', {
        root: path.join(__dirname, '../public')
    });
});

router.get('/klusbedrijf-henk-oost-vakwerk', (req, res) => {
    res.sendFile('klusbedrijf-henk-oost-vakwerk.html', {
        root: path.join(__dirname, '../public')
    });
});

// New specialized landing page for houtrot / kozijnen reparatie ads
router.get('/klusbedrijf-henk-oost-houtrot-kozijnen', (req, res) => {
    res.sendFile('klusbedrijf-henk-oost-houtrot-kozijnen.html', {
        root: path.join(__dirname, '../public')
    });
});

// New standalone landing page for gratis inspectie
router.get('/gratis-inspectie', (req, res) => {
    res.sendFile('gratis-inspectie.html', {
        root: path.join(__dirname, '../public')
    });
});

// Werkwijze reparatie page (sitelink / funnel support)
router.get('/werkwijze-reparatie', (req, res) => {
    res.sendFile('werkwijze-reparatie.html', {
        root: path.join(__dirname, '../public')
    });
});

// New standalone landing page for deur related campaign
router.get('/klusbedrijf-henk-oost-deur', (req, res) => {
    res.sendFile('klusbedrijf-henk-oost-deur.html', {
        root: path.join(__dirname, '../public')
    });
});

module.exports = router;