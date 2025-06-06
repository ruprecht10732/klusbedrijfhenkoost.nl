document.addEventListener("DOMContentLoaded", () => {
  // Get drawer element
  const drawer = document.querySelector(".drawer");

  if (drawer) {

    // Set initial state
    drawer.style.transform = "translateY(0)";
    drawer.style.opacity = "1";
    drawer.style.transition = "transform 0.3s ease-in-out, opacity 0.3s ease-in-out"; // Added transition

    let lastScrollTop = 0; // Added for scroll direction
    let scrollTimer = null;
    // let isVisible = true; // No longer strictly needed with new logic

    // Function to show drawer
    const showDrawer = () => {
      drawer.style.transform = "translateY(0)";
      drawer.style.opacity = "1";
      // isVisible = true;
    };

    // Function to hide drawer
    const hideDrawer = () => {
      drawer.style.transform = "translateY(100%)"; // Hides downwards
      drawer.style.opacity = "0";
      // isVisible = false;
    };

    // Listen for scroll events
    window.addEventListener("scroll", () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

      if (scrollTop > lastScrollTop) {
        // Scrolling Down
        hideDrawer();
      } else {
        // Scrolling Up
        showDrawer();
      }
      lastScrollTop = scrollTop <= 0 ? 0 : scrollTop; // For Mobile or negative scrolling

      // Clear previous timer
      if (scrollTimer) {
        clearTimeout(scrollTimer);
      }

      // Set timer to show drawer when scrolling stops
      scrollTimer = setTimeout(() => {
        showDrawer();
      }, 500); // Keep the 500ms delay for reappearing on scroll stop
    });

    // Make sure drawer is visible when page loads
    showDrawer();
  }
});
