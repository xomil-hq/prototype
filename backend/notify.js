// Sends one-time codes by SMS (Twilio) or email (Gmail/SMTP or Resend).
// A channel is "configured" when its environment variables are set:
//   SMS:   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM (a Twilio number) or TWILIO_MESSAGING_SERVICE_SID
//   Email, option 1 (no domain needed): SMTP_USER + SMTP_PASS. Defaults to Gmail (smtp.gmail.com:465);
//          SMTP_PASS is a Google *App Password* (needs 2-Step Verification on that Google account).
//          Optional: SMTP_HOST, SMTP_PORT, MAIL_FROM (defaults to "6Flames <SMTP_USER>").
//   Email, option 2: RESEND_API_KEY + MAIL_FROM (domain verified in Resend). Used if SMTP isn't set.
const nodemailer = require('nodemailer');

const env = process.env;
const smsReady = () => !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && (env.TWILIO_FROM || env.TWILIO_MESSAGING_SERVICE_SID));
const smtpReady = () => !!(env.SMTP_USER && env.SMTP_PASS);
const resendReady = () => !!(env.RESEND_API_KEY && env.MAIL_FROM);
const emailReady = () => smtpReady() || resendReady();
const isEmail = id => id.includes('@');
const channelReady = id => (isEmail(id) ? emailReady() : smsReady());

async function sendSms(to, text) {
  const body = new URLSearchParams({ To: to, Body: text });
  if (env.TWILIO_MESSAGING_SERVICE_SID) body.set('MessagingServiceSid', env.TWILIO_MESSAGING_SERVICE_SID);
  else body.set('From', env.TWILIO_FROM);
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: 'POST', body,
    headers: { Authorization: 'Basic ' + Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64') },
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    console.error('Twilio send failed', r.status, j.code, j.message);
    throw new Error('Could not send the SMS. Check the number and try again.');
  }
}

const emailContent = code => ({
  subject: `Your 6Flames code: ${code}`,
  text: `Your 6Flames code is ${code}. It expires in 10 minutes.\n\nIf you didn't ask for this, you can ignore this email.`,
  html: `<div style="font-family:Arial,sans-serif;color:#521210"><p>Your 6Flames code is</p>
    <p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:12px 0">${code}</p>
    <p>It expires in 10 minutes. If you didn't ask for this, you can ignore this email.</p></div>`,
});

let transport;
async function sendSmtp(to, code) {
  // Reused across warm serverless invocations.
  transport ||= nodemailer.createTransport({
    host: env.SMTP_HOST || 'smtp.gmail.com', port: Number(env.SMTP_PORT || 465), secure: Number(env.SMTP_PORT || 465) === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  try {
    await transport.sendMail({ from: env.MAIL_FROM || `6Flames <${env.SMTP_USER}>`, to, ...emailContent(code) });
  } catch (e) {
    console.error('SMTP send failed', e.code, e.responseCode, e.message);
    transport = null; // rebuild next time (e.g. after an auth/env change)
    throw new Error('Could not send the email. Check the address and try again.');
  }
}

async function sendResend(to, code) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to, ...emailContent(code) }),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    console.error('Resend send failed', r.status, j.name, j.message);
    throw new Error('Could not send the email. Check the address and try again.');
  }
}

async function sendCode(id, code) {
  if (isEmail(id)) return smtpReady() ? sendSmtp(id, code) : sendResend(id, code);
  return sendSms(id, `Your 6Flames code is ${code}. It expires in 10 minutes.`);
}

module.exports = { sendCode, channelReady };
