require('dotenv').config();
const express = require('express'), cors = require('cors'), jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { Schema, model } = mongoose;
const SECRET = process.env.JWT_SECRET || 'dev-secret';
const DEV = process.env.NODE_ENV !== 'production';

const User = model('User', new Schema({
  phone: String, email: String, name: String, gender: String, birthday: String,
  quiz: [Number], onboarded: { type: Boolean, default: false }, demo: Boolean, saveInfo: Boolean,
  // "Flames" = friends you've met at a table, with what you share with them and your boundaries.
  flames: [{ user: { type: Schema.Types.ObjectId, ref: 'User' }, activities: [String], gifts: [String],
    muted: { type: Boolean, default: false }, blocked: { type: Boolean, default: false } }] }, { timestamps: true }));
const Event = model('Event', new Schema({
  title: String, area: String, date: Date, seats: Number, price: { type: Number, default: 300 },
  image: String, stops: [{ time: String, title: String, place: String }] }));
const Booking = model('Booking', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' }, event: { type: Schema.Types.ObjectId, ref: 'Event' },
  status: { type: String, default: 'confirmed' }, amount: Number, method: String, reasons: [String],
  invited: [{ type: Schema.Types.ObjectId, ref: 'User' }] },
  { timestamps: true }));

const otps = new Map(); // id -> code (in-memory; swap for SMS/email provider in production)
const app = express();
app.use(cors(), express.json());
const wrap = fn => (req, res) => fn(req, res).catch(e => res.status(400).json({ error: e.message }));
const auth = (req, res, next) => {
  try { req.uid = jwt.verify((req.headers.authorization || '').slice(7), SECRET).uid; next(); }
  catch { res.status(401).json({ error: 'Unauthorized' }); }
};

