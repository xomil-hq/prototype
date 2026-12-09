require('dotenv').config();
process.env.TZ = process.env.TZ || 'Asia/Kolkata'; // events are in Guwahati; Vercel's runtime defaults to UTC
const crypto = require('crypto');
const express = require('express'), cors = require('cors'), jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { sendCode, channelReady } = require('./notify');
const idv = require('./idverify');
const geo = require('./geo');
const { Schema, model } = mongoose;
const DEV = process.env.NODE_ENV !== 'production';
if (!DEV && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32))
  throw new Error('JWT_SECRET must be set to a random string of at least 32 characters in production');
const SECRET = process.env.JWT_SECRET || 'dev-secret';
// Demo people (Radhika, Andy...) are only added when SEED_DEMO=true, so a deployment running in
// development mode (dev login code 123456) doesn't fill a real database with fake users.
const SEED_DEMO = process.env.SEED_DEMO === 'true';
const PENDING_MS = 24 * 60 * 60e3; // sign-ups that never enter a name are removed after 24h

const User = model('User', new Schema({
  phone: String, email: String, name: String, gender: String, birthday: String,
  quiz: [Number], onboarded: { type: Boolean, default: false }, demo: Boolean, saveInfo: Boolean,
  // Set when an account is created at login; cleared once the profile has a name. MongoDB deletes
  // the user automatically when it passes (TTL index), so abandoned sign-ups don't pile up.
  pendingUntil: { type: Date, index: { expires: 0 } },
  // Which contact the account first signed in with ('phone' | 'email').
  loginWith: String,
  // Google account id ("sub") once the person has used "Continue with Google".
  googleId: { type: String, unique: true, sparse: true },
  // A phone/email is verified once the user has entered a code sent to it (at login, or when adding
  // it from Profile). Verified contacts are locked: they're how the person logs in.
  phoneVerified: Boolean, emailVerified: Boolean,
  // Public 6Flames ID (e.g. "K7M2Q9"): shown on the profile, shared to be added as a friend.
  userId: { type: String, unique: true, sparse: true },
  // Profile photo version (a timestamp); set when a photo is uploaded, absent when there is none.
  // The image itself is in the Photo collection, served at /users/<id>/photo?v=<photoV>.
  photoV: Number,
  // Identity verified through DigiLocker (see idverify.js). `verifiedAt` is public (the Verified badge).
  // `idv` is private and is ALL that is kept from the document: method ('aadhaar' | 'pan' | 'dl'),
  // provider, the provider's reference id, the last 4 characters of the ID number, and when consent was given.
  // `idKey` is a keyed hash of the ID, so the same ID can't verify a second account.
  verifiedAt: Date,
  idv: { method: String, provider: String, ref: String, last4: String, consentAt: Date },
  idKey: { type: String, unique: true, sparse: true },
  // "Flames" = friends you've met at a table, with what you share with them and your boundaries.
  flames: [{ user: { type: Schema.Types.ObjectId, ref: 'User' }, activities: [String], gifts: [String],
    muted: { type: Boolean, default: false }, blocked: { type: Boolean, default: false } }] }, { timestamps: true }));
const Event = model('Event', new Schema({
  title: String, area: String, date: Date, seats: Number, price: { type: Number, default: 300 },
  // Each stop can carry its exact `address` and `lat`/`lng`. When they're missing, the API looks the place
  // up once (geo.js) and saves the result; `approx` means only the neighbourhood was found.
  image: String, stops: [{ time: String, title: String, place: String,
    address: String, lat: Number, lng: Number, approx: Boolean, geoTriedAt: Date }],
  // Map position of the neighbourhood (`area`), looked up once.
  areaLat: Number, areaLng: Number, areaGeoTriedAt: Date,
  // Conversation starters shown at the top of the table chat (one short question each).
  prompts: [String] }));
// Profile photos: one small JPEG/PNG/WebP per user (the app resizes to ~400px before upload, ~30-80 KB).
const Photo = model('Photo', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', unique: true }, data: Buffer, type: String }, { timestamps: true }));
const PHOTO_MAX_BYTES = 600 * 1024;
const Booking = model('Booking', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' }, event: { type: Schema.Types.ObjectId, ref: 'Event' },
  status: { type: String, default: 'confirmed' }, amount: Number, method: String, reasons: [String],
  // Flames who accepted this person's invite: they're seated at the table and in its chat.
  invited: [{ type: Schema.Types.ObjectId, ref: 'User' }] },
  { timestamps: true }));
// Table invites. Inviting a Flame asks them first: they accept or decline. A seat is held for them while
// they decide; declining, or the inviter taking the invite back, returns it. Accepting seats them
// (added to the inviter's booking.invited). Status: pending | accepted | declined | withdrawn | left
// (accepted, then gave up the seat).
const inviteSchema = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event' }, from: { type: Schema.Types.ObjectId, ref: 'User' },
  to: { type: Schema.Types.ObjectId, ref: 'User' }, status: { type: String, default: 'pending' }, answeredAt: Date },
  { timestamps: true });
inviteSchema.index({ to: 1, status: 1 });
inviteSchema.index({ event: 1, from: 1, status: 1 });
const Invite = model('Invite', inviteSchema);
// One DigiLocker check in progress. Holds no personal data: just which document, the provider's ids and
// the outcome. Deleted after a day. Status: pending | checking | verified | failed.
const IdCheck = model('IdCheck', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true }, vid: { type: String, unique: true },
  doc: String, provider: String, ref: String, consentAt: Date, status: { type: String, default: 'pending' }, reason: String,
  test: String, // test mode only: what the simulated DigiLocker page answered (allow | mismatch | deny)
  createdAt: { type: Date, default: Date.now, index: { expires: 86400 } } }));
const ID_CHECKS_PER_DAY = 5; // each real check costs money
const ID_LINK_MS = 15 * 60e3; // DigiLocker links last ~10 minutes; give up on a check after 15

// Table chat ("pod"): one group chat per event, for everyone with a seat (booked or invited).
// `system` messages are written by the server (someone took or gave up a seat).
const messageSchema = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event' }, user: { type: Schema.Types.ObjectId, ref: 'User' },
  text: String, system: Boolean }, { timestamps: true });
messageSchema.index({ event: 1, createdAt: -1 });
const Message = model('Message', messageSchema);
const MSG_MAX = 500, MSG_GAP_MS = 2000;
// A table's chat opens 3 hours before the table starts. Until then the pod shows who's seated and
// the plan, but no messages can be read or sent (seat notes wait and appear once it opens).
const CHAT_OPENS_BEFORE_MS = 3 * 3600e3;
const chatOpensAt = ev => new Date(+new Date(ev.date) - CHAT_OPENS_BEFORE_MS);
const chatOpen = ev => !ev.date || Date.now() >= +chatOpensAt(ev);
const opensText = ev => chatOpensAt(ev).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const DEFAULT_PROMPTS = ['What’s the best thing you ate this month?', 'What would you do with a free Saturday in the city?', 'What’s a small thing that made your week?'];

// Login codes live in MongoDB (not memory) so they work across serverless instances.
// Only a hash is stored; documents expire automatically via the TTL index.
const Otp = model('Otp', new Schema({
  id: { type: String, unique: true }, hash: String, attempts: { type: Number, default: 0 },
  sentAt: Date, expiresAt: { type: Date, index: { expires: 0 } } }));
