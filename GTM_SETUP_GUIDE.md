# Google Tag Manager Setup Guide for Enhanced Google Ads Tracking

## Overview
This guide will help you configure Google Tag Manager (GTM) to send rich data to Google Ads for better conversion tracking and optimization.

## Your GTM Container ID: `GTM-KNJ5Q9VD`

## 1. Variables to Create in GTM

### Built-in Variables (Enable these)
- Page URL
- Page Path  
- Page Title
- Click Element
- Click Text
- Click URL

### Custom Variables

#### 1.1 DataLayer Variables
Create these Custom Variables (Type: Data Layer Variable):

```
Variable Name: DL - Event
Data Layer Variable Name: event

Variable Name: DL - Form Type  
Data Layer Variable Name: form_type

Variable Name: DL - Service Type
Data Layer Variable Name: service_type

Variable Name: DL - Customer Location
Data Layer Variable Name: customer_location

Variable Name: DL - Conversion Value
Data Layer Variable Name: conversion_value

Variable Name: DL - Currency
Data Layer Variable Name: currency

Variable Name: DL - Click Location
Data Layer Variable Name: click_location
```

#### 1.2 Google Ads Conversion IDs
Create these Constant Variables:

```
Variable Name: Google Ads ID
Value: AW-17238535982

Variable Name: Form Conversion ID
Value: AW-17238535982/Nt9xCNqykd8aEK7e_JtA

Variable Name: Phone Conversion ID  
Value: AW-17238535982/WGExCNef-eIaEK7e_JtA
```

## 2. Triggers to Create

### 2.1 Form Submission Trigger
```
Trigger Type: Custom Event
Event Name: form_submission
Trigger Name: Form Submission
```

### 2.2 Phone Click Trigger
```
Trigger Type: Custom Event
Event Name: phone_click
Trigger Name: Phone Click
```

### 2.3 Page View Trigger (Default)
Use the built-in "All Pages" trigger for Google Analytics.

## 3. Tags to Create

### 3.1 Google Analytics 4 Configuration
```
Tag Type: Google Analytics: GA4 Configuration
Tag Name: GA4 Config
Measurement ID: G-XLKQJ6MVPS
Trigger: All Pages

Configuration Settings:
- custom_map.service_type = {{DL - Service Type}}
- custom_map.form_type = {{DL - Form Type}}
- custom_map.customer_location = {{DL - Customer Location}}
```

### 3.2 Google Ads Conversion - Form Submission
```
Tag Type: Google Ads: Google Ads Conversion Tracking
Tag Name: Google Ads - Form Conversion
Conversion ID: {{Google Ads ID}}
Conversion Label: Nt9xCNqykd8aEK7e_JtA
Conversion Value: {{DL - Conversion Value}}
Currency Code: {{DL - Currency}}
Trigger: Form Submission

Additional Settings:
- Order ID: Leave blank (for lead gen)
- Transaction ID: Leave blank
```

### 3.3 Google Ads Conversion - Phone Click
```
Tag Type: Google Ads: Google Ads Conversion Tracking  
Tag Name: Google Ads - Phone Conversion
Conversion ID: {{Google Ads ID}}
Conversion Label: WGExCNef-eIaEK7e_JtA
Conversion Value: 25
Currency Code: EUR
Trigger: Phone Click
```

### 3.4 Enhanced GA4 Events
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Form Submission Enhanced
Measurement ID: G-XLKQJ6MVPS
Event Name: form_submit
Trigger: Form Submission

Parameters:
- form_type: {{DL - Form Type}}
- service_type: {{DL - Service Type}}  
- customer_location: {{DL - Customer Location}}
- value: {{DL - Conversion Value}}
- currency: {{DL - Currency}}
```

```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Phone Click Enhanced  
Measurement ID: G-XLKQJ6MVPS
Event Name: phone_call
Trigger: Phone Click

