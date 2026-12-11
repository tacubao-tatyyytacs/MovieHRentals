const express = require('express');
const path = require('path');
const connect = require('./config/db');
const { attach, requireRole, pageRole } = require('./utils/guard');

const app = express();
const pages = path.join(__dirname, 'public');

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use(express.json({ limit: '10kb' }));

const page = (name, ...roles) => app.get('/' + name, ...pageRole(...roles), (req, res) => res.sendFile(path.join(pages, name)));
page('clerk.html', 'Clerk', 'Manager', 'Administrator');
page('manager.html', 'Manager', 'Administrator');
page('admin.html', 'Administrator', 'Inventory');
app.use(express.static(pages));

app.use('/api', attach);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/catalog', require('./routes/catalog'));
app.use('/api/reports', requireRole('Manager', 'Administrator'), require('./routes/manager'));
app.use('/api/admin', requireRole('Administrator', 'Inventory'), require('./routes/admin'));
app.use('/api', requireRole('Clerk', 'Manager', 'Administrator'), require('./routes/clerk'));
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

app.use((error, req, res, next) => {
  if (error.code === 11000) return res.status(409).json({ message: 'That record already exists' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'Please check: ' + Object.keys(error.errors).join(', ') });
  if (error.status && error.status < 500) return res.status(error.status).json({ message: error.message });
  console.error(error);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

connect()
  .then(() => app.listen(3000, '127.0.0.1', () => console.log('Public catalog: http://localhost:3000   Staff login: http://localhost:3000/login.html')))
  .catch((error) => {
    console.error('Cannot connect to MongoDB:', error.message);
    process.exit(1);
  });
