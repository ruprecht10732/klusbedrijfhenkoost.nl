document.addEventListener('DOMContentLoaded', () => {
    const serviceCards = document.querySelectorAll('.service-card');
    const loadMoreBtn = document.getElementById('load-more-services-btn');
    const cardsPerLoad = 4;
    let currentlyVisible = 4;

    if (!loadMoreBtn) {
        // If the button doesn't exist, do nothing.
        return;
    }

    // Hide all cards that should not be visible initially.
    serviceCards.forEach((card, index) => {
        if (index >= currentlyVisible) {
            card.style.display = 'none';
        }
    });

    // If there are not enough cards to need a "load more" button, hide it.
    if (serviceCards.length <= currentlyVisible) {
        loadMoreBtn.style.display = 'none';
        return;
    }

    loadMoreBtn.addEventListener('click', () => {
        const nextVisibleLimit = currentlyVisible + cardsPerLoad;

        // Show the next set of cards.
        for (let i = currentlyVisible; i < nextVisibleLimit && i < serviceCards.length; i++) {
            serviceCards[i].style.display = ''; // Or 'block', 'flex', etc., depending on your CSS.
        }

        currentlyVisible = nextVisibleLimit;

        // If all cards are now visible, hide the button.
        if (currentlyVisible >= serviceCards.length) {
            loadMoreBtn.style.display = 'none';
        }
    });
});