const hashCode = (id, code) => crypto.createHmac('sha256', SECRET).update(id + ':' + code).digest('hex');
const OTP_TTL = 10 * 60e3, RESEND_AFTER = 30e3, MAX_ATTEMPTS = 3;
// When the last codes were sent to an email/phone (_id), newest first. Deleted after a day without requests.
const DAY = 864e5, CODES_PER_DAY = 10;
const OtpDay = model('OtpDay', new Schema({ _id: String, sent: [Date], expiresAt: { type: Date, index: { expires: 0 } } }));
// Counts one code to `to`; returns a function that takes it back. Refuses when CODES_PER_DAY went out in the last 24 hours.
async function countCode(to) {
  const now = new Date(), oldest = 'sent.' + (CODES_PER_DAY - 1);
  await OtpDay.updateOne({ _id: to }, { expiresAt: new Date(+now + DAY) }, { upsert: true }).catch(e => { if (e.code !== 11000) throw e; });
  // Checked and counted in one step, so requests sent together can't go over.
  const ok = await OtpDay.findOneAndUpdate({ _id: to, $or: [{ [oldest]: { $exists: false } }, { [oldest]: { $lte: new Date(now - DAY) } }] },
    { $push: { sent: { $each: [now], $position: 0, $slice: CODES_PER_DAY } } });
  if (!ok) throw fail(429, "You've asked for too many codes today. Try again tomorrow.");
  return () => OtpDay.updateOne({ _id: to }, { $pull: { sent: now } });
}

// 6Flames IDs: 6 characters from an alphabet without look-alikes (no 0/O, 1/I/L), e.g. "K7M2Q9".
const ID_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
async function newUserId() {
  for (;;) {
    const id = Array.from({ length: 6 }, () => ID_ALPHABET[crypto.randomInt(ID_ALPHABET.length)]).join('');
    if (!(await User.exists({ userId: id }))) return id;
  }
}
// Accepts "k7m2q9", "#K7M2Q9", "@K7M2Q9", "K7M 2Q9" -> "K7M2Q9"; '' if it can't be an ID.
const normUserId = raw => {
  const s = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-Z0-9]{6}$/.test(s) ? s : '';
};
// Fields other people may see about a user (verifiedAt = the Verified badge).
const PUBLIC = 'name userId photoV verifiedAt';
// Gives every account without a 6Flames ID one (accounts created before IDs existed).
async function backfillUserIds() {
  for (const u of await User.find({ userId: { $exists: false } }, '_id')) {
    await User.updateOne({ _id: u._id, userId: { $exists: false } }, { $set: { userId: await newUserId() } }).catch(() => {});
  }
}

// One shared connection, reused across requests (and across warm serverless invocations).
let ready;
function connectDB() {
  if (!ready) ready = mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000, maxPoolSize: 10 }).then(async () => {
    // Only an empty database must be seeded before the first request is answered.
    if (!(await Event.exists({}))) await seed();
    // Tidy-up and demo data run in the background so a cold start doesn't wait on ~15 queries.
    maintenance().catch(e => console.error('Startup maintenance failed:', e.message));
  }).catch(e => { ready = null; throw e; });
  return ready;
}
async function maintenance() {
  await seed(); // removes duplicate demo events left by earlier parallel starts
  await cleanupUsers();
  if (SEED_DEMO) await seedPeople();
  if (DEV) await seedMore();
  await backfillUserIds();
}

const app = express();
// CORS_ORIGIN: comma-separated list of allowed web origins (e.g. https://6flames.vercel.app). Unset = allow all.
const origins = (process.env.CORS_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
// 1 MB request limit: enough for a resized profile photo sent as base64, still small for everything else.
app.use(cors(origins.length ? { origin: origins, exposedHeaders: ['Server-Timing'] } : { exposedHeaders: ['Server-Timing'] }), express.json({ limit: '1mb' }));
// Server-Timing header on every JSON response: total time spent in the API (visible in browser dev tools).
app.use((req, res, next) => {
  const t0 = process.hrtime.bigint(), json = res.json.bind(res);
  res.json = body => { res.set('Server-Timing', `app;dur=${(Number(process.hrtime.bigint() - t0) / 1e6).toFixed(1)}`); return json(body); };
  next();
});
app.use((req, res, next) => connectDB().then(() => next(), e => { console.error('DB connection failed:', e.message); res.status(503).json({ error: 'Service unavailable, try again shortly' }); }));
const wrap = fn => (req, res) => fn(req, res).catch(e => res.status(e.status || 400).json({ error: e.message }));
const fail = (status, message) => Object.assign(new Error(message), { status });
const auth = (req, res, next) => {
  try { req.uid = jwt.verify((req.headers.authorization || '').slice(7), SECRET).uid; next(); }
  catch { res.status(401).json({ error: 'Unauthorized' }); }
};

// Date of birth: YYYY-MM-DD, a real date, not in the future, age 18-100 (same as app/src/validate.js).
function dobError(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return 'Date of birth must be in the format YYYY-MM-DD';
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return 'That date doesn’t exist';
  const now = new Date();
  if (date > now) return 'Date of birth can’t be in the future';
  let age = now.getUTCFullYear() - y;
  if (now.getUTCMonth() < mo - 1 || (now.getUTCMonth() === mo - 1 && now.getUTCDate() < d)) age--;
  if (age < 18) return 'You must be at least 18 to join 6Flames';
  if (age > 100) return 'Please check the year';
  return '';
}
// Guardrails (same rules as app/src/validate.js):
//   email: a normal address ending in ".com"; phone: Indian mobile, 10 digits starting 6-9, stored as +91XXXXXXXXXX.
const normId = raw => {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('@')) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new Error('Enter a valid email address');
    if (!s.endsWith('.com')) throw new Error('Email must end with .com');
    return s;
  }
  let d = s.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length !== 10) throw new Error('Phone number must be exactly 10 digits');
  if (!/^[6-9]/.test(d)) throw new Error('Enter a valid mobile number (starts with 6, 7, 8 or 9)');
  return '+91' + d;
};

// One-time codes (login, and verifying a phone/email added from Profile).
// `key` names the code in the database; `to` is the phone/email it is sent to.
// Sent by email or WhatsApp when that channel is configured; in dev without a provider the code is
// 123456 and is returned to the app so you can test.
async function issueCode(key, to) {
  const isEmail = to.includes('@'), real = channelReady(to);
  if (!real && !DEV) throw fail(503, isEmail ? 'Email codes are not available right now. Try your phone number.'
    : 'WhatsApp codes are not available right now. Log in with your email for now.');
  const code = real ? String(crypto.randomInt(100000, 1000000)) : '123456';
  const tooSoon = () => fail(429, 'Please wait a few seconds before asking for a new code');
  if (await Otp.exists({ id: key, sentAt: { $gt: new Date(Date.now() - RESEND_AFTER) } })) throw tooSoon();
  const uncount = await countCode(to);
  // One step, so requests sent together can't each get a code: when a recent one exists the filter misses,
  // the upsert tries to insert a second document for this id, and the unique index refuses it (11000).
  try {
    await Otp.findOneAndUpdate({ id: key, sentAt: { $lte: new Date(Date.now() - RESEND_AFTER) } },
      { hash: hashCode(key, code), attempts: 0, sentAt: new Date(), expiresAt: new Date(Date.now() + OTP_TTL) }, { upsert: true });
  } catch (e) { await uncount(); throw e.code === 11000 ? tooSoon() : e; }
  let sentVia = isEmail ? 'email' : 'whatsapp';
  if (real) {
    try { sentVia = await sendCode(to, code); }
    catch (e) { await Otp.deleteOne({ id: key }); await uncount(); throw fail(502, e.message); }
  }
  return { ok: true, sentVia, ...(!real && { devOtp: code }) };
}
async function checkCode(key, code) {
  // The try is counted before the code is compared, so guesses sent together can't get past the limit.
  const otp = await Otp.findOneAndUpdate({ id: key, expiresAt: { $gt: new Date() }, attempts: { $lt: MAX_ATTEMPTS } }, { $inc: { attempts: 1 } });
  if (!otp) throw await Otp.exists({ id: key, expiresAt: { $gt: new Date() } })
    ? fail(429, 'Too many wrong codes. Ask for a new one.') : new Error('This code has expired. Ask for a new one.');
  const given = Buffer.from(hashCode(key, String(code || ''))), want = Buffer.from(otp.hash);
  if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) throw new Error('Invalid code');
  // Only the request that removes the code gets in, so it works once.
  if (!(await Otp.deleteOne({ _id: otp._id, hash: otp.hash })).deletedCount) throw new Error('This code has expired. Ask for a new one.');
}
const contactKey = v => (v.includes('@') ? 'email' : 'phone');

