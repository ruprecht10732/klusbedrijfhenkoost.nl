

const fs = require('fs');
const path = require('path');


const bookingFormJsContent = fs.readFileSync(path.resolve(__dirname, '../public/js/booking-form.js'), 'utf8');




const startIndex = bookingFormJsContent.indexOf('const trackValidationError');
const validateStepStartIndex = bookingFormJsContent.indexOf('const validateStep', startIndex);
const endIndex = bookingFormJsContent.indexOf('};', validateStepStartIndex) + 2;
const functionsString = bookingFormJsContent.substring(startIndex, endIndex);



let showFieldError = () => { };
let clearFieldError = () => { };

const validateStep = (() => {

    showFieldError = jest.fn();
    clearFieldError = jest.fn();



    return eval(`
        ${functionsString}
        validateStep
    `);
})();


describe('Booking Form Analytics Tracking', () => {
    let gtag_event;

    beforeEach(() => {

        global.gtag_event = jest.fn();
        gtag_event = global.gtag_event;


        showFieldError.mockClear();
        clearFieldError.mockClear();
    });

    const setupDOM = (fields) => {
        let fieldsHTML = '';
        fields.forEach(field => {
            fieldsHTML += `
                <div class="form-control">
                    <label class="label" for="${field.id}">
                        <span class="label-text">${field.label}</span>
                    </label>
                    <input
                        type="${field.type || 'text'}"
                        id="${field.id}"
                        name="${field.id}"
                        class="input input-bordered"
                        value="${field.value || ''}"
                        ${field.required ? 'required' : ''}
                        ${field.pattern ? `pattern="${field.pattern}"` : ''}
                    />
                    <div class="error-message text-red-500 text-sm mt-1 hidden"></div>
                </div>
            `;
        });

        document.body.innerHTML = `
            <div data-step="1">
                ${fieldsHTML}
            </div>
        `;
    };


    test('should trigger "form_validation_error" for an empty required field', () => {
        setupDOM([{
            id: 'test-field',
            label: 'Test Field',
            required: true,
            value: ''
        }]);

        validateStep(1);

        expect(gtag_event).toHaveBeenCalledWith('form_validation_error', {
            form_id: 'booking-form',
            field_id: 'test-field',
            error_type: 'required',
        });
    });


    test('should trigger "form_validation_error" for an invalid email', () => {
        setupDOM([{
            id: 'email-field',
            label: 'Email',
            type: 'email',
            required: true,
            value: 'invalid-email'
        }]);

        validateStep(1);

        expect(gtag_event).toHaveBeenCalledWith('form_validation_error', {
            form_id: 'booking-form',
            field_id: 'email-field',
            error_type: 'invalid_email',
        });
    });


    test('should trigger "form_validation_error" for a pattern mismatch', () => {
        setupDOM([{
            id: 'postcode-field',
            label: 'Postcode',
            required: true,
            pattern: '^[1-9][0-9]{3}\\s?[A-Z]{2}$',
            value: '12345'
        }]);

        validateStep(1);

        expect(gtag_event).toHaveBeenCalledWith('form_validation_error', {
            form_id: 'booking-form',
            field_id: 'postcode-field',
            error_type: 'pattern_mismatch',
        });
    });


    test('should not send event and not throw error if gtag_event is not defined', () => {
        setupDOM([{
            id: 'another-field',
            label: 'Another Field',
            required: true,
            value: ''
        }]);


        global.gtag_event = undefined;


        expect(() => validateStep(1)).not.toThrow();
    });
});