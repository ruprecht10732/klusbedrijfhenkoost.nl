document.addEventListener('DOMContentLoaded', () => {
    const serviceCards = document.querySelectorAll('.service-card');
    const loadMoreBtn = document.getElementById('load-more-services-btn');
    const cardsPerLoad = 4;
    let currentlyVisible = 4;

    if (!loadMoreBtn) {

        return;
    }


    serviceCards.forEach((card, index) => {
        if (index >= currentlyVisible) {
            card.style.display = 'none';
        }
    });


    if (serviceCards.length <= currentlyVisible) {
        loadMoreBtn.style.display = 'none';
        return;
    }

    loadMoreBtn.addEventListener('click', () => {
        const nextVisibleLimit = currentlyVisible + cardsPerLoad;


        for (let i = currentlyVisible; i < nextVisibleLimit && i < serviceCards.length; i++) {
            serviceCards[i].style.display = '';
        }

        currentlyVisible = nextVisibleLimit;


        if (currentlyVisible >= serviceCards.length) {
            loadMoreBtn.style.display = 'none';
        }
    });
});