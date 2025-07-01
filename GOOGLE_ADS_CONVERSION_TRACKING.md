# Google Ads Conversion Tracking Setup

## Overview
This document describes the Google Ads conversion tracking implementation for klusbedrijfhenkoost.nl.

## Google Tag Configuration
The following tags are properly configured in `views/layouts/main.handlebars`:

- **Google Analytics**: `G-XLKQJ6MVPS`
- **Google Ads Conversion ID**: `AW-17238535982`
- **Conversion Action ID**: `AW-17238535982/Nt9xCNqykd8aEK7e_JtA` (Submit lead form)
- **Phone Conversion ID**: `AW-17238535982/WGExCNef-eIaEK7e_JtA` (Click to call)

## How Conversion Tracking Works

### 1. Form Submission Flow
All contact forms on the website follow this pattern:
1. User submits form
2. Form is processed by the server
3. User is redirected to `/thank-you` page
4. Conversion tracking fires on the thank-you page

### 2. Forms That Trigger Conversions
- Contact form (homepage and contact page)
- Conversational form (modal popup)
- Booking form (service booking)
- Quote request form (offerte page)
- Service-specific contact forms

### 3. Thank You Page Implementation
The thank you page (`views/thank-you.handlebars`) includes:
- Conversion tracking that fires when the page loads
- Retry mechanism in case gtag isn't ready yet (up to 5 seconds)
- Additional Google Analytics event for reporting
- Console logging for debugging

### 4. Conversion Data
Each conversion sends:
- **Conversion ID**: `AW-17238535982/Nt9xCNqykd8aEK7e_JtA`
- **Value**: 1.0
- **Currency**: EUR
- **Event Category**: engagement (for GA)
- **Event Label**: contact_form_completed (for GA)

## Testing
A test file is available at `/test-conversion-tracking.html` to verify that:
- gtag function is properly loaded
- Conversion tracking fires correctly
- Console logging works as expected

## Technical Implementation Details

### Why Thank You Page?
- **Consistency**: All forms redirect to the same page, ensuring uniform tracking
- **Reliability**: Avoids race conditions with form submissions
- **Simplicity**: Single point of conversion tracking reduces complexity
- **Accuracy**: Prevents double-counting from duplicate submissions

### Previous Approach (Removed)
Previously, conversion tracking was scattered across multiple JavaScript files:
- `public/js/contact-forms.js`
- `public/js/conversational-form.js`
- `public/js/booking-form.js`

This approach was problematic because forms redirect to thank-you page, meaning the JavaScript-based tracking wouldn't fire.

### Error Handling
The implementation includes:
- Retry mechanism for gtag loading
- Console logging for debugging
- Timeout to prevent infinite retries
- Fallback error reporting

## Monitoring & Verification

### What to Check in Google Ads
1. Go to Google Ads dashboard
2. Navigate to Conversions
3. Look for "Submit lead form" conversions
4. Verify conversion count matches form submissions

### Console Debugging
When testing, check browser console for:
- `✅ Conversion tracking fired on thank-you page` (success)
- `⚠️ Conversion tracking failed: gtag not available after 5 seconds` (failure)

### Google Analytics
Check for events with:
- **Event Category**: engagement
- **Event Label**: contact_form_completed

## Troubleshooting

### If Conversions Don't Appear
1. Check if gtag is loading correctly in browser dev tools
2. Verify the conversion ID matches Google Ads settings
3. Ensure forms are properly redirecting to `/thank-you`
4. Check console for error messages
5. Test with the `/test-conversion-tracking.html` file

### If Double Conversions Appear
1. Verify that JavaScript form handlers don't include conversion tracking
2. Check that thank-you page is only firing conversion once per visit
3. Consider implementing session-based deduplication if needed

## Maintenance Notes
- Conversion IDs are hardcoded in the thank-you page
- If Google Ads account changes, update the conversion ID
- If new forms are added, ensure they redirect to `/thank-you`
- Monitor for changes to Google's gtag implementation
