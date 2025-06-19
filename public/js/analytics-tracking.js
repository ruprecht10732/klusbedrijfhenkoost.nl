
function gtag_event(eventName, eventParams) {
    if (typeof gtag === 'function') {
        gtag('event', eventName, eventParams);
    } else {
        console.log(`GTM not available. Event: ${eventName}`, eventParams);
    }
}

document.addEventListener('DOMContentLoaded', function () {

    document.body.addEventListener('click', function (e) {
        if (e.target.matches('[data-ga-event="contact_click"]')) {
            const contactMethod = e.target.dataset.gaLabel;
            gtag_event('contact_click', {
                event_category: 'Contact',
                event_label: contactMethod,
            });
        }
    });


    document.body.addEventListener('click', function (e) {
        if (e.target.matches('[data-ga-event="cta_click"]')) {
            const ctaType = e.target.dataset.gaLabel;
            const ctaLocation = e.target.dataset.gaLocation;
            gtag_event('cta_click', {
                event_category: 'CTA',
                event_label: ctaType,
                event_location: ctaLocation,
            });
        }
    });


    document.body.addEventListener('click', function (e) {
        const serviceLink = e.target.closest('[data-ga-event="view_service_details"]');
        if (serviceLink) {
            const serviceName = serviceLink.dataset.gaLabel;
            gtag_event('view_service_details', {
                event_category: 'Services',
                event_label: serviceName,
            });
        }
    });
});