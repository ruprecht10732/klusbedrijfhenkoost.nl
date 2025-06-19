document.addEventListener("DOMContentLoaded", () => {

  const drawer = document.querySelector(".drawer");

  if (drawer) {


    drawer.style.transform = "translateY(0)";
    drawer.style.opacity = "1";
    drawer.style.transition = "transform 0.3s ease-in-out, opacity 0.3s ease-in-out";

    let lastScrollTop = 0;
    let scrollTimer = null;



    const showDrawer = () => {
      drawer.style.transform = "translateY(0)";
      drawer.style.opacity = "1";

    };


    const hideDrawer = () => {
      drawer.style.transform = "translateY(100%)";
      drawer.style.opacity = "0";

    };


    window.addEventListener("scroll", () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

      if (scrollTop > lastScrollTop) {

        hideDrawer();
      } else {

        showDrawer();
      }
      lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;


      if (scrollTimer) {
        clearTimeout(scrollTimer);
      }


      scrollTimer = setTimeout(() => {
        showDrawer();
      }, 500);
    });


    showDrawer();
  }
});