// Login: a code to the email, or to the phone on WhatsApp;
// entering it signs in and marks that contact verified (locked).
app.post('/auth/otp', wrap(async (req, res) => {
  const id = normId(req.body.id);
  res.json(await issueCode(id, id));
}));
app.post('/auth/verify', wrap(async (req, res) => {
  const id = normId(req.body.id);
  await checkCode(id, req.body.code);
  const k = contactKey(id);
  let user = await User.findOne({ [k]: id });
  if (!user) user = await User.create({ [k]: id, [k + 'Verified']: true, loginWith: k, userId: await newUserId(), pendingUntil: new Date(Date.now() + PENDING_MS) });
  else if (!user[k + 'Verified'] || !user.loginWith) {
    user[k + 'Verified'] = true; user.loginWith ||= k; await user.save();
  }
  res.json({ token: jwt.sign({ uid: user.id }, SECRET, { expiresIn: '30d' }), user: meView(user) });
}));
// "Continue with Google": the app sends the ID token Google gave it; we check it with Google, then sign in
// the account with that Google id or that (verified) email, or create one. GOOGLE_CLIENT_IDS lists the
// OAuth client ids the token may be for (web, iOS, Android), comma-separated.
const googleClientIds = () => (process.env.GOOGLE_CLIENT_IDS || '').split(',').map(s => s.trim()).filter(Boolean);
async function verifyGoogleToken(idToken) {
  if (!googleClientIds().length) throw fail(503, 'Google sign-in isn’t set up yet. Log in with your email for now.');
  if (!idToken || typeof idToken !== 'string') throw fail(400, 'Missing Google sign-in token');
  let info;
  try {
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken));
    info = r.ok ? await r.json() : null;
  } catch { throw fail(502, 'Couldn’t reach Google. Try again.'); }
  // tokeninfo has already checked the signature and expiry; we check who it was issued to and by.
  if (!info || !googleClientIds().includes(info.aud) || !['accounts.google.com', 'https://accounts.google.com'].includes(info.iss))
    throw fail(401, 'Google sign-in failed. Try again.');
  if (info.email_verified !== 'true' && info.email_verified !== true) throw fail(401, 'Your Google email isn’t verified yet');
  return { sub: String(info.sub), email: String(info.email || '').trim().toLowerCase() };
}
app.post('/auth/google', wrap(async (req, res) => {
  const { sub, email } = await verifyGoogleToken(req.body.idToken);
  let user = await User.findOne({ googleId: sub }) || (email && await User.findOne({ email }));
  if (!user) user = await User.create({ email, emailVerified: true, loginWith: 'email', googleId: sub, userId: await newUserId(), pendingUntil: new Date(Date.now() + PENDING_MS) });
  else {
    user.googleId ||= sub;
    if (email && user.email === email) user.emailVerified = true; // Google has confirmed it
    user.loginWith ||= 'email';
    await user.save();
  }
  res.json({ token: jwt.sign({ uid: user.id }, SECRET, { expiresIn: '30d' }), user: meView(user) });
}));

// Accounts from before verification flags existed: the contact they signed in with counts as verified.
const loginKey = u => u.loginWith || (u.phone ? 'phone' : 'email');
const isVerified = (u, k) => !!u[k] && (!!u[k + 'Verified'] || loginKey(u) === k);
const meView = u => {
  if (!u) return u;
  const { idKey, ...o } = u.toObject(); // the ID hash never leaves the server
  return { ...o, loginWith: loginKey(u), phoneVerified: isVerified(u, 'phone'), emailVerified: isVerified(u, 'email') };
};

// Add a phone/email from Profile: send a code to it (a phone's goes on WhatsApp), then confirm.
// Once verified it's locked.
app.post('/me/contact/otp', auth, wrap(async (req, res) => {
  const me = await User.findById(req.uid);
  if (!me) throw fail(401, 'Unauthorized');
  const value = normId(req.body.value), k = contactKey(value);
  if (isVerified(me, k)) throw fail(403, `Your ${k === 'email' ? 'email' : 'phone number'} is already verified and can't be changed.`);
  if (await User.exists({ _id: { $ne: me._id }, [k]: value })) throw fail(409, `That ${k === 'email' ? 'email' : 'phone number'} is already used by another account`);
  res.json(await issueCode(`link:${me.id}:${value}`, value));
}));
app.post('/me/contact/verify', auth, wrap(async (req, res) => {
  const me = await User.findById(req.uid);
  if (!me) throw fail(401, 'Unauthorized');
  const value = normId(req.body.value), k = contactKey(value);
  if (isVerified(me, k)) throw fail(403, `Your ${k === 'email' ? 'email' : 'phone number'} is already verified and can't be changed.`);
  await checkCode(`link:${me.id}:${value}`, req.body.code);
  if (await User.exists({ _id: { $ne: me._id }, [k]: value })) throw fail(409, `That ${k === 'email' ? 'email' : 'phone number'} is already used by another account`);
  res.json(meView(await User.findByIdAndUpdate(me._id, { $set: { [k]: value, [k + 'Verified']: true } }, { new: true })));
}));
app.get('/me', auth, wrap(async (req, res) => {
  let me = await User.findById(req.uid);
  if (me && !me.userId) { me.userId = await newUserId(); await me.save(); } // older accounts get theirs on first load
  res.json(meView(me));
}));
app.put('/me', auth, wrap(async (req, res) => {
  const me = await User.findById(req.uid);
  if (!me) throw fail(401, 'Unauthorized');
  const { gender, birthday, quiz, onboarded, saveInfo } = req.body;
  if (birthday !== undefined) { const err = dobError(birthday); if (err) throw new Error(err); }
  // Once checked against an ID, the date of birth is fixed.
  if (birthday !== undefined && me.verifiedAt && birthday !== me.birthday)
    throw fail(403, 'Your date of birth was checked against your ID and can’t be changed. Contact support if it’s wrong.');
  if (gender !== undefined && !['Female', 'Male', 'Other'].includes(gender)) throw new Error('Choose Female, Male or Other');
  const set = { gender, birthday, quiz, onboarded, saveInfo };
  const unset = {};
  // The name is set once, at sign-up, and can't be changed afterwards.
  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim().replace(/\s+/g, ' ');
    if (me.name) { if (name !== me.name) throw fail(403, "Your name can't be changed after sign-up. Contact support if it's wrong."); }
    else if (!name) throw new Error('Please enter your name');
    else if (name.length > 60) throw new Error('Name is too long');
    else { set.name = name; unset.pendingUntil = 1; }
  }
  // Phone and email can't be set here: they're added through /me/contact (verified by code) and then
  // locked. Sending the current value back is fine; a different one is refused.
  for (const k of ['phone', 'email']) {
    if (req.body[k] === undefined) continue;
    const v = String(req.body[k]).trim();
    if (!v && !me[k]) continue;
    let same;
    try { same = normId(v) === me[k]; } catch { same = false; }
    if (!same) throw fail(403, isVerified(me, k)
      ? `Your ${k === 'email' ? 'email' : 'phone number'} is verified and can't be changed. Contact support if you need to update it.`
      : `Verify your ${k === 'email' ? 'email' : 'phone number'} with a code to add it.`);
  }
  Object.keys(set).forEach(k => set[k] === undefined && delete set[k]);
  const update = { $set: set, ...(Object.keys(unset).length && { $unset: unset }) };
  res.json(meView(await User.findByIdAndUpdate(req.uid, update, { new: true })));
}));
app.delete('/me', auth, wrap(async (req, res) => {
  // Open invites to or from this account give their held seats back.
  for (const inv of await Invite.find({ status: 'pending', $or: [{ from: req.uid }, { to: req.uid }] }, 'event'))
    await Event.updateOne({ _id: inv.event }, { $inc: { seats: 1 } });
  await Invite.deleteMany({ $or: [{ from: req.uid }, { to: req.uid }] });
  await IdCheck.deleteMany({ user: req.uid });
  await Booking.deleteMany({ user: req.uid });
  await Message.deleteMany({ user: req.uid });
  await Booking.updateMany({ invited: req.uid }, { $pull: { invited: req.uid } });
  await Photo.deleteOne({ user: req.uid });
  await User.updateMany({}, { $pull: { flames: { user: req.uid } } });
  await User.findByIdAndDelete(req.uid);
  res.json({ ok: true });
}));

