const crypto = require('crypto');

const COOKIE = 'mhr_session';
const MAX_AGE = 8 * 60 * 60;
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ROLE_HOME = {
  Administrator: '/admin.html',
  Manager: '/manager.html',
  Clerk: '/clerk.html',
  Inventory: '/admin.html'
};

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, 64);
  return 'scrypt$' + salt.toString('hex') + '$' + key.toString('hex');
}

function verifyPassword(password, stored) {
  const parts = String(stored).split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const key = Buffer.from(parts[2], 'hex');
  const test = crypto.scryptSync(password, Buffer.from(parts[1], 'hex'), key.length);
  return crypto.timingSafeEqual(key, test);
}

function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < 8) return 'Password must be at least 8 characters';
  if (password.length > 100) return 'Password must be 100 characters or fewer';
  return null;
}

const sign = (text) => crypto.createHmac('sha256', SECRET).update(text).digest('base64url');

function makeToken(staffId, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ id: staffId, exp: now + MAX_AGE * 1000 })).toString('base64url');
  return body + '.' + sign(body);
}

function readToken(token, now = Date.now()) {
  if (typeof token !== 'string') return null;
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    return Number.isInteger(payload.id) && payload.exp > now ? payload : null;
  } catch {
    return null;
  }
}

function sessionCookie(token, maxAge = MAX_AGE) {
  return COOKIE + '=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + maxAge + (process.env.NODE_ENV === 'production' ? '; Secure' : '');
}

function parseCookies(header = '') {
  const cookies = {};
  for (const part of header.split(';')) {
    const at = part.indexOf('=');
    if (at > 0) cookies[part.slice(0, at).trim()] = part.slice(at + 1).trim();
  }
  return cookies;
}

function createLimiter(max, windowMs, clock = Date.now) {
  const hits = new Map();
  const purge = () => {
    const now = clock();
    for (const [key, entry] of hits) if (now >= entry.until) hits.delete(key);
  };
  return {
    blocked(key) {
      const entry = hits.get(key);
      if (!entry) return false;
      if (clock() >= entry.until) {
        hits.delete(key);
        return false;
      }
      return entry.count >= max;
    },
    fail(key) {
      if (hits.size > 1000) purge();
      const now = clock();
      const entry = hits.get(key);
      if (!entry || now >= entry.until) hits.set(key, { count: 1, until: now + windowMs });
      else entry.count += 1;
    },
    clear(key) {
      hits.delete(key);
    }
  };
}

module.exports = { COOKIE, ROLE_HOME, hashPassword, verifyPassword, passwordProblem, makeToken, readToken, sessionCookie, parseCookies, createLimiter };
