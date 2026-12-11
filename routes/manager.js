const router = require('express').Router();
const { Movie, Customer, Rental } = require('../models');
const { buildReports } = require('../utils/reports');

router.get('/', async (req, res) => {
  const [movies, customers, rentals] = await Promise.all([
    Movie.find({}, '-_id').lean(),
    Customer.find({}, '-_id').lean(),
    Rental.find({}, '-_id').lean()
  ]);
  res.json(buildReports(movies, customers, rentals));
});

module.exports = router;
