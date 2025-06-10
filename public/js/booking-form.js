document.addEventListener('DOMContentLoaded', function () {
    const bookingModal = document.getElementById('bookingModal');
    if (!bookingModal) return;

    // --- Modal Opening/Closing Logic ---
    const openBookingModalBtns = document.querySelectorAll('#open-booking-modal, #open-booking-modal-sidebar, #open-booking-modal-process, #floatingBookingBtn button');
    const closeBookingModalBtn = document.getElementById('closeBookingModalBtn');

    const openModal = (btn) => {
        const serviceName = btn.dataset.serviceName;
        const servicePrice = btn.dataset.servicePrice;
        const servicePriceDescription = btn.dataset.servicePriceDescription;

        const serviceNameInput = document.getElementById('serviceName');
        if (serviceNameInput) serviceNameInput.value = serviceName || '';

        const servicePriceInput = document.getElementById('servicePrice');
        if (servicePriceInput) servicePriceInput.value = servicePrice || '';

        const servicePriceDescriptionInput = document.getElementById('servicePriceDescription');
        if (servicePriceDescriptionInput) servicePriceDescriptionInput.value = servicePriceDescription || '';

        bookingModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    };

    const closeModal = () => {
        bookingModal.classList.add('hidden');
        document.body.style.overflow = 'auto';
    };

    openBookingModalBtns.forEach(btn => {
        btn.addEventListener('click', () => openModal(btn));
    });

    if (closeBookingModalBtn) {
        closeBookingModalBtn.addEventListener('click', closeModal);
    }

    bookingModal.addEventListener('click', (event) => {
        if (event.target === bookingModal) {
            closeModal();
        }
    });


    // --- Multi-Step Form Logic ---
    const bookingForm = document.getElementById('booking-form');
    if (!bookingForm) {
        console.warn('Booking form with ID "booking-form" not found.');
        return;
    }

    const steps = Array.from(bookingForm.querySelectorAll('.form-step'));
    const nextBtn = document.getElementById('next-btn');
    const prevBtn = document.getElementById('prev-btn');
    const submitBtn = document.getElementById('submit-btn');
    const termsCheckbox = document.getElementById('terms');
    const stepIndicators = document.querySelectorAll('.steps .step');

    let currentStep = 0;

    const updateStepIndicator = () => {
        stepIndicators.forEach((indicator, index) => {
            indicator.classList.toggle('step-primary', index <= currentStep);
        });
    };

    const updateButtons = () => {
        prevBtn.classList.toggle('hidden', currentStep === 0);
        nextBtn.classList.toggle('hidden', currentStep >= steps.length - 1);
        submitBtn.classList.toggle('hidden', currentStep !== steps.length - 1);
    };

    const showStep = (stepIndex) => {
        steps.forEach((step, index) => {
            step.classList.toggle('hidden', index !== stepIndex);
        });
        currentStep = stepIndex;
        updateButtons();
        updateStepIndicator();
    };

    const validateStep = (stepIndex) => {
        const currentStepElement = steps[stepIndex];
        const inputs = currentStepElement.querySelectorAll('input[required], textarea[required], select[required]');
        let isValid = true;

        inputs.forEach(input => {
            if (!input.value.trim()) {
                isValid = false;
                input.classList.add('border-red-500');
            } else {
                input.classList.remove('border-red-500');
            }
        });
        return isValid;
    };

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (validateStep(currentStep)) {
                if (currentStep < steps.length - 1) {
                    showStep(currentStep + 1);
                }
            }
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentStep > 0) {
                showStep(currentStep - 1);
            }
        });
    }

    if (termsCheckbox && submitBtn) {
        termsCheckbox.addEventListener('change', () => {
            submitBtn.disabled = !termsCheckbox.checked;
        });
    }

    bookingForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (termsCheckbox && !termsCheckbox.checked) {
            alert('U moet akkoord gaan met de algemene voorwaarden.');
            return;
        }

        const originalButtonText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="loading loading-spinner"></span> Verzenden...';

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
                headers: { 'Accept': 'application/json' },
            });

            const result = await response.json();

            if (response.ok) {
                formMessages.innerHTML = `<div class="p-4 mb-4 text-sm text-green-700 bg-green-100 rounded-lg" role="alert">${result.message}</div>`;
                bookingForm.reset();
                showStep(0);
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
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalButtonText;
            if (termsCheckbox) {
                submitBtn.disabled = !termsCheckbox.checked;
            }
        }
    });

    // Initial setup
    showStep(0);
    if (submitBtn) {
        submitBtn.disabled = true;
    }
});