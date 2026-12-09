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
// A table with a host and a guest who accepted the host's invite.
const hostAndGuest = async (host, guest) => {
  const h = await person(host), g = await person(guest), ev = await table(HOUR);
  await call(h.token, 'POST', `/events/${ev.id}/book`, {});
  await call(h.token, 'POST', `/events/${ev.id}/invite`, { uids: [g.id] });
  const [inv] = (await call(g.token, 'GET', '/invites')).body;
  assert.equal((await call(g.token, 'POST', `/invites/${inv._id}/accept`)).status, 200);
  return { h, g, ev };
};
test('an invited guest can leave: one seat goes back and the host can invite someone else', async () => {
  const { h, g, ev } = await hostAndGuest('Dan', 'Eve');
  assert.equal(await seats(ev), 4);
  assert.equal((await call(g.token, 'GET', `/events/${ev.id}`)).body.guest, true);
  // Leaving twice at once (a double tap) returns the seat only once.
  const tries = await Promise.all([1, 2, 3].map(() => call(g.token, 'DELETE', `/events/${ev.id}/book`)));
  assert.deepEqual(tries.map(r => r.status).sort(), [200, 400, 400]);
  assert.equal(await seats(ev), 5);
  assert.equal((await call(g.token, 'GET', `/events/${ev.id}`)).body.guest, false);
  const mine = (await call(h.token, 'GET', `/events/${ev.id}`)).body.booking;
  assert.equal(mine.status, 'confirmed', 'the host keeps their seat');
  assert.equal(mine.invited.length, 0);
  const fay = await person('Fay');
  assert.equal((await call(h.token, 'POST', `/events/${ev.id}/invite`, { uids: [fay.id] })).status, 200);
  // The table's chat stays in the guest's list, read-only, like it does after cancelling a booking.
  assert.equal((await call(g.token, 'GET', '/pods')).body[0]?.status, 'left');
  const pod = await call(g.token, 'GET', `/events/${ev.id}/pod`);
  assert.equal(pod.status, 200);
  assert.equal(pod.body.seated, false);
});
test('a host who cancels after their guest left gives back only their own seat', async () => {
  const { h, g, ev } = await hostAndGuest('Gus', 'Hal');
  await call(g.token, 'DELETE', `/events/${ev.id}/book`);
  await call(h.token, 'DELETE', `/events/${ev.id}/book`);
  assert.equal(await seats(ev), 6);
});
