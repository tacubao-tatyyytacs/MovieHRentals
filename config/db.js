const mongoose = require('mongoose');
const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/moviehrentals';
module.exports = () => mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
