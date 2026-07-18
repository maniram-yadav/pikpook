import nodemailer, { Transporter } from 'nodemailer';
import { config } from '../config';
import { createLogger } from '../config/logger';

const logger = createLogger('email-service');

let transporter: Transporter | null = null;

function createSmtpTransporter(): Transporter {
  return nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.secure,
    auth: {
      user: config.email.user,
      pass: config.email.password,
    },
  });
}

// Gmail API OAuth2 — nodemailer mints and caches its own access token from the
// refresh token on each send, so no accessToken (or the googleapis package) is needed here.
function createOAuth2Transporter(): Transporter {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      type: 'OAuth2',
      user: config.email.user,
      clientId: config.email.gmailClientId,
      clientSecret: config.email.gmailClientSecret,
      refreshToken: config.email.gmailRefreshToken,
    },
  });
}

function getTransporter(): Transporter {
  if (!transporter) {
    transporter =
      config.email.strategy === 'oauth2' ? createOAuth2Transporter() : createSmtpTransporter();
  }
  return transporter;
}

function isConfigured(): boolean {
  if (!config.email.user) return false;
  if (config.email.strategy === 'oauth2') {
    return !!(config.email.gmailClientId && config.email.gmailClientSecret && config.email.gmailRefreshToken);
  }
  return !!config.email.password;
}