// Profile photo. Upload: { data: base64 or data: URL }. The file type is read from the image bytes,
// not trusted from the client; only JPEG, PNG and WebP are accepted.
const sniffImage = b =>
  b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg'
  : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'image/png'
  : b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP' ? 'image/webp' : '';
app.put('/me/photo', auth, wrap(async (req, res) => {
  const raw = String(req.body.data || '').replace(/^data:[^;]+;base64,/, '');
  const buf = Buffer.from(raw, 'base64');
  if (!buf.length) throw new Error('Choose a photo to upload');
  if (buf.length > PHOTO_MAX_BYTES) throw fail(413, 'That photo is too large. Please choose a smaller one.');
  const type = sniffImage(buf);
  if (!type) throw new Error('Please choose a JPEG, PNG or WebP photo');
  await Photo.findOneAndUpdate({ user: req.uid }, { data: buf, type }, { upsert: true });
  res.json(meView(await User.findByIdAndUpdate(req.uid, { $set: { photoV: Date.now() } }, { new: true })));
}));
app.delete('/me/photo', auth, wrap(async (req, res) => {
  await Photo.deleteOne({ user: req.uid });
  res.json(meView(await User.findByIdAndUpdate(req.uid, { $unset: { photoV: 1 } }, { new: true })));
}));
// Public image URL (used directly in <Image>). `?v=` changes with every upload, so it can be cached for good.
app.get('/users/:id/photo', async (req, res) => {
  try {
    const p = await Photo.findOne({ user: req.params.id }, 'data type');
    if (!p) return res.status(404).end();
    res.set({ 'Content-Type': p.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' }).send(p.data);
  } catch { res.status(404).end(); }
});

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dayRange = s => { const a = new Date(s + 'T00:00:00'); return { $gte: a, $lt: new Date(+a + 864e5) }; };
// Filters: q (title search), areas (comma-separated neighbourhoods), dates (comma-separated YYYY-MM-DD).
app.get('/events', auth, wrap(async (req, res) => {
  const and = [{ date: { $gte: new Date(Date.now() - 864e5) } }];
  if (req.query.q) and.push({ title: new RegExp(escapeRe(req.query.q), 'i') });
  if (req.query.areas) and.push({ $or: req.query.areas.split(',').map(a => ({ area: new RegExp('^' + escapeRe(a.trim()), 'i') })) });
  if (req.query.dates) and.push({ $or: req.query.dates.split(',').map(d => ({ date: dayRange(d) })) });
  res.json((await Event.find({ $and: and }).sort('date')).map(publicEvent));
}));
// An event without its map data: exact addresses and pins only come from /events/:id/places, to seated people.
function publicEvent(ev) {
  const { areaLat, areaLng, areaGeoTriedAt, ...o } = ev.toObject();
  o.stops = (o.stops || []).map(({ address, lat, lng, approx, geoTriedAt, ...s }) => s);
  return o;
}
app.get('/events/:id', auth, wrap(async (req, res) => {
  const ev = await Event.findById(req.params.id);
  if (!ev) throw new Error('Event not found');
  const booking = await Booking.findOne({ user: req.uid, event: ev.id, status: 'confirmed' }).populate('invited', PUBLIC);
  // `guest`: seated through a Flame's invite rather than their own booking.
  const guest = !!(await Booking.exists({ invited: req.uid, event: ev.id, status: 'confirmed' }));
  res.json({ ...publicEvent(ev), booking, guest, pending: booking ? await pendingInvitees(ev.id, req.uid) : [] });
}));
app.post('/events/:id/book', auth, wrap(async (req, res) => {
  // Payment is MOCKED: wire a real gateway (Razorpay etc.) here before charging anyone.
  if (await Booking.exists({ user: req.uid, event: req.params.id, status: 'confirmed' })) throw new Error('You already have a seat at this table');
  // Takes the seat only if the table hasn't started (a table without a date can always be booked).
  const ev = await Event.findOneAndUpdate({ _id: req.params.id, seats: { $gt: 0 }, $or: [{ date: null }, { date: { $gt: new Date() } }] },
    { $inc: { seats: -1 } }, { new: true });
  if (!ev) {
    const t = await Event.findById(req.params.id, 'date');
    if (!t) throw fail(404, 'Event not found');
    throw new Error(t.date && +t.date <= Date.now() ? 'This table has already started' : 'No seats left');
  }
  const off = { drink10: 0.1, meal20: 0.2 }[req.body.giftCard] || 0;
  const b = await Booking.create({ user: req.uid, event: ev.id, amount: Math.round(ev.price * (1 - off)), method: req.body.method });
  // Booking your own seat answers any open invites to this table, so their held seats go back.
  const open = await Invite.find({ event: ev.id, to: req.uid, status: 'pending' }, '_id');
  for (const inv of open) await closeInvite({ _id: inv._id }, 'declined');
  await systemMessage(ev.id, req.uid, 'took a seat');
  res.json({ booking: b, event: open.length ? await Event.findById(ev.id) : ev });
}));
// Give up your seat: cancels your own booking, or leaves the table if a Flame's invite seated you.
app.delete('/events/:id/book', auth, wrap(async (req, res) => {
  const b = await Booking.findOneAndUpdate({ user: req.uid, event: req.params.id, status: 'confirmed' }, { status: 'cancelled' }, { new: true });
  if (!b) {
    // One step, so leaving twice can't return the seat twice. The host keeps their seat and can invite again.
    const host = await Booking.findOneAndUpdate({ event: req.params.id, status: 'confirmed', invited: req.uid }, { $pull: { invited: req.uid } });
    if (!host) throw new Error('No booking to cancel');
    await Event.updateOne({ _id: req.params.id }, { $inc: { seats: 1 } });
    await Invite.updateMany({ event: req.params.id, to: req.uid, status: 'accepted' }, { status: 'left' });
    await systemMessage(req.params.id, req.uid, 'gave up their seat');
    return res.json({ ok: true });
  }
  // Your seat, the seats of Flames who joined through you (they leave with you), and seats held for
  // invites still waiting for an answer all go back.
  let held = 0;
  for (const inv of await Invite.find({ event: req.params.id, from: req.uid, status: 'pending' }, '_id'))
    if (await Invite.findOneAndUpdate({ _id: inv._id, status: 'pending' }, { status: 'withdrawn', answeredAt: new Date() })) held++;
  await Event.updateOne({ _id: req.params.id }, { $inc: { seats: 1 + b.invited.length + held } });
  await systemMessage(req.params.id, req.uid, 'gave up their seat');
  res.json(b);
}));

// ---- Table invites ----
// People you've invited to this table who haven't answered yet.
async function pendingInvitees(eventId, uid) {
  return (await Invite.find({ event: eventId, from: uid, status: 'pending' }).populate('to', PUBLIC)).map(i => i.to).filter(Boolean);
}
// Closes one pending invite (pending -> status) and gives its held seat back. Returns the invite, or
// null if it was no longer pending (so a seat is never returned twice).
async function closeInvite(query, status) {
  const inv = await Invite.findOneAndUpdate({ ...query, status: 'pending' }, { status, answeredAt: new Date() });
  if (inv) await Event.updateOne({ _id: inv.event }, { $inc: { seats: 1 } });
  return inv;
}
// Each booking can bring ONE person: an invite waiting for an answer or one that was accepted both use it.
// If the friend declines, or you take the invite back, you can invite someone else.
const INVITES_PER_BOOKING = 1;
const ONE_INVITE = 'You can invite only one person to a table.';
// Invite a Flame to your table: { uids: [id] }. The invite holds one of the table's seats until they answer.
app.post('/events/:id/invite', auth, wrap(async (req, res) => {
  const b = await Booking.findOne({ user: req.uid, event: req.params.id, status: 'confirmed' });
  if (!b) throw new Error('Book your own seat before inviting Flames');
  const when = await Event.findById(req.params.id, 'date');
  if (!when) throw fail(404, 'Event not found');
  if (+when.date < Date.now()) throw new Error('This table has already started');
  const state = async () => ({ booking: await b.populate('invited', PUBLIC), pending: await pendingInvitees(req.params.id, req.uid) });
  const uids = [...new Set((req.body.uids || []).map(String))].filter(u => mongoose.isValidObjectId(u) && u !== String(req.uid));
  if (uids.length > INVITES_PER_BOOKING) throw new Error(ONE_INVITE);
  if (!uids.length) return res.json(await state());
  const [uid] = uids;
  const open = await Invite.find({ event: req.params.id, from: req.uid, status: 'pending' }, 'to');
  if (open.some(i => String(i.to) === uid)) return res.json(await state()); // already invited them: nothing to do
  if (b.invited.length + open.length >= INVITES_PER_BOOKING) throw fail(409, b.invited.length
    ? `${ONE_INVITE} Your guest has already joined.` : `${ONE_INVITE} Take back your current invite to invite someone else.`);
  if ((await seatedIds(req.params.id)).includes(uid)) throw new Error('They already have a seat at this table');
  const person = await User.findOne({ _id: uid, name: { $exists: true, $ne: '' } }, 'flames');
  if (!person) throw fail(404, 'That person was not found');
  // Someone who has blocked you doesn't receive your invite: it's recorded as declined and holds no seat.
  if ((person.flames || []).some(f => String(f.user) === String(req.uid) && f.blocked)) {
    await Invite.create({ event: req.params.id, from: req.uid, to: person._id, status: 'declined', answeredAt: new Date() });
    return res.json(await state());
  }
  if (!(await Event.findOneAndUpdate({ _id: req.params.id, seats: { $gte: 1 } }, { $inc: { seats: -1 } }, { new: true }))) throw new Error('No seats left');
  const inv = await Invite.create({ event: req.params.id, from: req.uid, to: person._id });
  // Two invites sent at the same moment (e.g. a double tap) could both pass the check above: undo this one.
  if (b.invited.length + await Invite.countDocuments({ event: req.params.id, from: req.uid, status: 'pending' }) > INVITES_PER_BOOKING) {
    await closeInvite({ _id: inv._id }, 'withdrawn');
    throw fail(409, ONE_INVITE);
  }
  res.json(await state());
}));
// Take back an invite that hasn't been answered yet; its seat is freed.
app.delete('/events/:id/invite/:uid', auth, wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.uid)) throw fail(404, 'No open invite to take back');
  const inv = await closeInvite({ event: req.params.id, from: req.uid, to: req.params.uid }, 'withdrawn');
  if (!inv) throw fail(404, 'No open invite to take back');
  res.json({ ok: true, pending: await pendingInvitees(req.params.id, req.uid) });
}));
// Invites waiting for your answer (tables that haven't started yet).
app.get('/invites', auth, wrap(async (req, res) => {
  const list = await Invite.find({ to: req.uid, status: 'pending' }).sort({ createdAt: -1 })
    .populate('event', 'title area date image price').populate('from', PUBLIC);
  res.json(list.filter(i => i.event && i.from && +i.event.date > Date.now())
    .map(i => ({ _id: i._id, event: i.event, from: i.from, at: i.createdAt })));
}));
// Accept: you take the seat held for you and join the table's chat.
app.post('/invites/:id/accept', auth, wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, 'This invite is no longer open');
  const inv = await Invite.findOne({ _id: req.params.id, to: req.uid, status: 'pending' });
  if (!inv) throw fail(404, 'This invite is no longer open');
  const stop = async (status, msg) => { await closeInvite({ _id: inv._id }, status); throw fail(409, msg); };
  const ev = await Event.findById(inv.event, 'date');
  if (!ev || +ev.date < Date.now()) await stop('withdrawn', 'This table has already started');
  if ((await seatedIds(inv.event)).includes(String(req.uid))) await stop('declined', 'You already have a seat at this table');
  const b = await Booking.findOne({ user: inv.from, event: inv.event, status: 'confirmed' });
  if (!b) await stop('withdrawn', 'Your friend gave up their seat, so this invite is no longer open');
  // Claims the invite in one step, so accepting twice can't seat you twice.
  if (!(await Invite.findOneAndUpdate({ _id: inv._id, status: 'pending' }, { status: 'accepted', answeredAt: new Date() })))
    throw fail(409, 'This invite is no longer open');
  await Booking.updateOne({ _id: b._id }, { $addToSet: { invited: inv.to } });
  const host = await User.findById(inv.from, 'name');
  await systemMessage(inv.event, req.uid, `joined the table (invited by ${firstName(host)})`);
  res.json({ ok: true, event: inv.event });
}));
// Decline: the seat held for you goes back to the table. The inviter just sees that you said no.
app.post('/invites/:id/decline', auth, wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || !(await closeInvite({ _id: req.params.id, to: req.uid }, 'declined')))
    throw fail(404, 'This invite is no longer open');
  res.json({ ok: true });
}));
app.post('/events/:id/decline', auth, wrap(async (req, res) => {
  res.json(await Booking.create({ user: req.uid, event: req.params.id, status: 'declined', reasons: req.body.reasons || [] }));
}));
app.get('/bookings', auth, wrap(async (req, res) => res.json(await Booking.find({ user: req.uid, status: 'confirmed' }).populate('event'))));

