import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import config from '../config';
import { ISendEmail } from '../types/email';
import { debug, debugError } from '../shared/debug';

let cachedTransporter: Transporter | null = null;

const getTransporter = async (): Promise<Transporter | null> => {
  if (cachedTransporter) return cachedTransporter;

  const hasSmtpConfig =
    !!config.email.host && !!config.email.user && !!config.email.pass;
  if (hasSmtpConfig) {
    const port = Number(config.email.port ?? 587);
    cachedTransporter = nodemailer.createTransport({
      host: config.email.host,
      port: port,
      secure: port === 465,
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
      // Fail fast instead of leaving the member waiting.
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });
    return cachedTransporter;
  }

  if (process.env.NODE_ENV !== 'production') {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    return cachedTransporter;
  }

  return null;
};

/**
 * Sends an email; true when the mail server accepted it. Failures are always
 * logged (also in production), so a broken mail login shows in the logs.
 */
const sendEmail = async (values: ISendEmail): Promise<boolean> => {
  try {
    const transporter = await getTransporter();
    if (!transporter) {
      console.error('Email not sent: EMAIL_HOST, EMAIL_USER and EMAIL_PASS are not set');
      if (process.env.NODE_ENV !== 'production') {
        debug('email.dev.dump', { to: values.to, subject: values.subject });
      }
      return false;
    }
    const info = await transporter.sendMail({
      from: config.email.from || 'no-reply@example.com',
      to: values.to,
      subject: values.subject,
      html: values.html,
    });
    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) {
      debug('email.preview', preview);
    }
    return true;
  } catch (error: any) {
    // A rejected login (e.g. a revoked Gmail app password) must not hide.
    console.error(
      `Email "${values.subject}" not sent:`,
      error?.code || '',
      error?.responseCode || '',
      String(error?.message || error).split('\n')[0]
    );
    if (error?.code === 'EAUTH') cachedTransporter = null; // pick up new settings after a fix
    debugError('email.send.failed', error);
    if (process.env.NODE_ENV !== 'production') {
      debug('email.dev.dump', { to: values.to, subject: values.subject });
    }
    return false;
  }
};

/** Logs at start-up whether the mail server accepts the configured login. */
const checkEmailLogin = async () => {
  if (!config.email.host || !config.email.user || !config.email.pass) {
    console.error('Email is not configured: password reset codes cannot be sent.');
    return;
  }
  try {
    const transporter = await getTransporter();
    await transporter?.verify();
    console.log(`Email login OK (${config.email.host})`);
  } catch (error: any) {
    cachedTransporter = null;
    console.error(
      'Email login FAILED: password reset and sign-up codes cannot be sent.',
      error?.code || '',
      String(error?.message || error).split('\n')[0]
    );
  }
};

export const emailHelper = {
  sendEmail,
  checkEmailLogin,
};
