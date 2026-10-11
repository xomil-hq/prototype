require('dotenv').config();
const express = require('express'), cors = require('cors'), jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { Schema, model } = mongoose;
const SECRET = process.env.JWT_SECRET || 'dev-secret';
const DEV = process.env.NODE_ENV !== 'production';

const User = model('User', new Schema({
  phone: String, email: String, name: String, gender: String, birthday: String,
  quiz: [Number], onboarded: { type: Boolean, default: false } }, { timestamps: true }));
const Event = model('Event', new Schema({
  title: String, area: String, date: Date, seats: Number, price: { type: Number, default: 300 },
  image: String, stops: [{ time: String, title: String, place: String }] }));
const Booking = model('Booking', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' }, event: { type: Schema.Types.ObjectId, ref: 'Event' },
  status: { type: String, default: 'confirmed' }, amount: Number, method: String, reasons: [String] },
  { timestamps: true }));

const otps = new Map(); // id -> code (in-memory; swap for SMS/email provider in production)
const app = express();
app.use(cors(), express.json());
const wrap = fn => (req, res) => fn(req, res).catch(e => res.status(400).json({ error: e.message }));
const auth = (req, res, next) => {
  try { req.uid = jwt.verify((req.headers.authorization || '').slice(7), SECRET).uid; next(); }
  catch { res.status(401).json({ error: 'Unauthorized' }); }
};

app.get('/health', wrap(async (req, res) => {
  res.json({ ok: true, database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
}));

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
  const { name, gender, birthday, quiz, onboarded } = req.body;
  res.json(await User.findByIdAndUpdate(req.uid, { name, gender, birthday, quiz, onboarded }, { new: true, omitUndefined: true }));
}));
app.get('/events', auth, wrap(async (req, res) => {
  const q = req.query.q ? { title: new RegExp(req.query.q, 'i') } : {};
  res.json(await Event.find({ ...q, date: { $gte: new Date(Date.now() - 864e5) } }).sort('date'));
}));
app.get('/events/:id', auth, wrap(async (req, res) => res.json(await Event.findById(req.params.id))));
app.post('/events/:id/book', auth, wrap(async (req, res) => {
  // Payment is MOCKED: wire a real gateway (Razorpay etc.) here before charging anyone.
  const ev = await Event.findOneAndUpdate({ _id: req.params.id, seats: { $gt: 0 } }, { $inc: { seats: -1 } }, { new: true });
  if (!ev) throw new Error('No seats left');
  const b = await Booking.create({ user: req.uid, event: ev.id, amount: ev.price, method: req.body.method });
  res.json({ booking: b, event: ev });
}));
app.post('/events/:id/decline', auth, wrap(async (req, res) => {
  res.json(await Booking.create({ user: req.uid, event: req.params.id, status: 'declined', reasons: req.body.reasons || [] }));
}));
app.get('/bookings', auth, wrap(async (req, res) => res.json(await Booking.find({ user: req.uid }).populate('event'))));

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
mongoose.connect(process.env.MONGODB_URI).then(async () => {
  await seed();
  app.listen(process.env.PORT || 4000, () => console.log('API on :' + (process.env.PORT || 4000)));
}).catch(e => { console.error('Mongo connection failed:', e.message); process.exit(1); });
