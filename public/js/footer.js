document.addEventListener('DOMContentLoaded', () => {
  const backToTopButton = document.getElementById('backToTopButton');

  if (backToTopButton) {
    // Function to scroll to top smoothly
    const scrollToTop = () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Add click event listener
    backToTopButton.addEventListener('click', scrollToTop);

    // Optional: Show/hide button based on scroll position
    const toggleButtonVisibility = () => {
      if (window.scrollY > 300) { // Show after scrolling 300px
        backToTopButton.classList.remove('opacity-0', 'invisible');
        backToTopButton.classList.add('opacity-100', 'visible');
      } else {
        backToTopButton.classList.remove('opacity-100', 'visible');
        backToTopButton.classList.add('opacity-0', 'invisible');
      }
    };

    // Initial check and add scroll listener
    toggleButtonVisibility(); // Check on load
    window.addEventListener('scroll', toggleButtonVisibility);

  } else {
    console.warn('Back to top button not found. Footer script not fully initialized.');
  }
});