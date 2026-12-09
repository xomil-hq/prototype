// Login code limits, against a throwaway local database. Run: npm test (needs MongoDB on localhost).
// Set before loading the API: empty provider keys mean nothing is sent and the code is the dev one.
Object.assign(process.env, { MONGODB_URI: 'mongodb://127.0.0.1:27017/6flames_test', NODE_ENV: 'development',
  SMTP_USER: '', RESEND_API_KEY: '', TWILIO_ACCOUNT_SID: '', CASHFREE_CLIENT_ID: '' });
const test = require('node:test'), assert = require('node:assert');
const mongoose = require('mongoose'), app = require('./server');

const many = (n, f) => Promise.all(Array.from({ length: n }, (_, i) => f(i)));
const count = (list, status) => list.filter(r => r.status === status).length;
let server, base;
const post = async (path, body) => {
  const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, ...(await r.json()) };
};
const ask = id => post('/auth/otp', { id });
const enter = (id, code) => post('/auth/verify', { id, code });

test.before(async () => {
  server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`;
  await fetch(base); // connects the database
  await mongoose.model('Otp').init(); // the limits rely on its unique index
});
test.after(async () => { await mongoose.connection.db.dropDatabase(); await mongoose.disconnect(); server.close(); });

test('only 3 wrong codes are checked, even when sent together', async () => {
  const { devOtp } = await ask('a@test.com');
  const tries = await many(30, i => enter('a@test.com', String(900000 + i)));
  assert.equal(tries.filter(t => t.error === 'Invalid code').length, 3);
  assert.equal((await enter('a@test.com', devOtp)).status, 429, 'the right code is refused once the tries are used up');
  assert.equal((await ask('a@test.com')).status, 429, 'using up the tries does not skip the wait for a new code');
});
test('asking many times together sends one code', async () => {
  assert.equal(count(await many(10, () => ask('b@test.com')), 200), 1);
});
test('a code works once', async () => {
  const { devOtp } = await ask('c@test.com');
  assert.match(devOtp, /^\d{6}$/);
  assert.equal(count(await many(5, () => enter('c@test.com', devOtp)), 200), 1);
});
// Moves the last code's time back, so the next request isn't stopped by the 30-second wait.
const skipWait = () => mongoose.model('Otp').updateMany({}, { sentAt: new Date(Date.now() - 60e3) });
const DAILY = "You've asked for too many codes today. Try again tomorrow.";
test('at most 10 codes in 24 hours', async () => {
  let last;
  for (let i = 0; i < 10; i++) {
    last = await ask('d@test.com');
    assert.equal(last.status, 200, `code ${i + 1}`);
    assert.equal((await ask('d@test.com')).error, 'Please wait a few seconds before asking for a new code'); // doesn't count
    await skipWait();
  }
  const over = await ask('d@test.com');
  assert.equal(over.status, 429);
  assert.equal(over.error, DAILY);
  assert.equal((await ask('e@test.com')).status, 200, 'other people are not affected');
  // Adding the same address to a profile shares the limit.
  const { token } = await enter('e@test.com', last.devOtp);
  const r = await fetch(base + '/me/contact/otp', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ value: '9876543210' }) });
  assert.equal(r.status, 200);
  assert.equal((await mongoose.model('OtpDay').findById('+919876543210')).sent.length, 1);
  assert.equal((await enter('d@test.com', last.devOtp)).status, 200, 'the last code still works');
  // A day after the first code, one more can be sent.
  await mongoose.model('OtpDay').updateOne({ _id: 'd@test.com' }, { $set: { 'sent.9': new Date(Date.now() - 25 * 3600e3) } });
  assert.equal((await ask('d@test.com')).status, 200);
  await skipWait();
  assert.equal((await ask('d@test.com')).error, DAILY);
});
test('a code that could not be sent does not count', async t => {
  const real = fetch;
  Object.assign(process.env, { TWILIO_ACCOUNT_SID: 'ACtest', TWILIO_AUTH_TOKEN: 'test', TWILIO_WHATSAPP_FROM: '+10000000000' });
  globalThis.fetch = (url, o) => (String(url).startsWith('https://api.twilio.com') ? Promise.resolve(new Response('{}', { status: 500 })) : real(url, o));
  t.after(() => { globalThis.fetch = real; process.env.TWILIO_ACCOUNT_SID = ''; });
  assert.equal((await ask('9876500000')).status, 502);
  assert.equal((await mongoose.model('OtpDay').findById('+919876500000')).sent.length, 0);
});
