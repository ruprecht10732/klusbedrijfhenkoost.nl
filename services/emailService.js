const Brevo = require('@getbrevo/brevo');
const fs = require('fs').promises;

// Configure API key authorization: api-key
const apiInstance = new Brevo.TransactionalEmailsApi();

// Configure API key authorization directly on the instance
const apiKey = apiInstance.authentications['apiKey'];
apiKey.apiKey = process.env.BREVO_API_KEY;

/**
 * Sends a transactional email using the Brevo API.
 * @param {object} options - Email options.
 * @param {Array<{email: string, name?: string}>} options.to - Recipient(s).
 * @param {string} options.subject - Email subject.
 * @param {string} options.htmlContent - HTML content of the email.
 * @param {{name: string, email: string}} options.sender - Sender information.
 * @param {{name: string, email: string}} [options.replyTo] - Reply-to information.
 * @param {object} [options.params] - Parameters for personalization.
 * @param {Array<object>} [options.attachments] - File attachments. Each object should be a multer file object.
 * @returns {Promise<object>} - The result from the Brevo API.
 */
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
        const fileContent = await fs.readFile(file.path);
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

module.exports = {
  sendTransactionalEmail,
};