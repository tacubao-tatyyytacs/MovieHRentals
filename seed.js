const mongoose = require('mongoose');
const connect = require('./config/db');
const { Movie, Customer, Staff, Rental } = require('./models');
const data = require('./data');
const { hashPassword } = require('./utils/auth');

async function seed() {
  await connect();
  for (const [Model, rows, name] of [[Movie, data.movies, 'movies'], [Customer, data.customers, 'customers'], [Staff, data.staff, 'staff'], [Rental, data.rentals, 'rentals']]) {
    await Model.init();
    if (Model === Movie) {
      const existing = new Set(await Movie.distinct('movie_id'));
      const missing = rows.filter((movie) => !existing.has(movie.movie_id));
      if (missing.length) await Movie.insertMany(missing);
      console.log(name + ': added ' + missing.length);
      continue;
    }
    if (await Model.countDocuments()) {
      console.log(name + ': already has data, skipped');
      continue;
    }
    await Model.insertMany(rows);
    console.log(name + ': added ' + rows.length);
  }
  const demoPassword = process.env.DEMO_PASSWORD || 'Movie@2026';
  const unset = await Staff.find({ password_hash: { $not: /^scrypt\$/ } });
  for (const person of unset) {
    person.password_hash = hashPassword(demoPassword);
    await person.save();
  }
  console.log('staff passwords set: ' + unset.length + (unset.length ? ' (demo password: ' + demoPassword + ')' : ''));
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
