const { Schema, model } = require('mongoose');
const id = { type: Number, required: true, unique: true };
const text = (max, required = true) => ({ type: String, trim: true, required, maxlength: max });
const options = { versionKey: false };

const Movie = model('Movie', new Schema({
  movie_id: id,
  title: text(100),
  release_year: { type: Number, required: true },
  duration: { type: Number, required: true },
  description: text(500, false),
  director: { director_id: Number, director_name: text(50) },
  genres: [String],
  copies: [{
    _id: false,
    copy_id: { type: Number, required: true },
    copy_status: { type: String, enum: ['Available', 'Rented', 'Damaged', 'Lost'], default: 'Available' },
    copy_condition: text(50)
  }]
}, options), 'movies');

const Customer = model('Customer', new Schema({
  customer_id: id,
  first_name: text(30),
  last_name: text(30),
  email: { ...text(100), lowercase: true, unique: true, match: /^\S+@\S+\.\S+$/ },
  phone_num: { ...text(15), match: /^[0-9+\- ]{7,15}$/ },
  address: text(100, false),
  registration_date: text(10)
}, options), 'customers');

const Staff = model('Staff', new Schema({
  staff_id: id,
  first_name: text(30),
  last_name: text(30),
  role: { type: String, enum: ['Administrator', 'Manager', 'Clerk', 'Inventory'], required: true },
  email: { ...text(100), lowercase: true, unique: true, match: /^\S+@\S+\.\S+$/ },
  password_hash: text(255)
}, options), 'staff');

const Rental = model('Rental', new Schema({
  rental_id: id,
  customer_id: { type: Number, required: true },
  movie_id: { type: Number, required: true },
  copy_id: { type: Number, required: true },
  staff_id: { type: Number, required: true },
  rental_date: text(10),
  due_date: text(10),
  actual_return_date: { type: String, default: null },
  rental_fee: { type: Number, required: true },
  late_fee: { type: Number, default: null },
  return_condition: { type: String, default: null, maxlength: 50 },
  rental_status: { type: String, enum: ['Ongoing', 'Returned'], default: 'Ongoing' }
}, options), 'rentals');

module.exports = { Movie, Customer, Staff, Rental };