// ---- Places on a map ----
// Where a table's stops are. The exact place (name, address, map pin) is only for people seated at the
// table; everyone else, and stops announced at check-in, get the neighbourhood only.
const GEO_RETRY_MS = 7 * 864e5; // a place that couldn't be found is looked up again after a week
const LOOKUPS_PER_REQUEST = 3; // keeps a first visit quick (the free geocoder allows 1 lookup a second)
// Looks up missing coordinates (the area, and the stops when `withStops`) and saves them on the event.
async function locate(ev, withStops) {
  let lookups = 0, changed = false;
  const stale = t => !t || Date.now() - t > GEO_RETRY_MS;
  // undefined = not tried (lookup limit reached, or the geocoder was down): try again on a later visit.
  const lookup = async q => { if (lookups++ >= LOOKUPS_PER_REQUEST) return undefined; try { return await geo.geocode(q); } catch { lookups = Infinity; return undefined; } };
  if (ev.areaLat == null && ev.area && stale(ev.areaGeoTriedAt)) {
    const hit = await lookup(ev.area);
    if (hit !== undefined) { changed = true; ev.areaGeoTriedAt = new Date(); if (hit) { ev.areaLat = hit.lat; ev.areaLng = hit.lng; } }
  }
  for (const s of withStops ? ev.stops : []) {
    if (geo.revealedLater(s.place) || (s.lat != null && !s.approx) || !stale(s.geoTriedAt)) continue;
    const hit = await lookup(s.address || `${s.place}, ${ev.area}`);
    if (hit === undefined) break;
    changed = true; s.geoTriedAt = new Date();
    if (hit) Object.assign(s, { lat: hit.lat, lng: hit.lng, approx: false });
    else if (s.lat == null && ev.areaLat != null) Object.assign(s, { lat: ev.areaLat, lng: ev.areaLng, approx: true }); // neighbourhood only
  }
  if (!changed) return;
  const set = { stops: ev.stops };
  for (const k of ['areaLat', 'areaLng', 'areaGeoTriedAt']) if (ev[k] != null) set[k] = ev[k];
  await Event.updateOne({ _id: ev._id }, { $set: set });
}
// { seated, title, date, area: { name, lat, lng }, stops: [{ index, time, title, hidden, later,
//   place?, address?, lat?, lng?, approx?, query? }] }. `query` is the text to search in a maps app.
app.get('/events/:id/places', auth, wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, 'Event not found');
  const ev = await Event.findById(req.params.id);
  if (!ev) throw fail(404, 'Event not found');
  const seated = (await seatedIds(ev.id)).includes(String(req.uid)); // booked, or joined through an invite
  await locate(ev, seated).catch(e => console.error('Locating places failed:', e.message));
  res.json({ seated, title: ev.title, date: ev.date, area: { name: ev.area, lat: ev.areaLat ?? null, lng: ev.areaLng ?? null },
    stops: ev.stops.map((s, i) => {
      const later = geo.revealedLater(s.place), open = seated && !later;
      return { index: i, time: s.time, title: s.title, later, hidden: !open,
        ...(open && { place: s.place, address: s.address || null, lat: s.lat ?? null, lng: s.lng ?? null, approx: !!s.approx,
          query: s.address || [s.place, ev.area].filter(Boolean).join(', ') }) };
    }) });
}));

