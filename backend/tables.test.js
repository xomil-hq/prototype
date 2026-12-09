// Booking and leaving tables, against its own throwaway local database. Run: npm test (needs MongoDB on localhost).
Object.assign(process.env, { MONGODB_URI: 'mongodb://127.0.0.1:27017/6flames_test_tables', NODE_ENV: 'development',
  SMTP_USER: '', RESEND_API_KEY: '', TWILIO_ACCOUNT_SID: '', CASHFREE_CLIENT_ID: '' });
const test = require('node:test'), assert = require('node:assert');
const mongoose = require('mongoose'), app = require('./server');

const HOUR = 3600e3;
let server, base;
const call = async (token, method, path, body) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
// Signs in a new person and returns { token, id }.
const person = async name => {
  const id = name.toLowerCase() + '@test.com';
  const { body: { devOtp } } = await call('', 'POST', '/auth/otp', { id });
  const { body: { token, user } } = await call('', 'POST', '/auth/verify', { id, code: devOtp });
  await mongoose.model('User').updateOne({ _id: user._id }, { name });
  return { token, id: user._id };
};
const table = (startsIn, seats = 6) => mongoose.model('Event').create({ title: 'Test table', price: 100, seats, date: new Date(Date.now() + startsIn), stops: [] });
const seats = async ev => (await mongoose.model('Event').findById(ev.id)).seats;

test.before(async () => {
  server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`;
  await fetch(base); // connects the database
  await mongoose.model('Otp').init();
});
test.after(async () => { await mongoose.connection.db.dropDatabase(); await mongoose.disconnect(); server.close(); });

test('a table that has started cannot be booked', async () => {
  const ann = await person('Ann'), ev = await table(-HOUR);
  const r = await call(ann.token, 'POST', `/events/${ev.id}/book`, {});
  assert.equal(r.status, 400);
  assert.equal(r.body.error, 'This table has already started');
  assert.equal(await seats(ev), 6, 'no seat is used');
});
test('a table that is still to come can be booked, and a full one says so', async () => {
  const bob = await person('Bob'), cat = await person('Cat'), ev = await table(HOUR, 1);
  assert.equal((await call(bob.token, 'POST', `/events/${ev.id}/book`, {})).status, 200);
  assert.equal((await call(cat.token, 'POST', `/events/${ev.id}/book`, {})).body.error, 'No seats left');
  assert.equal(await seats(ev), 0);
});
