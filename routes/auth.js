const router = require('express').Router();
const { Staff } = require('../models');
const auth = require('../utils/auth');
const { fail } = require('../utils/http');

const limiter = auth.createLimiter(5, 15 * 60 * 1000);
const DUMMY_HASH = auth.hashPassword('not-a-real-password');

router.post('/login', async (req, res) => {
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password || email.length > 100 || password.length > 100) throw fail(400, 'Enter your email and password');

  const key = email + '|' + req.ip;
  if (limiter.blocked(key)) throw fail(429, 'Too many failed attempts. Try again in 15 minutes.');

  const staff = await Staff.findOne({ email }).lean();
  const valid = auth.verifyPassword(password, staff ? staff.password_hash : DUMMY_HASH);
  if (!staff || !valid) {
    limiter.fail(key);
    throw fail(401, 'Wrong email or password');
  }

  limiter.clear(key);
  res.setHeader('Set-Cookie', auth.sessionCookie(auth.makeToken(staff.staff_id)));
  res.json({ name: staff.first_name + ' ' + staff.last_name, role: staff.role, home: auth.ROLE_HOME[staff.role] });
});

router.post('/logout', (req, res) => {
  res.setHeader('Set-Cookie', auth.sessionCookie('', 0));
  res.json({ message: 'Logged out' });
});

router.get('/me', (req, res) => {
  if (!req.staff) return res.status(401).json({ message: 'Please log in' });
  res.json(req.staff);
});

module.exports = router;
