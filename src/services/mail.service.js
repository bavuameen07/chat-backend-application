import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// SMTP mailer (nodemailer). Credentials/instance come only from environment
// variables (SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS,
// MAIL_FROM) — never hardcoded. Reset links/tokens are never logged here.

let transporter = null;
let transporterResolved = false;
let testTransporter = null;

const captureModeEnabled = () =>
  !env.isProd && !env.SMTP_HOST && Boolean(env.MAIL_CAPTURE_FILE);

const logMailError = (stage, err) => {
  if (!env.isDev) return;
  let message = String(err?.message || 'Unknown mail error');
  for (const secret of [env.SMTP_PASS, env.SMTP_USER]) {
    if (secret) message = message.split(secret).join('[redacted]');
  }
  // Reset URLs contain a 64-character token. Never allow one into diagnostics.
  message = message.replace(/[a-f0-9]{64}/gi, '[redacted-token]');
  console.error('Password reset mail diagnostic', {
    stage,
    code: err?.code || 'UNKNOWN',
    responseCode: err?.responseCode || null,
    message,
  });
};

function getTransporter() {
  if (testTransporter) return testTransporter;
  if (transporterResolved) return transporter;
  transporterResolved = true;

  if (env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      ...(env.SMTP_USER
        ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } }
        : {}),
    });
  } else if (captureModeEnabled()) {
    // Local development without SMTP: capture instead of delivering.
    transporter = nodemailer.createTransport({ jsonTransport: true });
  } else {
    transporter = null;
  }
  return transporter;
}

// Test-only injection point (backend test suite). Refuses outside NODE_ENV=test.
export const setTransportForTests = (transport) => {
  if (!env.isTest) throw new Error('setTransportForTests is only available in test env');
  testTransporter = transport;
  transporter = transport;
  transporterResolved = true;
};

const escapeHtml = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const transport = getTransporter();
  if (!transport) {
    const err = new AppError('Email service is not configured: SMTP_HOST is missing', 503, undefined, 'EMAIL_NOT_CONFIGURED');
    logMailError('configuration', err);
    throw err;
  }

  const firstName = escapeHtml(String(name || '').trim().split(/\s+/)[0] || 'there');
  const safeUrl = escapeHtml(resetUrl);

  const text = [
    `Hi ${firstName},`,
    '',
    'We received a request to reset your CHIT CHAT password.',
    'Open the link below to choose a new password. This link expires in 15 minutes and can be used once:',
    '',
    resetUrl,
    '',
    'If you did not request a password reset, you can safely ignore this email — your password will not change.',
    '',
    '— The CHIT CHAT team',
  ].join('\n');

  const html = [
    '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111827;">',
    '<h1 style="font-size:22px;color:#1E1B4B;margin:0 0 12px;">Reset your CHIT CHAT password</h1>',
    `<p>Hi ${firstName},</p>`,
    '<p>We received a request to reset your password. Choose a new password using the secure link below — it expires in <strong>15 minutes</strong> and can be used once.</p>',
    `<p style="margin:24px 0;"><a href="${safeUrl}" style="display:inline-block;background:#4F46E5;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:600;">Reset password</a></p>`,
    `<p style="font-size:13px;color:#6B7280;">If the button does not work, copy and paste this link into your browser:<br><a href="${safeUrl}">${safeUrl}</a></p>`,
    '<p style="font-size:13px;color:#6B7280;">If you did not request a password reset, you can safely ignore this email — your password will not change.</p>',
    '<p style="font-size:13px;color:#6B7280;">— The CHIT CHAT team</p>',
    '</div>',
  ].join('');

  // Verify network connectivity and SMTP authentication before submission.
  // Injected test transports may omit verify().
  if (!captureModeEnabled() && typeof transport.verify === 'function') {
    try {
      await transport.verify();
    } catch (err) {
      logMailError('verify', err);
      throw new AppError('Unable to send password reset email. Please try again later.', 503, undefined, 'EMAIL_DELIVERY_FAILED');
    }
  }

  let info;
  try {
    info = await transport.sendMail({
      from: env.MAIL_FROM,
      to,
      subject: 'Reset your CHIT CHAT password',
      text,
      html,
    });
  } catch (err) {
    logMailError('sendMail', err);
    throw new AppError('Unable to send password reset email. Please try again later.', 503, undefined, 'EMAIL_DELIVERY_FAILED');
  }

  // Nodemailer can resolve sendMail even when some or all recipients were
  // rejected. Treat that as a failed request so the API cannot claim success.
  if (!captureModeEnabled()) {
    const accepted = Array.isArray(info?.accepted) ? info.accepted : [];
    const rejected = Array.isArray(info?.rejected) ? info.rejected : [];
    if (env.isDev) {
      console.info('Password reset SMTP recipient result', {
        acceptedCount: accepted.length,
        rejectedCount: rejected.length,
      });
    }
    const wasAccepted = accepted.some((recipient) =>
      String(recipient).toLowerCase() === String(to).toLowerCase()
    );
    if (!wasAccepted || rejected.some((recipient) =>
      String(recipient).toLowerCase() === String(to).toLowerCase()
    )) {
      logMailError('recipient-rejected', {
        code: 'SMTP_RECIPIENT_REJECTED',
        message: `SMTP did not accept the reset recipient (accepted=${accepted.length}, rejected=${rejected.length})`,
      });
      throw new AppError('Unable to send password reset email. Please try again later.', 503, undefined, 'EMAIL_DELIVERY_FAILED');
    }
  }

  if (captureModeEnabled()) {
    try {
      const file = env.MAIL_CAPTURE_FILE;
      fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
      fs.appendFileSync(
        file,
        `${JSON.stringify({ to, subject: 'Reset your CHIT CHAT password', text, html, messageId: info?.messageId || null })}\n`
      );
    } catch {
      // Capture is a dev convenience only; never fail delivery because of it.
    }
  }

  return info;
}
