document.addEventListener('DOMContentLoaded', function () {
    const bookingForm = document.getElementById('bookingForm');
    if (!bookingForm) {
        return;
    }

    const steps = Array.from(bookingForm.querySelectorAll('[data-step]'));
    const nextButtons = bookingForm.querySelectorAll('.next-step');
    const prevButtons = bookingForm.querySelectorAll('.prev-step');
    const confirmBookingButton = document.getElementById('confirmBooking');
    const termsCheckbox = document.getElementById('terms');

    let currentStep = 0;

    const showStep = (stepIndex) => {
        steps.forEach((step, index) => {
            step.classList.toggle('hidden', index !== stepIndex);
        });
        currentStep = stepIndex;
    };

    const validateStep = (stepIndex) => {
        const currentStepElement = steps[stepIndex];
        const inputs = currentStepElement.querySelectorAll('input[required], textarea[required], select[required]');
        let isValid = true;

        inputs.forEach(input => {
            if (!input.value.trim()) {
                isValid = false;
                // Basic feedback, can be improved
                input.classList.add('border-red-500');
            } else {
                input.classList.remove('border-red-500');
            }
        });

        return isValid;
    };

    nextButtons.forEach(button => {
        button.addEventListener('click', () => {
            if (validateStep(currentStep)) {
                if (currentStep < steps.length - 1) {
                    showStep(currentStep + 1);
                }
            }
        });
    });

    prevButtons.forEach(button => {
        button.addEventListener('click', () => {
            if (currentStep > 0) {
                showStep(currentStep - 1);
            }
        });
    });

    if (termsCheckbox && confirmBookingButton) {
        termsCheckbox.addEventListener('change', () => {
            confirmBookingButton.disabled = !termsCheckbox.checked;
        });
    }

    bookingForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!termsCheckbox.checked) {
            alert('U moet akkoord gaan met de algemene voorwaarden.');
            return;
        }

        const submitButton = confirmBookingButton;
        const originalButtonText = submitButton.innerHTML;
        submitButton.disabled = true;
        submitButton.innerHTML = '<span class="spinner"></span> Verzenden...';

        const formData = new FormData(bookingForm);
        let formMessages = document.getElementById('form-messages');
        if (!formMessages) {
            formMessages = document.createElement('div');
            formMessages.id = 'form-messages';
            bookingForm.appendChild(formMessages);
        }
        formMessages.innerHTML = '';


        try {
            const response = await fetch('/boeken', {
                method: 'POST',
                body: formData,
                headers: {
                    'Accept': 'application/json',
                },
            });

            const result = await response.json();

            if (response.ok) {
                formMessages.innerHTML = `<div class="p-4 mb-4 text-sm text-green-700 bg-green-100 rounded-lg" role="alert">${result.message}</div>`;
                bookingForm.reset();
                showStep(0); // Go back to the first step
            } else {
                let errorHtml = '<div class="p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg" role="alert">';
                if (result.errors) {
                    errorHtml += '<ul>';
                    for (const key in result.errors) {
                        errorHtml += `<li>${result.errors[key]}</li>`;
                    }
                    errorHtml += '</ul>';
                } else {
                    errorHtml += result.message || 'Er is een onbekende fout opgetreden.';
                }
                errorHtml += '</div>';
                formMessages.innerHTML = errorHtml;
            }
        } catch (error) {
            formMessages.innerHTML = `<div class="p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg" role="alert">Er is een netwerkfout opgetreden. Probeer het later opnieuw.</div>`;
        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = originalButtonText;
            if (termsCheckbox) {
                submitButton.disabled = !termsCheckbox.checked;
            }
        }
    });

    // Initialize date picker - using native for simplicity
    const dateInput = document.getElementById('date');
    if (dateInput) {
        // You can add a library like flatpickr here if needed
    }

    // Initial setup
    showStep(0);
    if (confirmBookingButton) {
        confirmBookingButton.disabled = true;
    }
});
const bookingModal = document.getElementById('bookingModal');
const openBookingModalBtn = document.getElementById('openBookingModalBtn');
const closeBookingModalBtn = document.getElementById('closeBookingModalBtn');

if (openBookingModalBtn && bookingModal) {
    openBookingModalBtn.addEventListener('click', () => {
        const serviceName = openBookingModalBtn.dataset.serviceName;
        const servicePrice = openBookingModalBtn.dataset.servicePrice;
        const servicePriceDescription = openBookingModalBtn.dataset.servicePriceDescription;

        document.getElementById('serviceName').value = serviceName;
        document.getElementById('servicePrice').value = servicePrice;
        document.getElementById('servicePriceDescription').value = servicePriceDescription;

        bookingModal.classList.remove('hidden');
    });
}

if (closeBookingModalBtn && bookingModal) {
    closeBookingModalBtn.addEventListener('click', () => {
        bookingModal.classList.add('hidden');
    });
}

// Close modal if user clicks outside of it
window.addEventListener('click', (event) => {
    if (event.target === bookingModal) {
        bookingModal.classList.add('hidden');
    }
});