document.addEventListener('DOMContentLoaded', function () {
    const mainBookingButton = document.getElementById('open-booking-modal');
    const floatingBookingButton = document.getElementById('floatingBookingBtn');

    if (!mainBookingButton || !floatingBookingButton) {
        return;
    }

    window.addEventListener('scroll', () => {
        const mainButtonRect = mainBookingButton.getBoundingClientRect();

        if (mainButtonRect.bottom < 0) {
            // Scrolled past the main button
            floatingBookingButton.classList.remove('opacity-0', 'translate-y-16', 'pointer-events-none');
            floatingBookingButton.classList.add('opacity-100', 'translate-y-0', 'pointer-events-auto');
        } else {
            // Scrolled back up
            floatingBookingButton.classList.add('opacity-0', 'translate-y-16', 'pointer-events-none');
            floatingBookingButton.classList.remove('opacity-100', 'translate-y-0', 'pointer-events-auto');
        }
    });
});