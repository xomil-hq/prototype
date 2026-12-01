// Input guardrails shared by login, profile setup, Profile and Update Details.
// The API enforces the same rules (backend/server.js), so these are for instant feedback.
// Each *Error() returns a message to show, or '' when the value is fine.

export const MIN_AGE = 18, MAX_AGE = 100;

// Email: a normal address that ends with ".com".
export function emailError(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'Enter your email';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return 'Enter a valid email, like name@gmail.com';
  if (!s.endsWith('.com')) return 'Email must end with .com';
  return '';
}

// Phone: an Indian mobile number, exactly 10 digits (a leading +91 / 91 / 0 is ignored).
export function phoneDigits(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d;
}
export function phoneError(raw) {
  const d = phoneDigits(raw);
  if (!d) return 'Enter your phone number';
  if (d.length !== 10) return 'Phone number must be exactly 10 digits';
  if (!/^[6-9]/.test(d)) return 'Enter a valid mobile number (starts with 6, 7, 8 or 9)';
  return '';
}
export const toPhone = raw => '+91' + phoneDigits(raw); // what the API stores

// Date of birth: YYYY-MM-DD, a real date, not in the future, age 18 to 100.
// formatDob adds the dashes as the user types digits: "19980501" -> "1998-05-01".
export function formatDob(raw) {
  const d = String(raw || '').replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)].filter(Boolean).join('-');
}
export function dobError(s) {
  if (!s) return 'Enter your date of birth';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return 'Use the format YYYY-MM-DD, e.g. 1998-05-01';
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return 'That date doesn’t exist';
  const now = new Date();
  if (date > now) return 'Date of birth can’t be in the future';
  let age = now.getUTCFullYear() - y;
  if (now.getUTCMonth() < mo - 1 || (now.getUTCMonth() === mo - 1 && now.getUTCDate() < d)) age--;
  if (age < MIN_AGE) return `You must be at least ${MIN_AGE} to join 6Flames`;
  if (age > MAX_AGE) return 'Please check the year';
  return '';
}