// ---- Table chats ("pods") ----
// Other people only ever see a first name in the chat.
const firstName = u => String((u && u.name) || 'Someone').trim().split(/\s+/)[0];
async function systemMessage(eventId, uid, what) {
  const u = await User.findById(uid, 'name');
  await Message.create({ event: eventId, user: uid, system: true, text: `${firstName(u)} ${what}` }).catch(() => {});
}
// Everyone seated at a table: people with a confirmed booking and the Flames they invited.
async function seatedIds(eventId) {
  const ids = new Set();
  for (const b of await Booking.find({ event: eventId, status: 'confirmed' }, 'user invited')) {
    ids.add(String(b.user)); b.invited.forEach(x => ids.add(String(x)));
  }
  return [...ids];
}
// 'seated' can read and post; 'left' (gave up their seat) can only read; null has no access.
async function podAccess(eventId, uid) {
  if (!mongoose.isValidObjectId(eventId)) return null;
  if ((await seatedIds(eventId)).includes(String(uid))) return 'seated';
  // Gave up their seat (booked or as a guest), or was invited to a booking that was later cancelled.
  return (await Booking.exists({ event: eventId, status: 'cancelled', $or: [{ user: uid }, { invited: uid }] }))
    || (await Invite.exists({ event: eventId, to: uid, status: 'left' })) ? 'left' : null;
}
const msgOut = (m, names) => ({ _id: m._id, user: m.user, name: names[String(m.user)] || 'Someone', text: m.text, system: !!m.system, at: m.createdAt });

// Your pods: every table you have (or had) a seat at, with its last message.
app.get('/pods', auth, wrap(async (req, res) => {
  const mine = await Booking.find({ $or: [{ user: req.uid }, { invited: req.uid }], status: { $in: ['confirmed', 'cancelled'] } }).populate('event');
  const byEvent = {};
  for (const b of mine) {
    if (!b.event) continue;
    const k = String(b.event._id), seated = b.status === 'confirmed';
    if (!byEvent[k] || seated) byEvent[k] = { event: b.event, status: seated ? 'seated' : 'left' };
  }
  for (const i of await Invite.find({ to: req.uid, status: 'left' }).populate('event'))
    if (i.event) byEvent[String(i.event._id)] ||= { event: i.event, status: 'left' };
  const now = Date.now() - 6 * 3600e3; // a table counts as "coming up" until a few hours after it starts
  const out = await Promise.all(Object.values(byEvent).map(async ({ event, status }) => {
    const [last, people] = await Promise.all([
      Message.findOne({ event: event._id }).sort({ createdAt: -1 }).populate('user', 'name'),
      seatedIds(event._id)]);
    // Who's seated (ids and first names only) and the table's size, for the small table drawing.
    const members = (await User.find({ _id: { $in: people } }, 'name')).map(u => ({ _id: u._id, name: firstName(u) }));
    const open = chatOpen(event);
    return { event: { _id: event._id, title: event.title, area: event.area, date: event.date }, status, people: people.length,
      members, capacity: people.length + Math.max(0, event.seats || 0), me: req.uid, chatOpen: open, opensAt: chatOpensAt(event),
      past: +event.date < now, last: open && last ? { name: last.user ? firstName(last.user) : 'Someone', text: last.text, system: !!last.system, at: last.createdAt } : null };
  }));
  out.sort((a, b) => (a.status === b.status ? 0 : a.status === 'left' ? 1 : -1) || (a.past - b.past) || (a.past ? b.event.date - a.event.date : a.event.date - b.event.date));
  res.json(out);
}));
// One pod: the table, who's seated (first names), starters and messages. `?after=<ISO time>` returns only newer messages.
app.get('/events/:id/pod', auth, wrap(async (req, res) => {
  const access = await podAccess(req.params.id, req.uid);
  if (!access) throw fail(403, 'Save a seat at this table to join its chat');
  const ev = await Event.findById(req.params.id);
  if (!ev) throw fail(404, 'Event not found');
  const ids = await seatedIds(ev.id);
  const q = { event: ev.id };
  const after = req.query.after && new Date(req.query.after);
  if (after && !isNaN(after)) q.createdAt = { $gt: after };
  const open = chatOpen(ev);
  const msgs = open ? (await Message.find(q).sort({ createdAt: -1 }).limit(100)).reverse() : [];
  const users = await User.find({ _id: { $in: [...new Set([...ids, ...msgs.map(m => String(m.user))])] } }, 'name photoV verifiedAt');
  const names = Object.fromEntries(users.map(u => [u.id, firstName(u)]));
  res.json({
    // Seats: `seats` on an event counts the ones still open, so capacity = seated + open.
    event: { _id: ev._id, title: ev.title, area: ev.area, date: ev.date, price: ev.price, stops: publicEvent(ev).stops,
      seatsLeft: Math.max(0, ev.seats || 0), capacity: ids.length + Math.max(0, ev.seats || 0) },
    canPost: open && access === 'seated', seated: access === 'seated', chatOpen: open, opensAt: chatOpensAt(ev), me: req.uid,
    members: users.filter(u => ids.includes(u.id)).map(u => ({ _id: u._id, name: names[u.id], photoV: u.photoV, verified: !!u.verifiedAt })),
    prompts: ev.prompts && ev.prompts.length ? ev.prompts : DEFAULT_PROMPTS,
    messages: msgs.map(m => msgOut(m, names)) });
}));
app.post('/events/:id/pod', auth, wrap(async (req, res) => {
  const access = await podAccess(req.params.id, req.uid);
  if (access !== 'seated') throw fail(403, access ? 'You gave up your seat, so this chat is read-only for you' : 'Save a seat at this table to join its chat');
  const ev = await Event.findById(req.params.id, 'date');
  if (!ev) throw fail(404, 'Event not found');
  if (!chatOpen(ev)) throw fail(403, `The chat opens 3 hours before the table, on ${opensText(ev)}`);
  const text = String(req.body.text || '').trim().slice(0, MSG_MAX);
  if (!text) throw new Error('Write a message first');
  const prev = await Message.findOne({ event: req.params.id, user: req.uid, system: { $ne: true } }).sort({ createdAt: -1 });
  if (prev && Date.now() - prev.createdAt < MSG_GAP_MS) throw fail(429, 'Slow down a little. You can send another message in a moment.');
  const m = await Message.create({ event: req.params.id, user: req.uid, text });
  const me = await User.findById(req.uid, 'name');
  res.json(msgOut(m, { [req.uid]: firstName(me) }));
}));

