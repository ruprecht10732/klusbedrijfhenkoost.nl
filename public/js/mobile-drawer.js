document.addEventListener("DOMContentLoaded", () => {
  // Get drawer element
  const drawer = document.querySelector(".drawer");
  
  if (!drawer) {
    console.error("Mobile drawer element not found");
    return;
  }

  // Set initial state
  drawer.style.transform = "translateY(0)";
  drawer.style.opacity = "1";
  
  let scrollTimer = null;
  let isVisible = true;
  
  // Function to show drawer
  const showDrawer = () => {
    drawer.style.transform = "translateY(0)";
    drawer.style.opacity = "1";
    isVisible = true;
  };
  
  // Function to hide drawer
  const hideDrawer = () => {
    drawer.style.transform = "translateY(100%)";
    drawer.style.opacity = "0";
    isVisible = false;
  };
  
  // Listen for scroll events
  window.addEventListener("scroll", () => {
    // Hide drawer when scrolling
    if (isVisible) {
      hideDrawer();
    }
    
    // Clear previous timer
    if (scrollTimer) {
      clearTimeout(scrollTimer);
    }
    
    // Set timer to show drawer when scrolling stops
    scrollTimer = setTimeout(() => {
      showDrawer();
    }, 500);
  });
  
  // Make sure drawer is visible when page loads
  showDrawer();
});
