const router = require('express').Router();
const { Movie, Customer, Staff, Rental } = require('../models');
const rules = require('../utils/rules');

const fail = (status, message) => Object.assign(new Error(message), { status });
const nextId = async (Model, key, start) => {
  const last = await Model.findOne().sort({ [key]: -1 }).lean();
  return last ? last[key] + 1 : start;
};
const number = (value, name) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw fail(400, name + ' is required');
  return n;
};
const string = (value) => typeof value === 'string' ? value.trim() : '';

router.get('/customers', async (req, res) => {
  res.json(await Customer.find({}, '-_id').sort({ last_name: 1 }).lean());
});

router.post('/customers', async (req, res) => {
  const body = req.body || {};
  const data = {};
  for (const key of ['first_name', 'last_name', 'email', 'phone_num', 'address']) data[key] = string(body[key]);
  data.customer_id = await nextId(Customer, 'customer_id', 501);
  data.registration_date = rules.today();
  res.status(201).json(await Customer.create(data));
});

router.get('/staff', async (req, res) => {
  res.json(await Staff.find({ role: 'Clerk' }, '-_id staff_id first_name last_name').lean());
});

router.get('/movies', async (req, res) => {
  const movies = await Movie.find().sort({ title: 1 }).lean();
  res.json(movies.map((m) => ({
    movie_id: m.movie_id,
    title: m.title,
    available: m.copies.filter((c) => c.copy_status === 'Available').length
  })));
});

router.get('/rentals', async (req, res) => {
  const [rentals, customers, movies] = await Promise.all([
    Rental.find({}, '-_id').sort({ rental_id: -1 }).lean(),
    Customer.find().lean(),
    Movie.find({}, 'movie_id title').lean()
  ]);
  const names = new Map(customers.map((c) => [c.customer_id, c.first_name + ' ' + c.last_name]));
  const titles = new Map(movies.map((m) => [m.movie_id, m.title]));
  res.json(rentals.map((r) => ({
    ...r,
    customer_name: names.get(r.customer_id),
    title: titles.get(r.movie_id),
    rental_status: rules.statusOf(r)
  })));
});

router.post('/rentals', async (req, res) => {
  const body = req.body || {};
  const movie_id = number(body.movie_id, 'Movie');
  const customer_id = number(body.customer_id, 'Customer');
  const staff_id = number(body.staff_id, 'Staff');
  if (!await Movie.exists({ movie_id })) throw fail(404, 'Movie not found');
  if (!await Customer.exists({ customer_id })) throw fail(404, 'Customer not found');
  if (!await Staff.exists({ staff_id })) throw fail(404, 'Staff not found');

  const before = await Movie.findOneAndUpdate(
    { movie_id, 'copies.copy_status': 'Available' },
    { $set: { 'copies.$.copy_status': 'Rented' } }
  ).lean();
  if (!before) throw fail(409, 'Movie not available');
  const copy_id = before.copies.find((c) => c.copy_status === 'Available').copy_id;

  try {
    const rental_date = rules.today();
    const rental = await Rental.create({
      rental_id: await nextId(Rental, 'rental_id', 701),
      customer_id, movie_id, copy_id, staff_id,
      rental_date,
      due_date: rules.dueDate(rental_date),
      rental_fee: rules.RENTAL_FEE
    });
    res.status(201).json(rental);
  } catch (error) {
    await Movie.updateOne({ movie_id, 'copies.copy_id': copy_id }, { $set: { 'copies.$.copy_status': 'Available' } });
    throw error;
  }
});

router.patch('/rentals/:id/return', async (req, res) => {
  const rental_id = number(req.params.id, 'Rental');
  const condition = string((req.body || {}).return_condition);
  if (!['Good', 'Fair', 'Damaged'].includes(condition)) throw fail(400, 'Choose the return condition');
  const open = await Rental.findOne({ rental_id }).lean();
  if (!open) throw fail(404, 'Rental not found');

  const returned = rules.today();
  const rental = await Rental.findOneAndUpdate(
    { rental_id, actual_return_date: null },
    { $set: { actual_return_date: returned, late_fee: rules.lateFee(open.due_date, returned), return_condition: condition, rental_status: 'Returned' } },
    { new: true }
  ).lean();
  if (!rental) throw fail(400, 'This rental was already returned');

  await Movie.updateOne(
    { movie_id: rental.movie_id, 'copies.copy_id': rental.copy_id },
    { $set: { 'copies.$.copy_status': condition === 'Damaged' ? 'Damaged' : 'Available', 'copies.$.copy_condition': condition } }
  );
  res.json(rental);
});

module.exports = router;
