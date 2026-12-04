const mongoose = require('mongoose');
const connect = require('./config/db');
const { Movie, Customer, Staff, Rental } = require('./models');
const data = require('./data');

async function seed() {
  await connect();
  for (const [Model, rows, name] of [[Movie, data.movies, 'movies'], [Customer, data.customers, 'customers'], [Staff, data.staff, 'staff'], [Rental, data.rentals, 'rentals']]) {
    await Model.init();
    if (await Model.countDocuments()) {
      console.log(name + ': already has data, skipped');
      continue;
    }
    await Model.insertMany(rows);
    console.log(name + ': added ' + rows.length);
  }
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
