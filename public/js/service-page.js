document.addEventListener('DOMContentLoaded', function () {
    const mainBookingButton = document.getElementById('open-booking-modal');
    const floatingBookingButton = document.getElementById('floatingBookingBtn');

    if (mainBookingButton && floatingBookingButton) {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    // Main button is in view
                    floatingBookingButton.classList.add('opacity-0', 'translate-y-16', 'pointer-events-none');
                    floatingBookingButton.classList.remove('opacity-100', 'translate-y-0', 'pointer-events-auto');
                } else {
                    // Main button is out of view
                    floatingBookingButton.classList.remove('opacity-0', 'translate-y-16', 'pointer-events-none');
                    floatingBookingButton.classList.add('opacity-100', 'translate-y-0', 'pointer-events-auto');
                }
            },
            {
                root: null, // observing intersections relative to the viewport
                rootMargin: '0px',
                threshold: 0, // callback executes when the element is even 1px in view
            }
        );

        observer.observe(mainBookingButton);
    }

    const faqQuestions = document.querySelectorAll('.faq-question');

    faqQuestions.forEach(question => {
        question.addEventListener('click', () => {
            const answer = question.nextElementSibling;
            const icon = question.querySelector('.faq-icon');

            if (answer.style.maxHeight) {
                answer.style.maxHeight = null;
                icon.classList.remove('rotate-180');
            } else {
                answer.style.maxHeight = answer.scrollHeight + 'px';
                icon.classList.add('rotate-180');
            }
        });
    });
});