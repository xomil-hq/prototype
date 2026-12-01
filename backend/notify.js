// Sends one-time codes by SMS (Twilio) or email (Gmail/SMTP or Resend).
// A channel is "configured" when its environment variables are set:
//   Phone, by WhatsApp (Twilio): TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM (your WhatsApp sender,
//          or the sandbox number +14155238886). For real users add TWILIO_CONTENT_SID: an approved
//          authentication template whose variable {{1}} is the code.
//   Phone codes go by SMS first; if SMS isn't set up or fails, WhatsApp is used. A resend can ask for
//   WhatsApp first (channel 'whatsapp'), falling back to SMS.
//   Phone, by SMS (Twilio):      TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM (a Twilio number) or TWILIO_MESSAGING_SERVICE_SID
//   Email, option 1 (no domain needed): SMTP_USER + SMTP_PASS. Defaults to Gmail (smtp.gmail.com:465);
//          SMTP_PASS is a Google *App Password* (needs 2-Step Verification on that Google account).
//          Optional: SMTP_HOST, SMTP_PORT, MAIL_FROM (defaults to "6Flames <SMTP_USER>").
//   Email, option 2: RESEND_API_KEY + MAIL_FROM (domain verified in Resend). Used if SMTP isn't set.
const nodemailer = require('nodemailer');

const env = process.env;
const twilioReady = () => !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN);
const whatsappReady = () => twilioReady() && !!env.TWILIO_WHATSAPP_FROM;
const smsOnlyReady = () => twilioReady() && !!(env.TWILIO_FROM || env.TWILIO_MESSAGING_SERVICE_SID);
const smsReady = () => whatsappReady() || smsOnlyReady(); // any way to reach a phone
const smtpReady = () => !!(env.SMTP_USER && env.SMTP_PASS);
const resendReady = () => !!(env.RESEND_API_KEY && env.MAIL_FROM);
const emailReady = () => smtpReady() || resendReady();
const isEmail = id => id.includes('@');
const channelReady = id => (isEmail(id) ? emailReady() : smsReady());

// One Twilio Messages call for both channels. WhatsApp numbers are prefixed "whatsapp:".
async function sendPhone(to, code, text, wa) {
  const body = new URLSearchParams({ To: wa ? 'whatsapp:' + to : to });
  if (wa) {
    body.set('From', 'whatsapp:' + env.TWILIO_WHATSAPP_FROM.replace(/^whatsapp:/, ''));
    // Outside the sandbox, WhatsApp only allows business-initiated messages from an approved template.
    if (env.TWILIO_CONTENT_SID) { body.set('ContentSid', env.TWILIO_CONTENT_SID); body.set('ContentVariables', JSON.stringify({ 1: code })); }
    else body.set('Body', text);
  } else {
    body.set('Body', text);
    if (env.TWILIO_MESSAGING_SERVICE_SID) body.set('MessagingServiceSid', env.TWILIO_MESSAGING_SERVICE_SID);
    else body.set('From', env.TWILIO_FROM);
  }
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: 'POST', body,
    headers: { Authorization: 'Basic ' + Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64') },
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    console.error('Twilio send failed', wa ? '(whatsapp)' : '(sms)', r.status, j.code, j.message);
    throw new Error(wa ? 'Could not send the WhatsApp code. Check the number has WhatsApp and try again.' : 'Could not send the SMS. Check the number and try again.');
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

// Sends the code and returns the channel used: 'email' | 'sms' | 'whatsapp'.
// For phones, `prefer` sets the order ('sms' default, 'whatsapp' for resends); if the first channel
// isn't set up or fails, the other is tried.
async function sendCode(id, code, prefer = 'sms') {
  if (isEmail(id)) { await (smtpReady() ? sendSmtp(id, code) : sendResend(id, code)); return 'email'; }
  const text = `Your 6Flames code is ${code}. It expires in 10 minutes.`;
  const order = (prefer === 'whatsapp' ? ['whatsapp', 'sms'] : ['sms', 'whatsapp'])
    .filter(c => (c === 'whatsapp' ? whatsappReady() : smsOnlyReady()));
  let lastErr;
  for (const c of order) {
    try { await sendPhone(id, code, text, c === 'whatsapp'); return c; }
    catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Phone codes are not available right now.');
}

module.exports = { sendCode, channelReady };