app.post('/auth/otp', wrap(async (req, res) => {
  const id = (req.body.id || '').trim().toLowerCase();
  if (!id) throw new Error('Phone or email required');
  const code = DEV ? '1234' : String(Math.floor(1000 + Math.random() * 9000));
  otps.set(id, code);
  console.log(`OTP for ${id}: ${code}`); // TODO: send via SMS/email provider
  res.json({ ok: true, ...(DEV && { devOtp: code }) });
}));
app.post('/auth/verify', wrap(async (req, res) => {
  const id = (req.body.id || '').trim().toLowerCase();
  if (!id || otps.get(id) !== String(req.body.code)) throw new Error('Invalid code');
  otps.delete(id);
  const q = id.includes('@') ? { email: id } : { phone: id };
  const user = (await User.findOne(q)) || (await User.create(q));
  res.json({ token: jwt.sign({ uid: user.id }, SECRET, { expiresIn: '30d' }), user });
}));
app.get('/me', auth, wrap(async (req, res) => res.json(await User.findById(req.uid))));
app.put('/me', auth, wrap(async (req, res) => {
  const { name, gender, birthday, quiz, onboarded, phone, email, saveInfo } = req.body;
  res.json(await User.findByIdAndUpdate(req.uid, { name, gender, birthday, quiz, onboarded, phone, email, saveInfo }, { new: true, omitUndefined: true }));
}));
app.delete('/me', auth, wrap(async (req, res) => {
  await Booking.deleteMany({ user: req.uid });
  await User.updateMany({}, { $pull: { flames: { user: req.uid } } });
  await User.findByIdAndDelete(req.uid);
  res.json({ ok: true });
}));

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dayRange = s => { const a = new Date(s + 'T00:00:00'); return { $gte: a, $lt: new Date(+a + 864e5) }; };
// Filters: q (title search), areas (comma-separated neighbourhoods), dates (comma-separated YYYY-MM-DD).
app.get('/events', auth, wrap(async (req, res) => {
  const and = [{ date: { $gte: new Date(Date.now() - 864e5) } }];
  if (req.query.q) and.push({ title: new RegExp(escapeRe(req.query.q), 'i') });
  if (req.query.areas) and.push({ $or: req.query.areas.split(',').map(a => ({ area: new RegExp('^' + escapeRe(a.trim()), 'i') })) });
  if (req.query.dates) and.push({ $or: req.query.dates.split(',').map(d => ({ date: dayRange(d) })) });
  res.json(await Event.find({ $and: and }).sort('date'));
}));
app.get('/events/:id', auth, wrap(async (req, res) => {
  const ev = await Event.findById(req.params.id);
  if (!ev) throw new Error('Event not found');
  const booking = await Booking.findOne({ user: req.uid, event: ev.id, status: 'confirmed' }).populate('invited', 'name');
  res.json({ ...ev.toObject(), booking });
}));
app.post('/events/:id/book', auth, wrap(async (req, res) => {
  // Payment is MOCKED: wire a real gateway (Razorpay etc.) here before charging anyone.
  if (await Booking.exists({ user: req.uid, event: req.params.id, status: 'confirmed' })) throw new Error('You already have a seat at this table');
  const ev = await Event.findOneAndUpdate({ _id: req.params.id, seats: { $gt: 0 } }, { $inc: { seats: -1 } }, { new: true });
  if (!ev) throw new Error('No seats left');
  const off = { drink10: 0.1, meal20: 0.2 }[req.body.giftCard] || 0;
  const b = await Booking.create({ user: req.uid, event: ev.id, amount: Math.round(ev.price * (1 - off)), method: req.body.method });
  res.json({ booking: b, event: ev });
}));
app.delete('/events/:id/book', auth, wrap(async (req, res) => {
  const b = await Booking.findOneAndUpdate({ user: req.uid, event: req.params.id, status: 'confirmed' }, { status: 'cancelled' }, { new: true });
  if (!b) throw new Error('No booking to cancel');
  await Event.updateOne({ _id: req.params.id }, { $inc: { seats: 1 } });
  res.json(b);
}));
// Invite Flames to share your table. Each invite takes one of the event's remaining seats.
app.post('/events/:id/invite', auth, wrap(async (req, res) => {
  const b = await Booking.findOne({ user: req.uid, event: req.params.id, status: 'confirmed' });
  if (!b) throw new Error('Book your own seat before inviting Flames');
  const add = (req.body.uids || []).filter(u => !b.invited.some(x => String(x) === u));
  if (add.length) {
    const ev = await Event.findOneAndUpdate({ _id: req.params.id, seats: { $gte: add.length } }, { $inc: { seats: -add.length } }, { new: true });
    if (!ev) throw new Error('No seats left');
    b.invited.push(...add); await b.save();
  }
  res.json(await b.populate('invited', 'name'));
}));
app.post('/events/:id/decline', auth, wrap(async (req, res) => {
  res.json(await Booking.create({ user: req.uid, event: req.params.id, status: 'declined', reasons: req.body.reasons || [] }));
}));
app.get('/bookings', auth, wrap(async (req, res) => res.json(await Booking.find({ user: req.uid, status: 'confirmed' }).populate('event'))));

// People you've met on 6Flames (demo: every other user).
app.get('/people', auth, wrap(async (req, res) =>
  res.json(await User.find({ _id: { $ne: req.uid }, name: { $exists: true, $ne: '' } }, 'name').sort('name'))));
app.get('/flames', auth, wrap(async (req, res) => {
  const me = await User.findById(req.uid).populate('flames.user', 'name');
  res.json(me.flames.filter(f => f.user));
}));
app.post('/flames', auth, wrap(async (req, res) => {
  const me = await User.findById(req.uid);
  if (!me.flames.some(f => String(f.user) === req.body.uid)) { me.flames.push({ user: req.body.uid }); await me.save(); }
  res.json({ ok: true });
}));
app.put('/flames/:uid', auth, wrap(async (req, res) => {
  const set = {};
  for (const k of ['activities', 'gifts', 'muted', 'blocked']) if (req.body[k] !== undefined) set['flames.$.' + k] = req.body[k];
  await User.updateOne({ _id: req.uid, 'flames.user': req.params.uid }, { $set: set });
  const me = await User.findById(req.uid).populate('flames.user', 'name');
  res.json(me.flames.find(f => String(f.user._id) === req.params.uid));
}));
app.delete('/flames/:uid', auth, wrap(async (req, res) => {
  await User.updateOne({ _id: req.uid }, { $pull: { flames: { user: req.params.uid } } });
  res.json({ ok: true });
}));
// Sticker journey: one sticker per confirmed booking, 6 per batch unlocks a gift card.
app.get('/rewards', auth, wrap(async (req, res) => {
  const n = await Booking.countDocuments({ user: req.uid, status: 'confirmed' });
  res.json({ stickers: n % 6 || (n ? 6 : 0), total: n });
}));

