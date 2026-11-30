// Sends login codes by SMS (Twilio) or email (Resend) using their REST APIs (no SDKs needed).
// A channel is "configured" when its environment variables are set:
//   SMS:   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM (a Twilio number) or TWILIO_MESSAGING_SERVICE_SID
//   Email: RESEND_API_KEY, MAIL_FROM (e.g. "6Flames <login@yourdomain.com>", domain verified in Resend)

const env = process.env;
const smsReady = () => !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && (env.TWILIO_FROM || env.TWILIO_MESSAGING_SERVICE_SID));
const emailReady = () => !!(env.RESEND_API_KEY && env.MAIL_FROM);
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

async function sendEmail(to, code) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM, to, subject: `Your 6Flames code: ${code}`,
      text: `Your 6Flames login code is ${code}. It expires in 10 minutes.\n\nIf you didn't ask for this, you can ignore this email.`,
      html: `<p>Your 6Flames login code is</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>It expires in 10 minutes. If you didn't ask for this, you can ignore this email.</p>`,
    }),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    console.error('Resend send failed', r.status, j.name, j.message);
    throw new Error('Could not send the email. Check the address and try again.');
  }
}

async function sendCode(id, code) {
  if (isEmail(id)) return sendEmail(id, code);
  return sendSms(id, `Your 6Flames login code is ${code}. It expires in 10 minutes.`);
}

module.exports = { sendCode, channelReady };
