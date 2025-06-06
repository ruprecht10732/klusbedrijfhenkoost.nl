// src/app.js

// Import the validator class first, as it's a dependency
const FormValidator = require('../public/js/validator.js');

// Make the class globally available for the inline script initializers
window.FormValidator = FormValidator;

// Import scripts that attach event listeners
require('../public/js/navbar.js');
require('../public/js/footer.js');
require('../public/js/mobile-drawer.js');

// Import the script that initializes the forms
require('../public/js/contact-forms.js');