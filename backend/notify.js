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
// Twilio wants full international numbers (E.164). The API stores Indian numbers as +91XXXXXXXXXX;
// this also covers a bare 10-digit number so nothing is ever sent without the country code.
const e164 = n => {
  const d = String(n).replace(/[^\d+]/g, '');
  if (d.startsWith('+')) return d;
  const digits = d.replace(/\D/g, '');
  return digits.length === 10 ? '+91' + digits : '+' + digits;
};
// What Twilio's error codes mean, for the logs and a clearer message to the user.
const TWILIO_ERRORS = {
  21654: ['Twilio needs a message template (ContentSid). Set TWILIO_CONTENT_SID.', 'WhatsApp codes aren’t set up yet. Please log in with your email for now.'],
  63016: ['Outside the 24h window: WhatsApp needs an approved template. Set TWILIO_CONTENT_SID.', 'WhatsApp codes aren’t set up yet. Please log in with your email for now.'],
  63015: ['This number has not joined the WhatsApp sandbox (send "join <code>" to the sandbox number first).', 'This number hasn’t joined our WhatsApp test yet. Please log in with your email for now.'],
  63007: ['TWILIO_WHATSAPP_FROM is not a WhatsApp sender on this Twilio account.', 'WhatsApp codes aren’t set up yet. Please log in with your email for now.'],
  572006: ['Twilio trial accounts can only send predefined SMS templates. Upgrade the account or set TWILIO_SMS_CONTENT_SID.', 'SMS codes aren’t available yet. Try WhatsApp or log in with your email.'],
  21608: ['Twilio trial accounts can only send SMS to verified numbers (Console > Verified Caller IDs).', 'SMS codes aren’t available for this number yet. Try WhatsApp or log in with your email.'],
  21211: ['Invalid "To" number.', 'That phone number doesn’t look right. Check it and try again.'],
};

async function sendPhone(to, code, text, wa) {
  const num = e164(to);
  const body = new URLSearchParams({ To: wa ? 'whatsapp:' + num : num });
  // A Content template (HX...) with the code as variable {{1}}. WhatsApp requires one; SMS can use one too.
  const tpl = wa ? env.TWILIO_CONTENT_SID : env.TWILIO_SMS_CONTENT_SID;
  if (tpl) { body.set('ContentSid', tpl); body.set('ContentVariables', JSON.stringify({ 1: code })); }
  else body.set('Body', text);
  if (wa) body.set('From', 'whatsapp:' + e164(env.TWILIO_WHATSAPP_FROM.replace(/^whatsapp:/, '')));
  else if (env.TWILIO_MESSAGING_SERVICE_SID) body.set('MessagingServiceSid', env.TWILIO_MESSAGING_SERVICE_SID);
  else body.set('From', e164(env.TWILIO_FROM));
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: 'POST', body,
    headers: { Authorization: 'Basic ' + Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64') },
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    const known = TWILIO_ERRORS[j.code];
    console.error('Twilio send failed', wa ? '(whatsapp)' : '(sms)', 'to +' + num.slice(1, 3) + '******' + num.slice(-2), r.status, j.code, j.message, known ? '-> ' + known[0] : '');
    throw new Error(known ? known[1] : wa ? 'Could not send the WhatsApp code. Check the number has WhatsApp and try again.' : 'Could not send the SMS. Check the number and try again.');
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
// isn't set up or fails, the other is tried. `only` (WhatsApp login) uses that channel and nothing else.
async function sendCode(id, code, prefer = 'sms', only = false) {
  if (isEmail(id)) { await (smtpReady() ? sendSmtp(id, code) : sendResend(id, code)); return 'email'; }
  const text = `Your 6Flames code is ${code}. It expires in 10 minutes.`;
  const order = (prefer === 'whatsapp' ? ['whatsapp', 'sms'] : ['sms', 'whatsapp'])
    .filter(c => (c === 'whatsapp' ? whatsappReady() : smsOnlyReady()))
    .filter(c => !only || c === prefer);
  let lastErr;
  for (const c of order) {
    try { await sendPhone(id, code, text, c === 'whatsapp'); return c; }
    catch (e) { lastErr = e; }
  }
  throw lastErr || new Error(only && prefer === 'whatsapp' ? 'WhatsApp codes are not available right now. Log in with your email for now.' : 'Phone codes are not available right now.');
}

module.exports = { sendCode, channelReady, whatsappReady };
