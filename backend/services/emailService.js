const nodemailer = require('nodemailer');
const { smtp, nodeEnv } = require('../config/env');

let transporter;

const isSmtpConfigured = () => Boolean(smtp.host && smtp.user && smtp.pass);

const logDevEmail = (to, subject, html) => {
  console.log(`[DEV EMAIL] To: ${to} | Subject: ${subject}\n${html}`);
};

const getTransporter = () => {
  if (transporter) return transporter;

  if (!isSmtpConfigured()) {
    if (nodeEnv === 'development') {
      console.warn('SMTP not configured — OTP emails will be logged to the console');
      return null;
    }
    throw new Error('SMTP configuration is missing');
  }

  transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
  });

  return transporter;
};

const sendEmail = async ({ to, subject, html }) => {
  if (nodeEnv === 'development' && !isSmtpConfigured()) {
    logDevEmail(to, subject, html);
    return { messageId: 'dev-mode' };
  }

  const mailOptions = {
    from: smtp.from,
    to,
    subject,
    html,
  };

  try {
    return await getTransporter().sendMail(mailOptions);
  } catch (err) {
    if (nodeEnv === 'development' && (err.code === 'EAUTH' || err.code === 'ESOCKET')) {
      console.warn(`SMTP failed (${err.code}) — logging email to console instead`);
      logDevEmail(to, subject, html);
      return { messageId: 'dev-mode-fallback' };
    }
    throw err;
  }
};

const sendOtpEmail = async (email, otp, purpose) => {
  let purposeLabel = 'Verification';
  if (purpose === 'email_verification') purposeLabel = 'Email Verification';
  else if (purpose === 'forgot_password') purposeLabel = 'Password Reset';
  else if (purpose === 'admin_transfer') purposeLabel = 'Administration Transfer';
  else if (purpose === 'password_change') purposeLabel = 'Password Change Verification';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Public Complaint Tracker</h2>
      <p>Your OTP for <strong>${purposeLabel}</strong> is:</p>
      <h1 style="letter-spacing: 8px; color: #2563eb;">${otp}</h1>
      <p>This OTP is valid for a limited time. Do not share it with anyone.</p>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: `${purposeLabel} OTP - Public Complaint Tracker`,
    html,
  });
};

module.exports = { sendEmail, sendOtpEmail };
