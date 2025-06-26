const express = require('express');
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
router.get('/alle-diensten', pageController.getPMaxLandingPage);

module.exports = router;