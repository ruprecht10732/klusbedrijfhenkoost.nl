const express = require('express');
const router = express.Router();
const formController = require('../controllers/formController');

router.post('/contact', formController.handleContactForm);
router.post('/boeken', formController.upload.array("photos", 3), formController.handleBookingForm);
router.post('/api/contact-form', formController.handleConversationalForm);
router.post('/api/multi-step-quote', formController.handleMultiStepQuote);
router.post('/api/quick-quote', formController.handleQuickQuote);

module.exports = router;