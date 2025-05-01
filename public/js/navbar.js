document.addEventListener('DOMContentLoaded', () => {
  const mobileMenu = document.getElementById('mobileMenu');
  const openMenuButton = document.getElementById('openMobileMenu');
  const closeMenuButton = document.getElementById('closeMobileMenu');
  const mobileMenuLinks = document.querySelectorAll('#mobileMenu a'); // Select all links within the menu

  if (mobileMenu && openMenuButton && closeMenuButton) {
    // Function to open the menu
    const openMenu = () => {
      mobileMenu.classList.remove('-translate-y-full');
      mobileMenu.classList.add('translate-y-0');
    };

    // Function to close the menu
    const closeMenu = () => {
      mobileMenu.classList.remove('translate-y-0');
      mobileMenu.classList.add('-translate-y-full');
    };

    // Event listener for the open button
    openMenuButton.addEventListener('click', openMenu);

    // Event listener for the close button
    closeMenuButton.addEventListener('click', closeMenu);

    // Event listeners for each link within the mobile menu
    mobileMenuLinks.forEach(link => {
      link.addEventListener('click', closeMenu);
    });
  } else {
    console.warn('Mobile menu elements not found. Navbar script not fully initialized.');
  }
});