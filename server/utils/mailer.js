const nodemailer = require('nodemailer');

/**
 * Create Nodemailer transporter.
 * Uses Gmail App Password from .env — will throw if not configured.
 */
const createTransporter = () => {
  if (!process.env.GMAIL_USER || process.env.GMAIL_USER === 'your_gmail@gmail.com') {
    return null; // Not configured yet
  }
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
};

/**
 * Send an approval email to a newly verified donor.
 */
const sendApprovalEmail = async (to, firstName) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn('[Mailer] Gmail not configured — skipping approval email to:', to);
    return;
  }
  await transporter.sendMail({
    from: `"DonorCircle Team" <${process.env.GMAIL_USER}>`,
    to,
    subject: '🩸 You are now a Verified Donor on DonorCircle!',
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; padding: 40px; border-radius: 16px;">
        <h1 style="color: #9e2016; font-family: Manrope, sans-serif;">Congratulations, ${firstName}!</h1>
        <p style="color: #4e6073; font-size: 16px; line-height: 1.6;">
          Your medical report has been reviewed and approved by our clinical team. 
          You are now a <strong>verified, active donor</strong> on the DonorCircle network.
        </p>
        <div style="background: #fff; border-radius: 12px; padding: 20px; margin: 24px 0; border-left: 4px solid #9e2016;">
          <p style="margin: 0; color: #191c1d; font-weight: 600;">What happens next?</p>
          <ul style="color: #4e6073; margin-top: 8px;">
            <li>You will receive real-time alerts when patients near you need your blood type.</li>
            <li>Log in to your donor dashboard to manage your availability.</li>
            <li>Every donation saves up to 3 lives.</li>
          </ul>
        </div>
        <a href="http://localhost:5000/dashboard.html" 
           style="background: #9e2016; color: white; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: 700; display: inline-block;">
          Open Dashboard
        </a>
        <p style="color: #8d706c; font-size: 12px; margin-top: 32px;">© 2024 DonorCircle. The Clinical Editorial.</p>
      </div>
    `,
  });
};

/**
 * Send a rejection email to a donor with the reason.
 */
const sendRejectionEmail = async (to, firstName, reason) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn('[Mailer] Gmail not configured — skipping rejection email to:', to);
    return;
  }
  await transporter.sendMail({
    from: `"DonorCircle Team" <${process.env.GMAIL_USER}>`,
    to,
    subject: 'Update on Your DonorCircle Verification',
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; padding: 40px; border-radius: 16px;">
        <h1 style="color: #191c1d; font-family: Manrope, sans-serif;">Hi ${firstName},</h1>
        <p style="color: #4e6073; font-size: 16px; line-height: 1.6;">
          Thank you for registering on DonorCircle. After reviewing your submission, 
          our clinical team was unable to approve your donor profile at this time.
        </p>
        <div style="background: #ffdad6; border-radius: 12px; padding: 20px; margin: 24px 0; border-left: 4px solid #ba1a1a;">
          <p style="margin: 0; color: #93000a; font-weight: 600;">Reason:</p>
          <p style="color: #93000a; margin-top: 8px;">${reason || 'Documentation did not meet clinical standards.'}</p>
        </div>
        <p style="color: #4e6073;">You may resubmit your application with updated documentation. Our team will review it promptly.</p>
        <a href="http://localhost:5000/register.html" 
           style="background: #005875; color: white; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: 700; display: inline-block;">
          Resubmit Application
        </a>
        <p style="color: #8d706c; font-size: 12px; margin-top: 32px;">© 2024 DonorCircle. The Clinical Editorial.</p>
      </div>
    `,
  });
};

module.exports = { sendApprovalEmail, sendRejectionEmail };
