document.addEventListener('DOMContentLoaded', () => {
  const mobileMenuModal = document.getElementById('mobileMenuModal');
  const openMenuButton = document.getElementById('openMobileModalBtn');
  const navbar = document.querySelector('.navbar');
  const mainContent = document.getElementById('main-content');
  const body = document.body;

  if (navbar && mainContent) {
    let lastScrollTop = 0;
    let scrollTimer = null;
    const navbarHeight = navbar.offsetHeight;


    navbar.style.transition = 'transform 0.3s ease-in-out, opacity 0.3s ease-in-out';


    const isMobile = () => window.innerWidth < 1024;


    const showNavbar = () => {
      navbar.style.transform = 'translateY(0)';
      navbar.style.opacity = '1';
    };


    const hideNavbar = () => {
      navbar.style.transform = `translateY(-${navbarHeight}px)`;
      navbar.style.opacity = '0.95';
    };


    window.addEventListener('scroll', () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;


      if (scrollTop > lastScrollTop && scrollTop > navbarHeight) {
        hideNavbar();
      } else {
        showNavbar();
      }

      lastScrollTop = scrollTop;


      if (scrollTimer) {
        clearTimeout(scrollTimer);
      }


      scrollTimer = setTimeout(() => {
        showNavbar();
      }, 500);
    });


    showNavbar();


    window.addEventListener('resize', () => {
      showNavbar();
    });
  }

  if (mobileMenuModal && openMenuButton) {
    const openModal = () => {
      body.classList.add('overflow-hidden');
      openMenuButton.setAttribute('aria-expanded', 'true');
    };

    const closeModal = () => {
      body.classList.remove('overflow-hidden');
      openMenuButton.setAttribute('aria-expanded', 'false');
    };

    openMenuButton.addEventListener('click', () => {
      if (mobileMenuModal.showModal) {
        mobileMenuModal.showModal();
        openModal();
      } else {
        console.error('mobileMenuModal.showModal is not a function. Dialog may not be correctly initialized.');
      }
    });



    mobileMenuModal.addEventListener('close', () => {
      closeModal();
    });






    const modalNavLinks = mobileMenuModal.querySelectorAll('nav a');
    modalNavLinks.forEach(link => {
      link.addEventListener('click', () => {
        if (mobileMenuModal.close) {
          mobileMenuModal.close();
        }
      });
    });

  } else {
    console.warn('Mobile menu modal elements not found. Navbar script not fully initialized.');
    if (!mobileMenuModal) console.warn('Could not find #mobileMenuModal');
    if (!openMenuButton) console.warn('Could not find #openMobileModalBtn');
  }
});