async function sendMail(to: string, subject: string, html: string, replyTo?: string): Promise<void> {
  await getTransporter().sendMail({
    from: `"${config.email.fromName}" <${config.email.user}>`,
    to,
    subject,
    html,
    replyTo,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const layout = (title: string, bodyHtml: string): string => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    <h2 style="color: #4f46e5;">${title}</h2>
    ${bodyHtml}
    <br/>
    <p style="color: #666;">-- The ${config.email.fromName} Team</p>
  </div>`;

export const emailService = {
  async sendVerificationOtpEmail(name: string, email: string, otp: string): Promise<void> {
    if (!isConfigured()) {
      logger.warn('Email not configured — skipping verification OTP email', { email });
      return;
    }
    try {
      await sendMail(
        email,
        `Verify your ${config.email.fromName} email address`,
        layout(
          `Welcome, ${name}!`,
          `<p>Use the code below to verify your email address and activate your account. It expires in <strong>10 minutes</strong>.</p>
           <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; text-align: center;
                       background: #f4f4f4; padding: 20px; border-radius: 8px; margin: 20px 0;">
             ${otp}
           </div>
           <p>If you didn't create this account, you can safely ignore this email.</p>`,
        ),
      );
      logger.info('Verification OTP email sent', { email });
    } catch (error) {
      logger.error('Failed to send verification OTP email', { email, error });
      throw error;
    }
  },

  async sendWelcomeEmail(name: string, email: string, tokenBalance: number): Promise<void> {
    if (!isConfigured()) {
      logger.warn('Email not configured — skipping welcome email', { email });
      return;
    }
    try {
      await sendMail(
        email,
        `Welcome to ${config.email.fromName}!`,
        layout(
          `Welcome, ${name}!`,
          `<p>Your account has been created successfully.</p>
           <p>You have <strong>${tokenBalance} tokens</strong> to get started.</p>
           <p>Start generating images, videos and stories right away.</p>`,
        ),
      );
      logger.info('Welcome email sent', { email });
    } catch (error) {
      logger.error('Failed to send welcome email', { email, error });
    }
  },

  async sendPasswordResetOtpEmail(email: string, otp: string): Promise<void> {
    if (!isConfigured()) {
      logger.warn('Email not configured — skipping password reset OTP email', { email });
      return;
    }
    try {
      await sendMail(
        email,
        `Your ${config.email.fromName} Password Reset OTP`,
        layout(
          'Password Reset Request',
          `<p>Use the OTP below to reset your password. It expires in <strong>10 minutes</strong>.</p>
           <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; text-align: center;
                       background: #f4f4f4; padding: 20px; border-radius: 8px; margin: 20px 0;">
             ${otp}
           </div>
           <p>If you didn't request a password reset, you can safely ignore this email.</p>`,
        ),
      );
      logger.info('Password reset OTP email sent', { email });
    } catch (error) {
      logger.error('Failed to send password reset OTP email', { email, error });
      throw error;
    }
  },

  async sendPasswordChangedEmail(name: string, email: string): Promise<void> {
    if (!isConfigured()) {
      logger.warn('Email not configured — skipping password changed email', { email });
      return;
    }
    try {
      await sendMail(
        email,
        `Your ${config.email.fromName} password was changed`,
        layout(
          'Password Changed',
          `<p>Hi ${name || email},</p>
           <p>Your password was just changed. If this was you, no action is needed.</p>
           <p style="color: #d93025;">If you didn't make this change, please contact support immediately.</p>`,
        ),
      );
      logger.info('Password changed email sent', { email });
    } catch (error) {
      logger.error('Failed to send password changed email', { email, error });
    }
  },

  async sendPaymentSuccessEmail(
    name: string,
    email: string,
    packageName: string,
    amountUsd: number,
    tokens: number,
  ): Promise<void> {
    if (!isConfigured()) {
      logger.warn('Email not configured — skipping payment success email', { email });
      return;
    }
    try {
      await sendMail(
        email,
        `Payment Successful — ${config.email.fromName} ${packageName}`,
        layout(
          'Payment Successful!',
          `<p>Hi ${name || email},</p>
           <p>Your payment was processed successfully.</p>
           <table style="width:100%; border-collapse:collapse; margin-top:16px;">
             <tr>
               <td style="padding:10px 14px; background:#f3f4f6; font-weight:bold; width:140px;">Package</td>
               <td style="padding:10px 14px; background:#f9fafb;">${packageName}</td>
             </tr>
             <tr>
               <td style="padding:10px 14px; background:#f3f4f6; font-weight:bold;">Amount Paid</td>
               <td style="padding:10px 14px; background:#f9fafb;">$${amountUsd.toFixed(2)}</td>
             </tr>
             <tr>
               <td style="padding:10px 14px; background:#f3f4f6; font-weight:bold;">Tokens Added</td>
               <td style="padding:10px 14px; background:#f9fafb;">${tokens} tokens</td>
             </tr>
           </table>`,
        ),
      );
      logger.info('Payment success email sent', { email, packageName, amountUsd });
    } catch (error) {
      logger.error('Failed to send payment success email', { email, error });
    }
  },

  async sendPaymentFailureEmail(
    name: string,
    email: string,
    packageName: string,
  ): Promise<void> {
    if (!isConfigured()) {
      logger.warn('Email not configured — skipping payment failure email', { email });
      return;
    }
    try {
      await sendMail(
        email,
        `Payment Failed — ${config.email.fromName}`,
        layout(
          'Payment Failed',
          `<p>Hi ${name || email},</p>
           <p>Unfortunately, your payment for the <strong>${packageName}</strong> package could not be processed.</p>
           <p>Please try again or use a different payment method. If the issue persists, contact our support team.</p>`,
        ),
      );
      logger.info('Payment failure email sent', { email, packageName });
    } catch (error) {
      logger.error('Failed to send payment failure email', { email, error });
    }
  },

  async sendContactUsEmail(
    name: string,
    email: string,
    reason: string | undefined,
    message: string,
  ): Promise<void> {
    if (!isConfigured()) {
      logger.warn('Email not configured — skipping contact-us email', { email });
      return;
    }
    try {
      await sendMail(
        config.email.supportEmail!,
        `[Contact Form] ${reason || 'General inquiry'} — ${name}`,
        layout(
          'New Contact Form Submission',
          `<p><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p>
           <p><strong>Reason:</strong> ${escapeHtml(reason || 'General inquiry')}</p>
           <p><strong>Message:</strong></p>
           <p style="white-space: pre-wrap; background: #f4f4f4; padding: 16px; border-radius: 8px;">${escapeHtml(message)}</p>`,
        ),
        email,
      );
      logger.info('Contact-us email sent', { email, reason });
    } catch (error) {
      logger.error('Failed to send contact-us email', { email, error });
      throw error;
    }
  },
};

export default emailService;
