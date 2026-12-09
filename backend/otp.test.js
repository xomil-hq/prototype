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
