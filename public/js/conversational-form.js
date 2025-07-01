document.addEventListener('DOMContentLoaded', () => {
    const fabOpenModalBtn = document.getElementById('fab-open-modal');
    const modal = document.getElementById('conversational-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const form = document.getElementById('conversational-form');
    const progressBar = document.getElementById('progress-bar');

    if (!fabOpenModalBtn || !modal || !modalCloseBtn || !form || !progressBar) {
        console.error('Conversational form elements not found.');
        return;
    }

    const formState = {
        service: null,
        timeframe: null,
        budget: null,
        contact: {
            name: '',
            email: '',
            phone: ''
        },
        currentStep: 0,
        isSubmitting: false // Add flag to prevent double submissions
    };

    const steps = [
        {
            question: "Waar kunnen we u mee helpen?",
            key: "service",
            type: "radio",
            options: ["Timmerwerk", "Onderhoud & Reparatie", "Maatwerk", "Anders"]
        },
        {
            question: "Wat is de gewenste termijn voor dit project?",
            key: "timeframe",
            type: "radio",
            options: ["Zo snel mogelijk", "Deze maand", "Dit kwartaal", "Geen haast"]
        },
        {
            question: "Wat is uw geschatte budget?",
            key: "budget",
            type: "radio",
            options: ["Klein project (< €500)", "Medium project (€500 - €2500)", "Groot project (> €2500)"]
        },
        {
            question: "Bijna klaar! Hoe kunnen we u bereiken?",
            key: "contact",
            type: "text",
            fields: [
                { id: "name", placeholder: "Uw naam", required: true },
                { id: "email", placeholder: "E-mailadres", type: "email", required: true },
                { id: "phone", placeholder: "Telefoonnummer (optioneel)", type: "tel" }
            ]
        },
        {
            question: "Controleer uw aanvraag",
            type: "summary"
        }
    ];

    const openModal = () => {
        modal.classList.remove('hidden');
        document.body.classList.add('modal-open');
        renderStep();
    };

    const closeModal = () => {
        modal.classList.add('hidden');
        document.body.classList.remove('modal-open');
        formState.currentStep = 0; // Reset on close
        formState.isSubmitting = false; // Reset submission flag when modal closes
    };

    const renderStep = () => {
        form.innerHTML = '';
        const step = steps[formState.currentStep];
        const stepDiv = document.createElement('div');
        stepDiv.className = 'form-step';

        const question = document.createElement('h3');
        question.className = 'text-lg font-semibold mb-4 text-gray-700';
        question.textContent = step.question;
        stepDiv.appendChild(question);

        if (step.type === 'radio') {
            step.options.forEach(option => {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = option;
                button.className = 'w-full text-left p-3 my-2 border rounded-lg hover:bg-orange-100 hover:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500';
                button.addEventListener('click', () => {
                    formState[step.key] = option;
                    nextStep();
                });
                stepDiv.appendChild(button);
            });
        } else if (step.type === 'text') {
            step.fields.forEach(field => {
                const input = document.createElement('input');
                input.type = field.type || 'text';
                input.id = `form-${field.id}`;
                input.placeholder = field.placeholder;
                input.required = field.required;
                input.className = 'w-full p-3 my-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500';
                input.value = formState.contact[field.id] || '';
                stepDiv.appendChild(input);
            });
            const nextButton = document.createElement('button');
            nextButton.type = 'button';
            nextButton.textContent = 'Volgende';
            nextButton.className = 'w-full mt-4 p-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600';
            nextButton.addEventListener('click', () => {
                let valid = true;
                step.fields.forEach(field => {
                    const input = document.getElementById(`form-${field.id}`);
                    if (input.required && !input.value.trim()) {
                        valid = false;
                    }
                    formState.contact[field.id] = input.value.trim();
                });
                if (valid) {
                    nextStep();
                }
            });
            stepDiv.appendChild(nextButton);
        } else if (step.type === 'summary') {
            const summaryHtml = `
                <div class="text-gray-700 space-y-2">
                    <p><strong>Dienst:</strong> ${formState.service}</p>
                    <p><strong>Termijn:</strong> ${formState.timeframe}</p>
                    <p><strong>Budget:</strong> ${formState.budget}</p>
                    <p><strong>Naam:</strong> ${formState.contact.name}</p>
                    <p><strong>Email:</strong> ${formState.contact.email}</p>
                    <p><strong>Telefoon:</strong> ${formState.contact.phone || 'N.v.t.'}</p>
                </div>
                <button id="submit-form" type="button" class="w-full mt-6 p-3 bg-green-500 text-white rounded-lg hover:bg-green-600">Verstuur Aanvraag</button>
            `;
            stepDiv.innerHTML = summaryHtml;
            // Remove any existing event listeners before adding new one
            const submitBtn = stepDiv.querySelector('#submit-form');
            submitBtn.addEventListener('click', submitForm, { once: true }); // Use once option to prevent multiple listeners
        }

        form.appendChild(stepDiv);
        updateProgress();
    };

    const nextStep = () => {
        if (formState.currentStep < steps.length - 1) {
            formState.currentStep++;
            renderStep();
        }
    };

    const updateProgress = () => {
        const progress = ((formState.currentStep + 1) / steps.length) * 100;
        progressBar.style.width = `${progress}%`;
    };

    const submitForm = async () => {
        // Prevent double submissions using formState flag
        if (formState.isSubmitting) {
            return;
        }

        const submitButton = document.getElementById('submit-form');
        if (!submitButton || submitButton.disabled) {
            return;
        }

        formState.isSubmitting = true;
        submitButton.disabled = true;
        submitButton.textContent = 'Bezig met versturen...';

        try {
            const response = await fetch('/api/contact-form', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    service: formState.service,
                    timeframe: formState.timeframe,
                    budget: formState.budget,
                    name: formState.contact.name,
                    email: formState.contact.email,
                    phone: formState.contact.phone,
                }),
            });

            const result = await response.json();

            if (response.ok && result.success) {
                // Show success state briefly before redirect for consistency
                submitButton.textContent = 'Succesvol verzonden!';
                submitButton.classList.remove('bg-green-500', 'hover:bg-green-600');
                submitButton.classList.add('bg-green-600');

                // Conversion tracking is handled on the thank-you page
                // to ensure proper tracking regardless of form submission method

                // Redirect after brief delay for consistent user experience
                setTimeout(() => {
                    const redirectUrl = result.redirectUrl || '/thank-you';
                    window.location.href = redirectUrl;
                }, 1500);
            } else {
                alert(result.message || 'Er is een fout opgetreden. Probeer het opnieuw.');
                formState.isSubmitting = false; // Reset flag on error
                submitButton.disabled = false;
                submitButton.textContent = 'Verstuur Aanvraag';
            }
        } catch (error) {
            console.error('Submission error:', error);
            alert('Er is een netwerkfout opgetreden. Controleer uw verbinding.');
            formState.isSubmitting = false; // Reset flag on error
            submitButton.disabled = false;
            submitButton.textContent = 'Verstuur Aanvraag';
        }
    };

    fabOpenModalBtn.addEventListener('click', openModal);
    modalCloseBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
});