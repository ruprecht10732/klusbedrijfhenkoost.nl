document.addEventListener('DOMContentLoaded', () => {
  const mobileMenu = document.getElementById('mobileMenu');
  const openMenuButton = document.getElementById('openMobileMenu');
  const closeMenuButton = document.getElementById('closeMobileMenu');
  const mobileMenuLinks = document.querySelectorAll('#mobileMenu a'); 

  if (mobileMenu && openMenuButton && closeMenuButton) {
    
    const openMenu = () => {
      mobileMenu.classList.remove('-translate-y-full');
      mobileMenu.classList.add('translate-y-0');
    };

    
    const closeMenu = () => {
      mobileMenu.classList.remove('translate-y-0');
      mobileMenu.classList.add('-translate-y-full');
    };

    
    openMenuButton.addEventListener('click', openMenu);

    
    closeMenuButton.addEventListener('click', closeMenu);

    
    mobileMenuLinks.forEach(link => {
      link.addEventListener('click', closeMenu);
    });
  } else {
    console.warn('Mobile menu elements not found. Navbar script not fully initialized.');
  }
});