async function seed() {
  if (await Event.countDocuments()) return;
  const d = n => { const x = new Date(); x.setDate(x.getDate() + n); x.setHours(20, 0, 0, 0); return x; };
  await Event.insertMany([
    { title: 'Dinner & chic hotel bar', area: 'GS Road, Guwahati', date: d(1), seats: 4, stops: [
      { time: '8:00 PM', title: 'Continental dinner', place: 'The Maroon Room' }, { time: '10:00 PM', title: 'Chic hotel bar', place: 'Revealed at check-in' }] },
    { title: 'Dinner and arcade', area: 'GS Road, Guwahati', date: d(2), seats: 2, stops: [
      { time: '8:00 PM', title: 'Fancy dinner', place: 'Olive Garden' }, { time: '10:00 PM', title: 'Arcade', place: 'Revealed at check-in' }] },
    { title: 'Sip & Paint', area: 'Uzan Bazar, Guwahati', date: d(2), seats: 1, stops: [{ time: '3:00 PM', title: 'Sip and Paint', place: 'Chai and Sutta' }] },
    { title: 'Pub Hopping', area: 'Ganeshguri, Guwahati', date: d(3), seats: 1, stops: [{ time: '7:00 PM', title: 'Pub Hopping', place: 'Ganeshguri' }] },
  ]);
}
// Demo people so "Met on 6Flames" and the Flames tab have someone to show. Dev only.
async function seedPeople() {
  if (!DEV || await User.exists({ demo: true })) return;
  await User.insertMany(['Radhika', 'Andy', 'Harshita', 'Rishita B.', 'Harsh', 'Aryan', 'Anwesha', 'Aurora', 'Kriti Sharma']
    .map(name => ({ name, demo: true, onboarded: true })));
}
// Extra demo events matching the Experience designs; added once, by title.
async function seedMore() {
  const d = (n, h = 18, m = 30) => { const x = new Date(); x.setDate(x.getDate() + n); x.setHours(h, m, 0, 0); return x; };
  const more = [
    { title: 'Sauna & meditation & chill', area: 'GS Road, Guwahati', date: d(0), seats: 5, stops: [
      { time: '6:30 PM', title: 'Sauna', place: 'Wellness Studio' }, { time: '8:00 PM', title: 'Meditation & chill', place: 'Revealed at check-in' }] },
    { title: 'Italian night: after-work pasta & nightcaps', area: 'Uzan Bazar, Guwahati', date: d(0, 20, 30), seats: 3, stops: [
      { time: '8:30 PM', title: 'Pasta dinner', place: 'Trattoria' }] },
    { title: 'Slow brunch, darts & pool', area: 'Beltola, Guwahati', date: d(4, 11, 30), seats: 4, stops: [
      { time: '11:30 AM', title: 'Brunch', place: 'The Pool Room' }] },
    { title: 'Rooftop tacos & cricket match', area: 'Ganeshguri, Guwahati', date: d(5, 19, 0), seats: 6, stops: [
      { time: '7:00 PM', title: 'Rooftop tacos', place: 'Skyline Terrace' }] },
  ];
  for (const ev of more) if (!(await Event.exists({ title: ev.title }))) await Event.create(ev);
}
mongoose.connect(process.env.MONGODB_URI).then(async () => {
  await seed();
  if (DEV) { await seedPeople(); await seedMore(); }
  app.listen(process.env.PORT || 4000, () => console.log('API on :' + (process.env.PORT || 4000)));
}).catch(e => { console.error('Mongo connection failed:', e.message); process.exit(1); });
