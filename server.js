const express = require('express');
const path = require('path');
const connect = require('./config/db');

const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api', require('./routes/clerk'));
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));
app.use((error, req, res, next) => {
  if (error.code === 11000) return res.status(409).json({ message: 'That record already exists' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'Please check: ' + Object.keys(error.errors).join(', ') });
  if (error.status && error.status < 500) return res.status(error.status).json({ message: error.message });
  console.error(error);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

connect()
  .then(() => app.listen(3000, '127.0.0.1', () => console.log('Open http://localhost:3000/clerk.html')))
  .catch((error) => {
    console.error('Cannot connect to MongoDB:', error.message);
    process.exit(1);
  });