// ---- Identity verification (DigiLocker through Cashfree; the checks are in idverify.js) ----
// Without Cashfree keys, development runs in TEST MODE: the "DigiLocker" page is a simulation served by
// this API, so the whole flow can be tried without real documents. Test mode never runs in production.
const idTestMode = () => DEV && !idv.ready();
const idAvailable = () => idv.ready() || idTestMode();
const apiBase = req => process.env.PUBLIC_API_URL || `${String(req.headers['x-forwarded-proto'] || 'http').split(',')[0]}://${req.headers.host}`;
const ID_FAIL = {
  expired: 'The DigiLocker link expired. Please start again.',
  denied: 'You chose not to share your document. You can try again or use another ID.',
  taken: 'This ID is already linked to another 6Flames account. Contact support if that’s a mistake.' };
const verificationView = (me, check) => ({
  verified: !!me.verifiedAt, verifiedAt: me.verifiedAt || null, method: me.idv?.method || null, last4: me.idv?.last4 || null,
  available: idAvailable(), test: idTestMode(),
  check: check && !me.verifiedAt ? { id: check.vid, doc: check.doc, status: check.status, reason: check.reason || null } : null });
const endCheck = (check, status, reason) => IdCheck.findByIdAndUpdate(check._id, { status, ...(reason && { reason }) }, { new: true });
// Test mode's stand-in for the shared document: the profile's own name and date of birth
// ("mismatch" uses another name, to try the failure path).
const testDocument = (check, me) => ({ name: check.test === 'mismatch' ? 'Someone Else' : me.name, dob: me.birthday, number: 'TEST' + me.id, last4: '0000' });

// Moves a pending check forward: asks DigiLocker (or the test page) how it went and, once the person
// has shared their document, runs the checks. Called on each poll from the app; safe to repeat.
async function advanceCheck(check, me) {
  const test = check.provider === 'test';
  let st;
  try { st = test ? (check.test === 'deny' ? 'CONSENT_DENIED' : check.test ? 'AUTHENTICATED' : 'PENDING') : await idv.status(check.vid); }
  catch (e) { if (e.pending) return check; throw fail(502, e.message); }
  if (st === 'EXPIRED') return endCheck(check, 'failed', ID_FAIL.expired);
  if (st === 'CONSENT_DENIED') return endCheck(check, 'failed', ID_FAIL.denied);
  if (st !== 'AUTHENTICATED') return Date.now() - check.createdAt > ID_LINK_MS ? endCheck(check, 'failed', ID_FAIL.expired) : check;
  // Claims the check in one step, so two polls at once fetch the document only once.
  const mine = await IdCheck.findOneAndUpdate({ _id: check._id, status: 'pending' }, { status: 'checking' }, { new: true });
  if (!mine) return IdCheck.findById(check._id);
  let doc;
  try { doc = test ? testDocument(mine, me) : await idv.fetchDocument(mine.vid, mine.doc); }
  catch (e) {
    if (e.user) return endCheck(mine, 'failed', e.message);
    await IdCheck.updateOne({ _id: mine._id }, { status: 'pending' }); // temporary problem: the next poll retries
    if (e.pending) return IdCheck.findById(mine._id);
    throw fail(502, e.message);
  }
  const problem = idv.problemWith(doc, me, mine.doc);
  if (problem) return endCheck(mine, 'failed', problem);
  const idKey = idv.fingerprint(doc, mine.doc, process.env.ID_HASH_SECRET || SECRET);
  if (await User.exists({ idKey, _id: { $ne: me._id } })) return endCheck(mine, 'failed', ID_FAIL.taken);
  try {
    // Only these fields are kept; the document itself (name, date of birth, photo, XML) is dropped here.
    await User.updateOne({ _id: me._id }, { $set: { verifiedAt: new Date(), idKey,
      idv: { method: mine.doc, provider: mine.provider, ref: mine.ref, last4: doc.last4, consentAt: mine.consentAt } } });
  } catch (e) {
    if (e.code === 11000) return endCheck(mine, 'failed', ID_FAIL.taken);
    await IdCheck.updateOne({ _id: mine._id }, { status: 'pending' });
    throw e;
  }
  return endCheck(mine, 'verified');
}

// Your verification: { verified, verifiedAt, method, last4, available, test, check: { status, reason } }.
// While a check is pending, each call moves it forward, so the app polls this after opening DigiLocker.
app.get('/me/verification', auth, wrap(async (req, res) => {
  let me = await User.findById(req.uid);
  if (!me) throw fail(401, 'Unauthorized');
  let check = await IdCheck.findOne({ user: me._id }).sort({ _id: -1 }); // newest (ids always increase)
  if (check && check.status === 'pending' && !me.verifiedAt) {
    check = await advanceCheck(check, me);
    if (check.status === 'verified') me = await User.findById(me._id);
  }
  res.json(verificationView(me, check));
}));
// Start: { doc: 'aadhaar' | 'pan' | 'dl', consent: true } -> { url } to open DigiLocker.
app.post('/me/verification', auth, wrap(async (req, res) => {
  const me = await User.findById(req.uid);
  if (!me) throw fail(401, 'Unauthorized');
  if (me.verifiedAt) throw new Error('Your profile is already verified');
  const doc = String(req.body.doc || 'aadhaar');
  if (!idv.DOCS[doc]) throw new Error('Choose Aadhaar, PAN card or driving licence');
  if (req.body.consent !== true) throw new Error('Please agree to share your document from DigiLocker to continue');
  if (!me.name || !me.birthday) throw new Error('Add your name and date of birth to your profile first');
  if (!idAvailable()) throw fail(503, 'ID verification isn’t available yet. Please try again later.');
  if (await IdCheck.countDocuments({ user: me._id, createdAt: { $gt: new Date(Date.now() - 864e5) } }) >= ID_CHECKS_PER_DAY)
    throw fail(429, 'You’ve started verification too many times today. Please try again tomorrow.');
  await IdCheck.updateMany({ user: me._id, status: 'pending' }, { status: 'failed', reason: 'Replaced by a newer attempt' });
  const vid = 'v' + crypto.randomBytes(12).toString('hex'), base = apiBase(req), provider = idTestMode() ? 'test' : 'cashfree';
  let link;
  try { link = provider === 'test' ? { url: `${base}/verification/test/${vid}`, ref: 'test' } : await idv.createLink(vid, doc, `${base}/verification/return`); }
  catch (e) { throw fail(502, e.message); }
  const check = await IdCheck.create({ user: me._id, vid, doc, provider, ref: link.ref, consentAt: new Date() });
  res.json({ url: link.url, ...verificationView(me, check) });
}));
// Where DigiLocker sends the person back. The app (still open) finishes the check by itself.
const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;background:#521210;color:#fde7c8;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;text-align:center}main{max-width:440px}button{font:inherit;border:0;border-radius:999px;padding:12px 20px;margin:6px;cursor:pointer;background:#fde7c8;color:#521210}</style></head><body><main>${body}</main></body></html>`;
app.get('/verification/return', (req, res) => res.type('html').send(page('6Flames',
  '<h1>All done with DigiLocker</h1><p>Go back to 6Flames: your verification finishes there by itself.</p><script>setTimeout(function(){window.close()},1500)</script>')));
