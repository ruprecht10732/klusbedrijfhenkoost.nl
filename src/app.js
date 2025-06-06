// src/app.js

// Import the validator class first, as it's a dependency
import FormValidator from '../public/js/validator.js';

// Make the class globally available for the inline script initializers
window.FormValidator = FormValidator;

// Import scripts that attach event listeners
import '../public/js/navbar.js';
import '../public/js/footer.js';
import '../public/js/mobile-drawer.js';

// Import the script that initializes the forms
import '../public/js/contact-forms.js';