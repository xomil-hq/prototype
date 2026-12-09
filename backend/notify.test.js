// Phone codes go on WhatsApp only. Nothing is really sent: the call to Twilio is replaced.
const test = require('node:test');
const assert = require('node:assert');
Object.assign(process.env, { TWILIO_ACCOUNT_SID: 'ACtest', TWILIO_AUTH_TOKEN: 'test', TWILIO_WHATSAPP_FROM: '+14155238886', TWILIO_CONTENT_SID: 'HXtest',
  TWILIO_FROM: '+15005550006' }); // an SMS number left over in the settings must be ignored
const { sendCode, channelReady } = require('./notify');

test('a phone code goes on WhatsApp, even if an SMS number is still set', async () => {
  let sent;
  globalThis.fetch = async (url, { body }) => { sent = Object.fromEntries(body); return { ok: true }; };
  assert.equal(await sendCode('+919876543210', '123456'), 'whatsapp');
  assert.deepEqual(sent, { To: 'whatsapp:+919876543210', From: 'whatsapp:+14155238886', ContentSid: 'HXtest', ContentVariables: '{"1":"123456"}' });
});

test('without a WhatsApp sender, phone codes are not available', () => {
  delete process.env.TWILIO_WHATSAPP_FROM;
  assert.equal(channelReady('+919876543210'), false);
});