// Test mode: the simulated DigiLocker page.
app.get('/verification/test/:vid', wrap(async (req, res) => {
  const check = idTestMode() && /^v[0-9a-f]{24}$/.test(req.params.vid) && await IdCheck.findOne({ vid: req.params.vid, provider: 'test', status: 'pending' });
  if (!check) return res.status(404).type('html').send(page('Not found', '<p>This test link has expired. Start again in 6Flames.</p>'));
  const form = (answer, label) => `<form method="post" action="/verification/test/${check.vid}/${answer}"><button>${label}</button></form>`;
  res.type('html').send(page('DigiLocker (test mode)', `<h1>DigiLocker test mode</h1><p>This page stands in for DigiLocker while 6Flames has no verification keys. Nothing real is shared.</p>
    ${form('allow', 'Share (details match my profile)')}${form('mismatch', 'Share (a different name)')}${form('deny', 'Don’t share')}`));
}));
app.post('/verification/test/:vid/:answer', wrap(async (req, res) => {
  if (!idTestMode() || !['allow', 'mismatch', 'deny'].includes(req.params.answer)) return res.status(404).end();
  await IdCheck.updateOne({ vid: req.params.vid, provider: 'test', status: 'pending' }, { test: req.params.answer });
  res.redirect(303, '/verification/return');
}));

// People you've met on 6Flames (demo: every other user).
app.get('/people', auth, wrap(async (req, res) =>
  res.json(await User.find({ _id: { $ne: req.uid }, name: { $exists: true, $ne: '' } }, PUBLIC).sort('name'))));
app.get('/flames', auth, wrap(async (req, res) => {
  const me = await User.findById(req.uid).populate('flames.user', PUBLIC);
  res.json(me.flames.filter(f => f.user));
}));
// Add a friend by their account id (`uid`, from lists in the app) or by their 6Flames ID (`userId`, typed in).
app.post('/flames', auth, wrap(async (req, res) => {
  const me = await User.findById(req.uid);
  let friend;
  if (req.body.userId !== undefined) {
    const code = normUserId(req.body.userId);
    if (!code) throw new Error('Enter a 6Flames ID, like K7M2Q9');
    friend = await User.findOne({ userId: code, name: { $exists: true, $ne: '' } }, PUBLIC);
    if (!friend) throw fail(404, 'No one has that 6Flames ID. Check it and try again.');
  } else {
    friend = await User.findById(req.body.uid, PUBLIC).catch(() => null);
    if (!friend) throw fail(404, 'That person was not found');
  }
  if (friend.id === me.id) throw new Error('That’s your own 6Flames ID');
  const already = me.flames.some(f => String(f.user) === friend.id);
  if (!already) { me.flames.push({ user: friend._id }); await me.save(); }
  res.json({ ok: true, already, friend });
}));
app.put('/flames/:uid', auth, wrap(async (req, res) => {
  const set = {};
  for (const k of ['activities', 'gifts', 'muted', 'blocked']) if (req.body[k] !== undefined) set['flames.$.' + k] = req.body[k];
  await User.updateOne({ _id: req.uid, 'flames.user': req.params.uid }, { $set: set });
  const me = await User.findById(req.uid).populate('flames.user', PUBLIC);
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

// Seeding must be safe when several serverless instances cold-start at once:
// every insert is an upsert keyed by title/name, and duplicates from older runs are removed.
async function dedupeEvents(titles) {
  for (const title of titles) {
    const dupes = await Event.find({ title }, '_id').sort({ _id: 1 }).skip(1);
    for (const x of dupes) if (!(await Booking.exists({ event: x._id }))) await Event.deleteOne({ _id: x._id });
  }
}
async function upsertEvents(list) {
  for (const ev of list) await Event.updateOne({ title: ev.title }, { $setOnInsert: ev }, { upsert: true });
  await dedupeEvents(list.map(ev => ev.title));
}
async function seed() {
  const originals = ['Dinner & chic hotel bar', 'Dinner and arcade', 'Sip & Paint', 'Pub Hopping'];
  if (await Event.countDocuments()) return dedupeEvents(originals); // seeded already: only tidy duplicates
  const d = n => { const x = new Date(); x.setDate(x.getDate() + n); x.setHours(20, 0, 0, 0); return x; };
  await upsertEvents([
    { title: 'Dinner & chic hotel bar', area: 'GS Road, Guwahati', date: d(1), seats: 4, stops: [
      { time: '8:00 PM', title: 'Continental dinner', place: 'The Maroon Room' }, { time: '10:00 PM', title: 'Chic hotel bar', place: 'Revealed at check-in' }] },
    { title: 'Dinner and arcade', area: 'GS Road, Guwahati', date: d(2), seats: 2, stops: [
      { time: '8:00 PM', title: 'Fancy dinner', place: 'Olive Garden' }, { time: '10:00 PM', title: 'Arcade', place: 'Revealed at check-in' }] },
    { title: 'Sip & Paint', area: 'Uzan Bazar, Guwahati', date: d(2), seats: 1, stops: [{ time: '3:00 PM', title: 'Sip and Paint', place: 'Chai and Sutta' }] },
    { title: 'Pub Hopping', area: 'Ganeshguri, Guwahati', date: d(3), seats: 1, stops: [{ time: '7:00 PM', title: 'Pub Hopping', place: 'Ganeshguri' }] },
  ]);
}
// Demo people so "Met on 6Flames" and the Flames tab have someone to show. Dev only.
// Removes junk users: demo people when SEED_DEMO is off, and sign-ups older than 24h that never
// entered a name (accounts created before pendingUntil existed). Users with bookings are kept.
async function cleanupUsers() {
  if (!SEED_DEMO) {
    const demo = await User.find({ demo: true }, '_id');
    if (demo.length) {
      const ids = demo.map(u => u._id);
      await User.updateMany({}, { $pull: { flames: { user: { $in: ids } } } });
      await Booking.updateMany({}, { $pull: { invited: { $in: ids } } });
      await User.deleteMany({ _id: { $in: ids } });
    }
  }
  const stale = await User.find({ $or: [{ name: { $exists: false } }, { name: '' }], demo: { $ne: true },
    _id: { $lt: mongoose.Types.ObjectId.createFromTime(Math.floor((Date.now() - PENDING_MS) / 1000)) } }, '_id');
  for (const u of stale) if (!(await Booking.exists({ user: u._id }))) await User.deleteOne({ _id: u._id });
}
async function seedPeople() {
  for (const name of ['Radhika', 'Andy', 'Harshita', 'Rishita B.', 'Harsh', 'Aryan', 'Anwesha', 'Aurora', 'Kriti Sharma']) {
    await User.updateOne({ name, demo: true }, { $setOnInsert: { name, demo: true, onboarded: true } }, { upsert: true });
    const dupes = await User.find({ name, demo: true }, '_id').sort({ _id: 1 }).skip(1);
    if (dupes.length) await User.deleteMany({ _id: { $in: dupes.map(x => x._id) } });
  }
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
  await upsertEvents(more);
}
// Health check. `/?ping=1` also reports where the function runs and the round trip to the database.
app.get('/', wrap(async (req, res) => {
  const out = { ok: true, service: '6flames-api' };
  if (req.query.ping) {
    const t = Date.now(); await mongoose.connection.db.admin().ping();
    Object.assign(out, { region: process.env.VERCEL_REGION || 'local', dbPingMs: Date.now() - t });
  }
  res.json(out);
}));

// Errors raised before a route runs (body too large, malformed JSON) as JSON the app can show.
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That upload is too large. Please choose a smaller photo.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request' });
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

// Vercel imports this file and uses `app` as the request handler (see api/index.js).
module.exports = app;

// `npm start` locally: connect first, then listen.
if (require.main === module) {
  connectDB().then(() => {
    app.listen(process.env.PORT || 4000, () => console.log('API on :' + (process.env.PORT || 4000)));
  }).catch(e => { console.error('Mongo connection failed:', e.message); process.exit(1); });
}
