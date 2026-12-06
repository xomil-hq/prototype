// Identity verification through DigiLocker, using Cashfree's Secure ID API.
//
// Flow: the API asks Cashfree for a DigiLocker consent link -> the person opens it, logs in to
// DigiLocker (Aadhaar number + OTP on their own phone) and agrees to share ONE document (Aadhaar,
// or PAN / driving licence as the alternative) -> the API checks the status, fetches that document
// once, compares it with the profile, and keeps only: verified yes/no, method, date, Cashfree's
// reference id, the last 4 characters of the ID number, and a keyed hash used to stop the same ID
// verifying two accounts. The document itself (name, date of birth, photo, XML) is never stored or logged.
//
// Settings (see .env.example): CASHFREE_CLIENT_ID, CASHFREE_CLIENT_SECRET, CASHFREE_ENV (sandbox |
// production), and CASHFREE_PUBLIC_KEY when the API runs without a fixed IP (Vercel): Cashfree then
// needs a signed x-cf-signature header on every call.
const crypto = require('crypto');

const env = process.env;
const ready = () => !!(env.CASHFREE_CLIENT_ID && env.CASHFREE_CLIENT_SECRET);
const base = () => (env.CASHFREE_ENV === 'production' ? 'https://api.cashfree.com/verification' : 'https://sandbox.cashfree.com/verification');

// The documents a person can verify with. Aadhaar is the default; PAN and driving licence are the
// alternatives, because Aadhaar can't be made compulsory.
const DOCS = { aadhaar: 'AADHAAR', pan: 'PAN', dl: 'DRIVING_LICENSE' };
const DOC_NAMES = { aadhaar: 'Aadhaar', pan: 'PAN card', dl: 'driving licence' };

// An error worth showing to the person (the check fails with this reason) rather than a temporary one.
const userError = msg => Object.assign(new Error(msg), { user: true });

// 2FA for servers without a fixed IP: RSA-encrypt "<clientId>.<unix seconds>" with the public key
// downloaded from the Cashfree dashboard (valid ~5 minutes, so a fresh one per call).
function signature() {
  if (!env.CASHFREE_PUBLIC_KEY) return {};
  const key = env.CASHFREE_PUBLIC_KEY.replace(/\\n/g, '\n');
  const data = Buffer.from(`${env.CASHFREE_CLIENT_ID}.${Math.floor(Date.now() / 1000)}`);
  return { 'x-cf-signature': crypto.publicEncrypt({ key, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING }, data).toString('base64') };
}

