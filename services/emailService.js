const Brevo = require('@getbrevo/brevo');
const fs = require('fs');
const path = require('path');
const Handlebars = require('handlebars');

const apiInstance = new Brevo.TransactionalEmailsApi();

const apiKey = apiInstance.authentications['apiKey'];
apiKey.apiKey = process.env.BREVO_API_KEY;

let compiledContactTemplate, compiledBookingCustomerTemplate, compiledBookingAdminTemplate, compiledConversationalTemplate, compiledContactConfirmationTemplate, compiledMultiStepQuoteTemplate;

const initEmailTemplates = () => {
  try {
    const contactTemplatePath = path.join(__dirname, '..', 'views', 'emails', 'contact-submission.handlebars');
    const contactEmailTemplate = fs.readFileSync(contactTemplatePath, 'utf8');
    compiledContactTemplate = Handlebars.compile(contactEmailTemplate);
    console.log("Contact email template compiled successfully.");

    const bookingCustomerPath = path.join(__dirname, '..', 'views', 'emails', 'booking-confirmation-customer.handlebars');
    const bookingCustomerTemplate = fs.readFileSync(bookingCustomerPath, 'utf8');
    compiledBookingCustomerTemplate = Handlebars.compile(bookingCustomerTemplate);
    console.log("Booking confirmation customer template compiled successfully.");

    const bookingAdminPath = path.join(__dirname, '..', 'views', 'emails', 'new-booking-admin.handlebars');
    const bookingAdminTemplate = fs.readFileSync(bookingAdminPath, 'utf8');
    compiledBookingAdminTemplate = Handlebars.compile(bookingAdminTemplate);
    console.log("New booking admin template compiled successfully.");

    const conversationalTemplatePath = path.join(__dirname, '..', 'views', 'emails', 'conversational-form-submission.handlebars');
    const conversationalEmailTemplate = fs.readFileSync(conversationalTemplatePath, 'utf8');
    compiledConversationalTemplate = Handlebars.compile(conversationalEmailTemplate);
    console.log("Conversational form submission email template compiled successfully.");

    const contactConfirmationTemplatePath = path.join(__dirname, '..', 'views', 'emails', 'contact-confirmation-customer.handlebars');
    const contactConfirmationEmailTemplate = fs.readFileSync(contactConfirmationTemplatePath, 'utf8');
    compiledContactConfirmationTemplate = Handlebars.compile(contactConfirmationEmailTemplate);
    console.log("Contact confirmation email template compiled successfully.");
    
    const multiStepQuoteTemplatePath = path.join(__dirname, '..', 'views', 'emails', 'multi-step-quote.handlebars');
    const multiStepQuoteEmailTemplate = fs.readFileSync(multiStepQuoteTemplatePath, 'utf8');
    compiledMultiStepQuoteTemplate = Handlebars.compile(multiStepQuoteEmailTemplate);
    console.log("Multi-step quote email template compiled successfully.");
  } catch (err) {
    console.error("FATAL ERROR: Could not load or compile an email template. Exiting.", err);
    process.exit(1);
  }
};

async function sendTransactionalEmail(options) {
  const { to, subject, htmlContent, sender, replyTo, params, attachments } = options;

  if (!to || !subject || !htmlContent || !sender) {
    throw new Error('Missing required email options: to, subject, htmlContent, sender');
  }

  const sendSmtpEmail = new Brevo.SendSmtpEmail();

  sendSmtpEmail.subject = subject;
  sendSmtpEmail.htmlContent = htmlContent;
  sendSmtpEmail.sender = sender;
  sendSmtpEmail.to = to;
  if (replyTo) {
    sendSmtpEmail.replyTo = replyTo;
  }
  if (params) {
    sendSmtpEmail.params = params;
  }

  if (attachments && attachments.length > 0) {
    sendSmtpEmail.attachment = await Promise.all(
      attachments.map(async (file) => {
        const fileContent = await fs.promises.readFile(file.path);
        return {
          name: file.originalname,
          content: fileContent.toString('base64'),
        };
      })
    );
  }

  try {
    const data = await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log('Email sent successfully. API called successfully. Returned data: ' + JSON.stringify(data));
    return data;
  } catch (error) {
    console.error('Error sending email via Brevo:', error);
    throw error;
  }
}

const getCompiledContactTemplate = () => compiledContactTemplate;
const getCompiledBookingCustomerTemplate = () => compiledBookingCustomerTemplate;
const getCompiledBookingAdminTemplate = () => compiledBookingAdminTemplate;
const getCompiledConversationalTemplate = () => compiledConversationalTemplate;
const getCompiledContactConfirmationTemplate = () => compiledContactConfirmationTemplate;
const getCompiledMultiStepQuoteTemplate = () => compiledMultiStepQuoteTemplate;

module.exports = {
  initEmailTemplates,
  sendTransactionalEmail,
  getCompiledContactTemplate,
  getCompiledBookingCustomerTemplate,
  getCompiledBookingAdminTemplate,
  getCompiledConversationalTemplate,
  getCompiledContactConfirmationTemplate,
  getCompiledMultiStepQuoteTemplate,
};