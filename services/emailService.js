const Brevo = require('@getbrevo/brevo'); // Reverted to standard import
// Configure API key authorization: api-key
// Instantiate the correct API instance first
const apiInstance = new Brevo.TransactionalEmailsApi();

// Configure API key authorization directly on the instance
const apiKey = apiInstance.authentications['apiKey']; // Use 'apiKey' as per npm example
apiKey.apiKey = process.env.BREVO_API_KEY;

/**
 * Sends a transactional email using the Brevo API.
 * @param {object} options - Email options.
 * @param {Array<{email: string, name?: string}>} options.to - Recipient(s). Example: [{ email: 'recipient@example.com', name: 'Recipient Name' }]
 * @param {string} options.subject - Email subject.
 * @param {string} options.htmlContent - HTML content of the email.
 * @param {{name: string, email: string}} options.sender - Sender information. Example: { name: 'Henk Oost', email: 'info@klusbedrijfhenkoost.nl' }
 * @param {{name: string, email: string}} [options.replyTo] - Reply-to information (optional). Example: { name: 'Support', email: 'support@klusbedrijfhenkoost.nl' }
 * @param {object} [options.params] - Parameters for personalization (optional). Example: { greeting: 'Hi', name: 'John Doe' }
 * @returns {Promise<object>} - The result from the Brevo API.
 */
async function sendTransactionalEmail(options) {
  const { to, subject, htmlContent, sender, replyTo, params } = options;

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

  try {
    const data = await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log('Email sent successfully. API called successfully. Returned data: ' + JSON.stringify(data));
    return data;
  } catch (error) {
    // Log the full error object for better diagnostics
    console.error('Error sending email via Brevo:', error);
    // Rethrow or handle the error as needed for the application flow
    throw error;
  }
}

module.exports = {
  sendTransactionalEmail,
};