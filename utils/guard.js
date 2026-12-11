const { Staff } = require('../models');
const { COOKIE, ROLE_HOME, readToken, parseCookies } = require('./auth');

async function attach(req, res, next) {
  req.staff = null;
  const payload = readToken(parseCookies(req.headers.cookie)[COOKIE]);
  if (payload) {
    req.staff = await Staff.findOne({ staff_id: payload.id }, '-_id staff_id first_name last_name role email').lean();
  }
  next();
}

const requireRole = (...roles) => (req, res, next) => {
  if (!req.staff) return res.status(401).json({ message: 'Please log in' });
  if (!roles.includes(req.staff.role)) return res.status(403).json({ message: 'Your role cannot do this' });
  next();
};

const pageRole = (...roles) => [
  attach,
  (req, res, next) => {
    if (!req.staff) return res.redirect('/login.html');
    if (!roles.includes(req.staff.role)) return res.redirect(ROLE_HOME[req.staff.role]);
    next();
  }
];

module.exports = { attach, requireRole, pageRole };
