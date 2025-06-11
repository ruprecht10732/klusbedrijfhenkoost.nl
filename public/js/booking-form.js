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

        document.getElementById('serviceName').value = serviceName || '';
        document.getElementById('servicePrice').value = servicePrice || '';
        document.getElementById('servicePriceDescription').value = servicePriceDescription || '';

        bookingModal.classList.remove('hidden');
        bookingModal.classList.add('flex');
        document.body.style.overflow = 'hidden';

        // GA4 Event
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

    // --- Multi-Step Form Logic ---
    const bookingForm = document.getElementById('booking-form');
    if (!bookingForm) return;

    const steps = Array.from(bookingForm.querySelectorAll('[data-step]'));
    const stepIndicators = document.querySelectorAll('#form-steps .step');
    const nextBtn = document.getElementById('next-btn');
    const prevBtn = document.getElementById('prev-btn');
    const submitBtn = document.getElementById('submit-btn');
    const messagesDiv = document.getElementById('form-messages');
    let currentStep = 1;

    // Initialize Flatpickr
    const datePicker = document.getElementById("date-picker");
    if (datePicker) {
        datePicker.value = ''; // Clear potentially invalid pre-filled value before init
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

    const validateStep = (stepNumber) => {
        let isValid = true;
        const currentStepElement = document.querySelector(`[data-step="${stepNumber}"]`);
        currentStepElement.querySelectorAll('[required]').forEach(field => {
            clearFieldError(field);
            if (!field.value.trim()) {
                isValid = false;
                showFieldError(field, 'Dit veld is verplicht.');
            } else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value)) {
                isValid = false;
                showFieldError(field, 'Voer een geldig e-mailadres in.');
            } else if (field.pattern && !new RegExp(field.pattern).test(field.value)) {
                isValid = false;
                showFieldError(field, 'Voer een geldige waarde in (bijv. 1234 AB).');
            }
        });
        return isValid;
    };

    nextBtn.addEventListener('click', () => {
        if (validateStep(currentStep)) {
            // GA4 Event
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
        if (!validateStep(currentStep)) return;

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
        // The backend expects 'service-category' and 'service-type', let's add them
        formData.append('service-category', 'Specifieke Klus'); // Or derive from page if needed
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

                // GA4 Event
                if (typeof gtag_event === 'function') {
                    gtag_event('generate_lead');
                }

                bookingForm.reset();
                document.getElementById('photo-preview').innerHTML = '';
                setTimeout(() => {
                    showStep(1);
                    messagesDiv.innerHTML = '';
                    closeModal();
                }, 3000);
            } else {
                let errorMsg = result.message || 'Er is een onbekende fout opgetreden.';
                if (result.errors) {
                    errorMsg = Object.values(result.errors).join(' ');
                }
                messagesDiv.innerHTML = `<div class="alert alert-error">${errorMsg}</div>`;
                submitBtn.disabled = false;
                submitBtn.innerHTML = 'Aanvraag Versturen';
            }
        } catch (error) {
            messagesDiv.innerHTML = `<div class="alert alert-error">Er is een netwerkfout opgetreden. Probeer het later opnieuw.</div>`;
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Aanvraag Versturen';
        }
    });

    // Photo Preview Logic
    const photoInput = document.getElementById('photos');
    const photoPreview = document.getElementById('photo-preview');
    photoInput.addEventListener('change', () => {
        photoPreview.innerHTML = '';
        if (photoInput.files.length > 5) {
            alert('U kunt maximaal 5 foto\'s uploaden.');
            photoInput.value = ''; // Clear files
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

    // Initial setup
    showStep(1);
});