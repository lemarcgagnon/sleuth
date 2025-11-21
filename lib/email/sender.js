// lib/email/sender.js
import crypto from "crypto";

/**
 * Email service configuration
 * Currently using console logging for development
 * In production, integrate with SendGrid, AWS SES, or similar
 */

const EMAIL_CONFIG = {
  from: process.env.EMAIL_FROM || "noreply@yourapp.com",
  appName: process.env.APP_NAME || "Your App",
  appUrl: process.env.APP_URL || "http://localhost:3001",
};

/**
 * Generate verification token
 */
export function generateVerificationToken() {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Generate password reset token
 */
export function generatePasswordResetToken() {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Send email (development mode - logs to console)
 * In production, replace with actual email service
 */
async function sendEmail({ to, subject, html, text }) {
  // Development mode - log to console
  if (process.env.NODE_ENV !== "production") {
    console.log("\n=== EMAIL SENT ===");
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Text: ${text}`);
    console.log(`HTML: ${html}`);
    console.log("==================\n");
    return { success: true, messageId: "dev-" + Date.now() };
  }

  // Production mode - integrate with email service
  try {
    // Example SendGrid integration:
    // const sgMail = require('@sendgrid/mail');
    // sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    // const msg = { to, from: EMAIL_CONFIG.from, subject, html, text };
    // await sgMail.send(msg);

    // For now, just log a warning
    console.warn(
      "Production email sending not configured. Email would be sent to:",
      to
    );
    return { success: false, error: "Email service not configured" };
  } catch (error) {
    console.error("Email sending error:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Send email verification
 */
export async function sendVerificationEmail(user, token) {
  const verificationUrl = `${EMAIL_CONFIG.appUrl}/verify-email?token=${token}`;

  const subject = `Verify your ${EMAIL_CONFIG.appName} account`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f7fafc; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #718096; font-size: 14px; }
          .code { background: #e2e8f0; padding: 15px; border-radius: 5px; font-family: monospace; font-size: 16px; text-align: center; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to ${EMAIL_CONFIG.appName}!</h1>
          </div>
          <div class="content">
            <h2>Hi ${user.name},</h2>
            <p>Thanks for signing up! Please verify your email address to activate your account.</p>
            <p style="text-align: center;">
              <a href="${verificationUrl}" class="button">Verify Email Address</a>
            </p>
            <p>Or copy and paste this link in your browser:</p>
            <div class="code">${verificationUrl}</div>
            <p><strong>This link will expire in 24 hours.</strong></p>
            <p>If you didn't create an account with ${EMAIL_CONFIG.appName}, you can safely ignore this email.</p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${EMAIL_CONFIG.appName}. All rights reserved.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `
Welcome to ${EMAIL_CONFIG.appName}!

Hi ${user.name},

Thanks for signing up! Please verify your email address to activate your account.

Click here to verify: ${verificationUrl}

This link will expire in 24 hours.

If you didn't create an account with ${EMAIL_CONFIG.appName}, you can safely ignore this email.

© ${new Date().getFullYear()} ${EMAIL_CONFIG.appName}. All rights reserved.
  `;

  return await sendEmail({
    to: user.email,
    subject,
    html,
    text,
  });
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(user, token) {
  const resetUrl = `${EMAIL_CONFIG.appUrl}/reset-password?token=${token}`;

  const subject = `Reset your ${EMAIL_CONFIG.appName} password`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f7fafc; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: #e53e3e; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #718096; font-size: 14px; }
          .code { background: #e2e8f0; padding: 15px; border-radius: 5px; font-family: monospace; font-size: 16px; text-align: center; margin: 20px 0; }
          .warning { background: #fff5f5; border-left: 4px solid #e53e3e; padding: 15px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
          </div>
          <div class="content">
            <h2>Hi ${user.name},</h2>
            <p>We received a request to reset your password for your ${EMAIL_CONFIG.appName} account.</p>
            <p style="text-align: center;">
              <a href="${resetUrl}" class="button">Reset Password</a>
            </p>
            <p>Or copy and paste this link in your browser:</p>
            <div class="code">${resetUrl}</div>
            <p><strong>This link will expire in 1 hour.</strong></p>
            <div class="warning">
              <p><strong>Security Notice:</strong></p>
              <p>If you didn't request a password reset, please ignore this email and your password will remain unchanged. Someone may have entered your email address by mistake.</p>
            </div>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${EMAIL_CONFIG.appName}. All rights reserved.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `
Password Reset Request

Hi ${user.name},

We received a request to reset your password for your ${EMAIL_CONFIG.appName} account.

Click here to reset your password: ${resetUrl}

This link will expire in 1 hour.

Security Notice:
If you didn't request a password reset, please ignore this email and your password will remain unchanged.

© ${new Date().getFullYear()} ${EMAIL_CONFIG.appName}. All rights reserved.
  `;

  return await sendEmail({
    to: user.email,
    subject,
    html,
    text,
  });
}

/**
 * Send welcome email (after verification)
 */
export async function sendWelcomeEmail(user) {
  const subject = `Welcome to ${EMAIL_CONFIG.appName}!`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f7fafc; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .feature { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #667eea; }
          .footer { text-align: center; margin-top: 30px; color: #718096; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Account Verified!</h1>
          </div>
          <div class="content">
            <h2>Welcome aboard, ${user.name}!</h2>
            <p>Your email has been verified and your account is now active. You're all set to start using ${EMAIL_CONFIG.appName}!</p>

            <h3>Your Current Plan: ${user.subscription.plan.charAt(0).toUpperCase() + user.subscription.plan.slice(1)}</h3>

            <div class="feature">
              <strong>💬 ${user.tokens.balance.toLocaleString()} Tokens</strong>
              <p>Your monthly token balance is ready to use.</p>
            </div>

            <div class="feature">
              <strong>🤖 AI Chat</strong>
              <p>Start conversations with advanced AI models.</p>
            </div>

            <div class="feature">
              <strong>📊 Usage Analytics</strong>
              <p>Track your usage and optimize your workflow.</p>
            </div>

            <p style="text-align: center;">
              <a href="${EMAIL_CONFIG.appUrl}/chat" class="button">Start Chatting</a>
            </p>

            <p>Need help getting started? Check out our documentation or contact support.</p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${EMAIL_CONFIG.appName}. All rights reserved.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `
Welcome to ${EMAIL_CONFIG.appName}!

Hi ${user.name},

Your email has been verified and your account is now active. You're all set to start using ${EMAIL_CONFIG.appName}!

Your Current Plan: ${user.subscription.plan.charAt(0).toUpperCase() + user.subscription.plan.slice(1)}
- ${user.tokens.balance.toLocaleString()} Tokens available
- AI Chat with advanced models
- Usage Analytics

Get started: ${EMAIL_CONFIG.appUrl}/chat

© ${new Date().getFullYear()} ${EMAIL_CONFIG.appName}. All rights reserved.
  `;

  return await sendEmail({
    to: user.email,
    subject,
    html,
    text,
  });
}

export default {
  generateVerificationToken,
  generatePasswordResetToken,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
};
