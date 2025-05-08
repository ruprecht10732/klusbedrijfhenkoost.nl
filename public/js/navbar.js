document.addEventListener('DOMContentLoaded', () => {
  const mobileMenuModal = document.getElementById('mobileMenuModal');
  const openMenuButton = document.getElementById('openMobileModalBtn');
  const body = document.body;

  if (mobileMenuModal && openMenuButton) {
    const openModal = () => {
      body.classList.add('overflow-hidden');
      openMenuButton.setAttribute('aria-expanded', 'true');
      console.log('Mobile menu modal opened');
    };

    const closeModal = () => {
      body.classList.remove('overflow-hidden');
      openMenuButton.setAttribute('aria-expanded', 'false');
      console.log('Mobile menu modal closed');
    };

    openMenuButton.addEventListener('click', () => {
      if (mobileMenuModal.showModal) {
        mobileMenuModal.showModal(); // This will trigger the 'open' state
        openModal(); // Call our function to handle body scroll and ARIA
      } else {
        console.error('mobileMenuModal.showModal is not a function. Dialog may not be correctly initialized.');
      }
    });

    // Listen for the 'close' event on the dialog itself
    // This event fires when the dialog is closed by Escape key, form submission with method="dialog", or programmatically.
    mobileMenuModal.addEventListener('close', () => {
      closeModal();
    });

    // Close modal when clicking any link inside the modal's nav
    // The links in handlebars already have onclick="mobileMenuModal.close()"
    // which will trigger the 'close' event we are listening to above.
    // So, no additional JS is strictly needed here for link clicks if that onclick is present.
    // However, to be safe and ensure our JS handles it if the onclick is removed:
    const modalNavLinks = mobileMenuModal.querySelectorAll('nav a');
    modalNavLinks.forEach(link => {
      link.addEventListener('click', () => {
        if (mobileMenuModal.close) {
          mobileMenuModal.close(); // This will trigger the 'close' event
        }
      });
    });

    console.log('Mobile menu modal initialized successfully');
  } else {
    console.warn('Mobile menu modal elements not found. Navbar script not fully initialized.');
    if (!mobileMenuModal) console.warn('Could not find #mobileMenuModal');
    if (!openMenuButton) console.warn('Could not find #openMobileModalBtn');
  }
});