async function cashfree(method, path, body) {
  const r = await fetch(base() + path, {
    method, signal: AbortSignal.timeout(15000), body: body && JSON.stringify(body),
    headers: { 'x-client-id': env.CASHFREE_CLIENT_ID, 'x-client-secret': env.CASHFREE_CLIENT_SECRET, 'Content-Type': 'application/json', ...signature() },
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 202) throw Object.assign(new Error('Still processing'), { pending: true });
  if (!r.ok) {
    // Only the error code/message are logged: success bodies hold personal data and never are.
    console.error('Cashfree', method, path.split('?')[0], r.status, j.code || '', j.message || '');
    if (r.status === 400 && /consent/i.test(j.message || '')) throw userError('You didn’t agree to share the document in DigiLocker. You can try again or use another ID.');
    if (r.status === 400 && /expired/i.test(j.message || '')) throw userError('The DigiLocker link expired. Please start again.');
    throw new Error('Couldn’t reach DigiLocker right now. Please try again in a moment.');
  }
  return j;
}

// Starts a check: returns the DigiLocker consent link (valid ~10 minutes) and Cashfree's reference id.
async function createLink(verificationId, doc, redirectUrl) {
  const j = await cashfree('POST', '/digilocker', { verification_id: verificationId, document_requested: [DOCS[doc]], redirect_url: redirectUrl });
  if (!j.url) throw new Error('Couldn’t start DigiLocker right now. Please try again in a moment.');
  return { url: j.url, ref: j.reference_id != null ? String(j.reference_id) : '' };
}

// PENDING | AUTHENTICATED | EXPIRED | CONSENT_DENIED
async function status(verificationId) {
  const j = await cashfree('GET', '/digilocker?verification_id=' + encodeURIComponent(verificationId));
  return j.status || 'PENDING';
}

// Fetches the shared document and keeps only what the checks need: { name, dob (YYYY-MM-DD), number, last4 }.
async function fetchDocument(verificationId, doc) {
  const j = await cashfree('GET', `/digilocker/document/${DOCS[doc]}?verification_id=${encodeURIComponent(verificationId)}`);
  if (doc === 'aadhaar') {
    if (j.status && j.status !== 'SUCCESS') throw userError('There’s no Aadhaar in your DigiLocker. Try your PAN card or driving licence instead.');
    // DigiLocker only gives a masked Aadhaar number (e.g. xxxxxxxx5647): the last 4 digits are all we get.
    const last4 = String(j.uid || '').replace(/\D/g, '').slice(-4);
    return { name: j.name, dob: parseDob(j.dob), number: last4, last4 };
  }
  if (doc === 'pan') {
    const pan = String(j.pan || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return { name: j.name_pan_card || j.name, dob: parseDob(j.dob), number: pan, last4: pan.slice(-4) };
  }
  const dl = String(j.dl_number || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return { name: j.name, dob: parseDob(j.dob), number: dl, last4: dl.slice(-4) };
}

// ---------- Checks ----------
// DigiLocker dates are DD-MM-YYYY; also accepts DD/MM/YYYY and YYYY-MM-DD. Returns YYYY-MM-DD or ''.
function parseDob(s) {
  const t = String(s || '').trim();
  let m = /^(\d{2})[-/.](\d{2})[-/.](\d{4})$/.exec(t);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
}
function age(dob) {
  const [y, mo, d] = dob.split('-').map(Number), now = new Date();
  let a = now.getFullYear() - y;
  if (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) a--;
  return a;
}

// Names: case, accents, punctuation and titles (Mr, Smt...) are ignored. A match needs every word of
// the shorter name to appear in the longer one, allowing initials ("R. Sharma") and one typo in
// words of 4+ letters; or the whole names to be nearly identical ignoring spaces ("Abhi Lasha").
const TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'shri', 'sri', 'smt', 'kumari', 'km', 'kum']);
const words = s => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w && !TITLES.has(w));
function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length];
}
const wordMatch = (a, b) => a === b || (a.length === 1 && b.startsWith(a)) || (b.length === 1 && a.startsWith(b))
  || (Math.min(a.length, b.length) >= 4 && editDistance(a, b) <= 1);
function nameMatches(profileName, docName) {
  const p = words(profileName), d = words(docName);
  if (!p.length || !d.length) return false;
  const [short, long] = p.length <= d.length ? [p, d] : [d, p];
  if (short.every(w => w.length === 1)) return false; // initials alone aren't enough
  const used = new Set();
  const all = short.every(w => {
    const i = long.findIndex((x, j) => !used.has(j) && wordMatch(w, x));
    if (i < 0) return false;
    used.add(i); return true;
  });
  if (all) return true;
  const a = p.join(''), b = d.join('');
  return editDistance(a, b) <= Math.floor(Math.max(a.length, b.length) * 0.15);
}

// The reason a document can't verify this profile, or '' when it can.
function problemWith(doc, profile, docType) {
  if (!doc.name || !doc.dob) return `We couldn’t read a name and date of birth from your ${DOC_NAMES[docType]}. Try another ID.`;
  if (age(doc.dob) < 18) return 'You must be 18 or older to use 6Flames.';
  if (doc.dob !== profile.birthday) return `The date of birth on your ${DOC_NAMES[docType]} doesn’t match your profile. Correct it in your profile, then try again.`;
  if (!nameMatches(profile.name, doc.name)) return `The name on your ${DOC_NAMES[docType]} doesn’t match your profile name. Contact support if your profile name is wrong.`;
  if (!doc.number) return `We couldn’t read the number on your ${DOC_NAMES[docType]}. Try another ID.`;
  return '';
}

// Keyed hash identifying one ID document, so the same ID can't verify a second account. It can't be
// turned back into the number without the secret. Aadhaar only exposes its last 4 digits, so for
// Aadhaar the date of birth and name are part of the key.
function fingerprint(doc, docType, secret) {
  const key = docType === 'aadhaar' ? `aadhaar:${doc.number}:${doc.dob}:${words(doc.name).join(' ')}` : `${docType}:${doc.number}`;
  return crypto.createHmac('sha256', 'id:' + secret).update(key).digest('hex');
}

module.exports = { ready, createLink, status, fetchDocument, problemWith, fingerprint, nameMatches, parseDob, userError, DOCS, DOC_NAMES };