Parameters:
- click_location: {{DL - Click Location}}
- value: 25
- currency: EUR
```

## 4. Enhanced Conversion Setup (Recommended)

### 4.1 Enable Enhanced Conversions in Google Ads
1. Go to Google Ads → Tools & Settings → Conversions
2. Select your conversion action
3. Edit Settings → Enhanced Conversions
4. Enable "Turn on enhanced conversions"

### 4.2 Add Enhanced Conversion Tag
```
Tag Type: Google Ads: Google Ads Conversion Tracking
Tag Name: Google Ads - Enhanced Form Conversion
Conversion ID: {{Google Ads ID}}
Conversion Label: Nt9xCNqykd8aEK7e_JtA
Conversion Value: {{DL - Conversion Value}}
Currency Code: {{DL - Currency}}
Trigger: Form Submission

Enhanced Conversions:
✓ Enable Enhanced Conversions
User Data Source: Code
User Data Variables:
- Email: {{DL - Email}} (you'll need to add this dataLayer variable)
- Phone: {{DL - Phone}} (you'll need to add this dataLayer variable)
```

## 5. Testing & Debugging

### 5.1 GTM Preview Mode
1. In GTM, click "Preview"
2. Enter your website URL
3. Test all forms and phone clicks
4. Verify dataLayer events fire correctly

### 5.2 Google Tag Assistant
Install Google Tag Assistant Chrome extension to verify:
- GTM container loads
- GA4 events fire
- Google Ads conversions trigger

### 5.3 Google Ads Conversion Testing
In Google Ads:
1. Go to Tools & Settings → Conversions
2. Check "Status" column for your conversions
3. Look for "Recording conversions" status

## 6. Additional Enhancements

### 6.1 Add More DataLayer Variables
Update your website code to push additional data:

```javascript
// Enhanced form submission with more data
function pushFormSubmission(formType, serviceType, location, email, phone) {
    window.dataLayer.push({
        'event': 'form_submission',
        'form_type': formType || 'contact_form',
        'service_type': serviceType || 'general', 
        'customer_location': location || 'unknown',
        'conversion_value': 50,
        'currency': 'EUR',
        'email': email, // For enhanced conversions
        'phone': phone, // For enhanced conversions
        'timestamp': new Date().toISOString()
    });
}
```

### 6.2 Audience Building
Create Custom Audiences in Google Ads based on:
- Service type interest
- Form completion behavior  
- Location data
- Engagement level

### 6.3 Smart Bidding Optimization
With rich conversion data, enable:
- Target CPA bidding
- Target ROAS bidding
- Maximize conversions with target CPA

## 7. Data Quality Checks

### Monthly Reviews
- Check conversion volume vs. actual leads
- Verify attribution accuracy
- Review audience performance
- Analyze conversion paths

### Key Metrics to Monitor
- Conversion rate by service type
- Cost per conversion by form type
- Quality score impact
- Enhanced conversion match rate

## 8. Troubleshooting

### Common Issues
1. **No conversions showing**: Check trigger conditions
2. **Double conversions**: Review tag firing rules
3. **Low enhanced conversion match**: Improve email/phone data quality
4. **Attribution gaps**: Verify cross-domain tracking

### Debug Tools
- GTM Preview Mode
- Google Analytics 4 DebugView  
- Google Ads Conversion Tracking Test
- Browser Developer Tools (Network tab)

## Implementation Priority

### Phase 1 (Immediate)
✅ GTM container with basic tracking
✅ Form submission conversions
✅ Phone click conversions

### Phase 2 (This Week)  
⏳ Enhanced conversions setup
⏳ GA4 enhanced events
⏳ Custom audiences creation

### Phase 3 (Next Week)
⭕ Smart bidding migration
⭕ Cross-domain tracking (if needed)
⭕ Advanced attribution modeling

This setup will provide Google Ads with much richer data for optimization while maintaining measurement accuracy.
