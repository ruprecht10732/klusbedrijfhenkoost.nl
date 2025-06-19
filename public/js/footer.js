document.addEventListener('DOMContentLoaded', () => {
  const backToTopButton = document.getElementById('backToTopButton');

  if (backToTopButton) {

    const scrollToTop = () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };


    backToTopButton.addEventListener('click', scrollToTop);


    const toggleButtonVisibility = () => {
      if (window.scrollY > 300) {
        backToTopButton.classList.remove('opacity-0', 'invisible');
        backToTopButton.classList.add('opacity-100', 'visible');
      } else {
        backToTopButton.classList.remove('opacity-100', 'visible');
        backToTopButton.classList.add('opacity-0', 'invisible');
      }
    };


    toggleButtonVisibility();
    window.addEventListener('scroll', toggleButtonVisibility);

  } else {
    console.warn('Back to top button not found. Footer script not fully initialized.');
  }
});