document.addEventListener('DOMContentLoaded', () => {
  const mobileMenuModal = document.getElementById('mobileMenuModal');
  const openMenuButton = document.getElementById('openMobileModalBtn');
  const navbar = document.querySelector('.navbar');
  const mainContent = document.getElementById('main-content');
  const body = document.body;
  // Setup navbar scroll behavior
  if (navbar && mainContent) {
    let lastScrollTop = 0;
    let scrollTimer = null;
    const navbarHeight = navbar.offsetHeight;

    // Add transition styles for smooth animations
    navbar.style.transition = 'transform 0.3s ease-in-out, opacity 0.3s ease-in-out';
    mainContent.style.transition = 'margin-top 0.3s ease-in-out';

    // Function to check if we're on mobile
    const isMobile = () => window.innerWidth < 1024; // lg breakpoint in Tailwind

    // Function to show navbar
    const showNavbar = () => {
      navbar.style.transform = 'translateY(0)';
      navbar.style.opacity = '1';
      mainContent.style.marginTop = '0';
    };

    // Function to hide navbar
    const hideNavbar = () => {
      navbar.style.transform = `translateY(-${navbarHeight}px)`;
      navbar.style.opacity = '0.95';
      mainContent.style.marginTop = `-${navbarHeight}px`;
    };

    // Listen for scroll events
    window.addEventListener('scroll', () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

      // On mobile, hide navbar when at the very top
      if (isMobile() && scrollTop <= 10) {
        hideNavbar();
      }
      // Hide navbar when scrolling down and we're beyond the navbar height
      else if (scrollTop > lastScrollTop && scrollTop > navbarHeight) {
        hideNavbar();
      } else {
        showNavbar();
      }

      lastScrollTop = scrollTop;

      // Clear previous timer
      if (scrollTimer) {
        clearTimeout(scrollTimer);
      }

      // Set timer to show navbar when scrolling stops (but not at top on mobile)
      scrollTimer = setTimeout(() => {
        if (!(isMobile() && scrollTop <= 10)) {
          showNavbar();
        }
      }, 500);
    });

    // Handle initial state based on scroll position and device type
    const initialScrollTop = window.pageYOffset || document.documentElement.scrollTop;
    if (isMobile() && initialScrollTop <= 10) {
      hideNavbar();
    } else {
      showNavbar();
    }

    // Handle window resize to update navbar state
    window.addEventListener('resize', () => {
      const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop;
      if (isMobile() && currentScrollTop <= 10) {
        hideNavbar();
      } else {
        showNavbar();
      }
    });
  }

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

  } else {
    console.warn('Mobile menu modal elements not found. Navbar script not fully initialized.');
    if (!mobileMenuModal) console.warn('Could not find #mobileMenuModal');
    if (!openMenuButton) console.warn('Could not find #openMobileModalBtn');
  }
});