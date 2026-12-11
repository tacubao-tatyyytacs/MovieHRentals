const test = require('node:test');
const assert = require('node:assert/strict');
process.env.SESSION_SECRET = 'test-secret';
const auth = require('../utils/auth');

test('a password verifies only against its own hash', () => {
  const hash = auth.hashPassword('Movie@2026');
  assert.match(hash, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(auth.verifyPassword('Movie@2026', hash), true);
  assert.equal(auth.verifyPassword('movie@2026', hash), false);
  assert.equal(auth.verifyPassword('Movie@2026', 'not-set-yet'), false);
});

test('the same password gets a different hash each time', () => {
  assert.notEqual(auth.hashPassword('Movie@2026'), auth.hashPassword('Movie@2026'));
});

test('password rules', () => {
  assert.ok(auth.passwordProblem('short'));
  assert.ok(auth.passwordProblem(undefined));
  assert.ok(auth.passwordProblem('x'.repeat(101)));
  assert.equal(auth.passwordProblem('long enough'), null);
});

test('a session token works until it expires', () => {
  const now = 1000000;
  const token = auth.makeToken(603, now);
  assert.equal(auth.readToken(token, now + 1000).id, 603);
  assert.equal(auth.readToken(token, now + 8 * 60 * 60 * 1000 + 1), null);
});

test('a changed or malformed token is rejected', () => {
  const token = auth.makeToken(603);
  const [body, signature] = token.split('.');
  const forged = Buffer.from(JSON.stringify({ id: 601, exp: Date.now() + 100000 })).toString('base64url');
  assert.equal(auth.readToken(forged + '.' + signature), null);
  assert.equal(auth.readToken(body + '.' + signature + 'x'), null);
  assert.equal(auth.readToken(body), null);
  assert.equal(auth.readToken(undefined), null);
  assert.equal(auth.readToken(token + '.extra'), null);
});

test('cookies are parsed and the session cookie is locked down', () => {
  assert.deepEqual(auth.parseCookies('a=1; mhr_session=abc.def; b=2'), { a: '1', mhr_session: 'abc.def', b: '2' });
  assert.deepEqual(auth.parseCookies(undefined), {});
  const cookie = auth.sessionCookie('abc');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  assert.match(auth.sessionCookie('', 0), /Max-Age=0/);
});

test('every role has a home page', () => {
  for (const role of ['Administrator', 'Manager', 'Clerk', 'Inventory']) assert.match(auth.ROLE_HOME[role], /^\/\w+\.html$/);
});

test('the login limiter blocks after the maximum and resets', () => {
  let now = 0;
  const limiter = auth.createLimiter(3, 1000, () => now);
  for (let i = 0; i < 2; i++) limiter.fail('a');
  assert.equal(limiter.blocked('a'), false);
  limiter.fail('a');
  assert.equal(limiter.blocked('a'), true);
  assert.equal(limiter.blocked('b'), false);
  now = 1000;
  assert.equal(limiter.blocked('a'), false);
  limiter.fail('a');
  limiter.clear('a');
  assert.equal(limiter.blocked('a'), false);
});
