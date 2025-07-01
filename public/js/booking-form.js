document.addEventListener('DOMContentLoaded', function () {
    const bookingModal = document.getElementById('bookingModal');
    if (!bookingModal) return;


    const openBookingModalBtns = document.querySelectorAll('#open-booking-modal, #open-booking-modal-sidebar, #open-booking-modal-process, #floatingBookingBtn button');
    const closeBookingModalBtn = document.getElementById('closeBookingModalBtn');

    const openModal = (btn) => {
        const serviceName = btn.dataset.serviceName;
        const servicePrice = btn.dataset.servicePrice;
        const servicePriceDescription = btn.dataset.servicePriceDescription;

        document.getElementById('serviceName').value = serviceName || '';
        document.getElementById('servicePrice').value = servicePrice || '';
        document.getElementById('servicePriceDescription').value = servicePriceDescription || '';

        bookingModal.classList.remove('hidden');
        bookingModal.classList.add('flex');
        document.body.style.overflow = 'hidden';


        if (typeof gtag_event === 'function') {
            gtag_event('begin_booking');
        }
    };

    const closeModal = () => {
        bookingModal.classList.add('hidden');
        bookingModal.classList.remove('flex');
        document.body.style.overflow = 'auto';
    };

    openBookingModalBtns.forEach(btn => {
        btn.addEventListener('click', () => openModal(btn));
    });

    if (closeBookingModalBtn) {
        closeBookingModalBtn.addEventListener('click', closeModal);
    }

    bookingModal.addEventListener('click', (event) => {
        if (event.target === bookingModal && window.innerWidth >= 768) {
            closeModal();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !bookingModal.classList.contains('hidden')) {
            closeModal();
        }
    });


    const bookingForm = document.getElementById('booking-form');
    if (!bookingForm) return;

    const steps = Array.from(bookingForm.querySelectorAll('[data-step]'));
    const stepIndicators = document.querySelectorAll('#form-steps .step');
    const nextBtn = document.getElementById('next-btn');
    const prevBtn = document.getElementById('prev-btn');
    const submitBtn = document.getElementById('submit-btn');
    const messagesDiv = document.getElementById('form-messages');
    let currentStep = 1;
    let isSubmitting = false; // Add flag to prevent double submissions

    const resetSubmitButton = () => {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Aanvraag Versturen';
        isSubmitting = false; // Reset flag
    };


    const datePicker = document.getElementById("date-picker");
    if (datePicker) {
        datePicker.value = '';
        flatpickr(datePicker, {
            locale: "nl",
            minDate: "today",
            dateFormat: "Y-m-d",
        });
    }

    const updateButtons = () => {
        prevBtn.classList.toggle('hidden', currentStep === 1);
        nextBtn.classList.toggle('hidden', currentStep === steps.length);
        submitBtn.classList.toggle('hidden', currentStep !== steps.length);
    };

    const showStep = (stepNumber) => {
        steps.forEach(step => {
            step.classList.toggle('hidden', parseInt(step.dataset.step) !== stepNumber);
        });
        stepIndicators.forEach(indicator => {
            indicator.classList.toggle('step-primary', parseInt(indicator.dataset.stepId) <= stepNumber);
        });
        currentStep = stepNumber;
        updateButtons();
    };

    const showFieldError = (field, message) => {
        const errorDiv = field.parentElement.querySelector('.error-message');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.classList.remove('hidden');
        }
        field.classList.add('input-error');
    };

    const clearFieldError = (field) => {
        const errorDiv = field.parentElement.querySelector('.error-message');
        if (errorDiv) {
            errorDiv.textContent = '';
            errorDiv.classList.add('hidden');
        }
        field.classList.remove('input-error');
    };

    const trackValidationError = (field, errorType) => {
        if (typeof gtag_event === 'function') {
            gtag_event('form_validation_error', {
                form_id: 'booking-form',
                field_id: field.id,
                error_type: errorType
            });
        }
    };

    const validateStep = (stepNumber) => {
        let isValid = true;
        const currentStepElement = document.querySelector(`[data-step="${stepNumber}"]`);
        currentStepElement.querySelectorAll('[required], [type="email"], [pattern]').forEach(field => {
            clearFieldError(field);

            const validations = [{
                condition: field.required && !field.value.trim(),
                message: 'Dit veld is verplicht.',
                errorType: 'required'
            }, {
                condition: field.type === 'email' && field.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value),
                message: 'Voer een geldig e-mailadres in.',
                errorType: 'invalid_email'
            }, {
                condition: field.pattern && field.value.trim() && !new RegExp(field.pattern).test(field.value),
                message: 'Voer een geldige waarde in (bijv. 1234 AB).',
                errorType: 'pattern_mismatch'
            }];

            for (const validation of validations) {
                if (validation.condition) {
                    isValid = false;
                    showFieldError(field, validation.message);
                    trackValidationError(field, validation.errorType);
                    break;
                }
            }
        });
        return isValid;
    };

    nextBtn.addEventListener('click', () => {
        if (validateStep(currentStep)) {

            if (typeof gtag_event === 'function') {
                gtag_event('booking_progress', {
                    step: currentStep
                });
            }
            showStep(currentStep + 1);
        }
    });

    prevBtn.addEventListener('click', () => {
        showStep(currentStep - 1);
    });

    document.querySelectorAll('.time-slot-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            document.querySelectorAll('.time-slot-btn').forEach(b => b.classList.remove('btn-primary'));
            this.classList.add('btn-primary');
            document.getElementById('selected-time').value = this.dataset.time;
            clearFieldError(document.getElementById('selected-time'));
        });
    });

    bookingForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Prevent double submissions
        if (isSubmitting || !validateStep(currentStep)) {
            return;
        }

        isSubmitting = true;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="loading loading-spinner"></span> Verzenden...';
        messagesDiv.innerHTML = '';

        const formData = new FormData(bookingForm);
        const streetName = formData.get('streetName');
        const houseNumber = formData.get('houseNumber');
        if (streetName && houseNumber) {
            formData.set('address', `${streetName} ${houseNumber}`);
        }
        formData.delete('streetName');
        formData.delete('houseNumber');

        formData.append('service-category', 'Specifieke Klus');
        formData.append('service-type', document.getElementById('serviceName').value);


        try {
            const response = await fetch('/boeken', {
                method: 'POST',
                body: formData,
                headers: { 'Accept': 'application/json' },
            });
            const result = await response.json();

            if (response.ok) {
                messagesDiv.innerHTML = `<div class="alert alert-success">${result.message}</div>`;

                // Conversion tracking is handled on the thank-you page
                // to ensure proper tracking regardless of form submission method
                if (typeof gtag_event === 'function') {
                    gtag_event('generate_lead');
                }

                bookingForm.reset();
                document.getElementById('photo-preview').innerHTML = '';
                setTimeout(() => {
                    showStep(1);
                    messagesDiv.innerHTML = '';
                    closeModal();
                    // Redirect to thank-you page for consistent user experience
                    const redirectUrl = result.redirectUrl || '/thank-you';
                    window.location.href = redirectUrl;
                }, 3000);
            } else {
                let errorMsg = result.message || 'Er is een onbekende fout opgetreden.';
                if (result.errors) {
                    errorMsg = Object.values(result.errors).join(' ');
                }
                messagesDiv.innerHTML = `<div class="alert alert-error">${errorMsg}</div>`;
                resetSubmitButton();
            }
        } catch (error) {
            messagesDiv.innerHTML = `<div class="alert alert-error">Er is een netwerkfout opgetreden. Probeer het later opnieuw.</div>`;
            resetSubmitButton();
        }
    });


    const photoInput = document.getElementById('photos');
    const photoPreview = document.getElementById('photo-preview');
    photoInput.addEventListener('change', () => {
        photoPreview.innerHTML = '';
        if (photoInput.files.length > 5) {
            alert('U kunt maximaal 5 foto\'s uploaden.');
            photoInput.value = '';
            return;
        }
        Array.from(photoInput.files).forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const div = document.createElement('div');
                div.className = 'relative w-full h-24';
                div.innerHTML = `<img src="${e.target.result}" class="w-full h-full object-cover rounded-lg border">`;
                photoPreview.appendChild(div);
            };
            reader.readAsDataURL(file);
        });
    });


    showStep(1);
});