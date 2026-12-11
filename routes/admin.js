const router = require('express').Router();
const { Movie, Staff, Rental } = require('../models');
const { requireRole } = require('../utils/guard');
const { hashPassword, passwordProblem } = require('../utils/auth');
const { fail, nextId, number, string } = require('../utils/http');

const COPY_STATUSES = ['Available', 'Damaged', 'Lost'];
const ROLES = Staff.schema.path('role').enumValues;
const administrator = requireRole('Administrator');

async function nextCopyId() {
  const [top] = await Movie.aggregate([{ $unwind: '$copies' }, { $group: { _id: null, max: { $max: '$copies.copy_id' } } }]);
  return top ? top.max + 1 : 401;
}

async function directorIdFor(name, movieId) {
  const others = await Movie.find({ movie_id: { $ne: movieId } }, 'director').lean();
  const same = others.find((m) => m.director.director_name.toLowerCase() === name.toLowerCase());
  if (same) return same.director.director_id;
  const all = await Movie.find({}, 'director.director_id').lean();
  return Math.max(100, ...all.map((m) => m.director.director_id || 0)) + 1;
}

function movieFields(body = {}) {
  const title = string(body.title);
  const director_name = string(body.director_name);
  const description = string(body.description);
  const release_year = Number(body.release_year);
  const duration = Number(body.duration);
  const list = typeof body.genres === 'string' ? body.genres.split(',') : Array.isArray(body.genres) ? body.genres : [];
  const genres = list.map(string).filter(Boolean);
  if (!title || title.length > 100) throw fail(400, 'Title is required (up to 100 characters)');
  if (!director_name || director_name.length > 50) throw fail(400, 'Director is required (up to 50 characters)');
  if (!Number.isInteger(release_year) || release_year < 1888 || release_year > 2100) throw fail(400, 'Enter a valid release year');
  if (!Number.isInteger(duration) || duration < 1 || duration > 600) throw fail(400, 'Duration must be 1 to 600 minutes');
  if (description.length > 500) throw fail(400, 'Description is up to 500 characters');
  if (genres.length > 8 || genres.some((g) => g.length > 30)) throw fail(400, 'Use up to 8 genres of up to 30 characters each');
  return { title, director_name, description, release_year, duration, genres };
}

async function rejectDuplicate(fields, movieId) {
  const same = await Movie.find({ release_year: fields.release_year, movie_id: { $ne: movieId } }, 'title').lean();
  if (same.some((m) => m.title.toLowerCase() === fields.title.toLowerCase())) throw fail(409, 'That movie already exists');
}

async function explainCopyFailure(movie_id, copy_id) {
  const movie = await Movie.findOne({ movie_id, 'copies.copy_id': copy_id }).lean();
  if (!movie) throw fail(404, 'Copy not found');
  throw fail(409, 'This copy is rented out. Return it first.');
}

const copyCondition = (value) => {
  const condition = string(value) || 'Good';
  if (condition.length > 50) throw fail(400, 'Condition is up to 50 characters');
  return condition;
};

router.get('/movies', async (req, res) => {
  res.json(await Movie.find({}, '-_id').sort({ title: 1 }).lean());
});

router.post('/movies', async (req, res) => {
  const body = req.body || {};
  const fields = movieFields(body);
  const count = body.copy_count === undefined ? 1 : Number(body.copy_count);
  if (!Number.isInteger(count) || count < 0 || count > 10) throw fail(400, 'Starting copies must be 0 to 10');
  await rejectDuplicate(fields, 0);

  const first = await nextCopyId();
  const movie = await Movie.create({
    movie_id: await nextId(Movie, 'movie_id', 201),
    title: fields.title,
    release_year: fields.release_year,
    duration: fields.duration,
    description: fields.description,
    genres: fields.genres,
    director: { director_id: await directorIdFor(fields.director_name, 0), director_name: fields.director_name },
    copies: Array.from({ length: count }, (_, i) => ({ copy_id: first + i, copy_status: 'Available', copy_condition: 'Good' }))
  });
  res.status(201).json(movie);
});

router.put('/movies/:id', async (req, res) => {
  const movie_id = number(req.params.id, 'Movie');
  const movie = await Movie.findOne({ movie_id });
  if (!movie) throw fail(404, 'Movie not found');
  const fields = movieFields(req.body);
  await rejectDuplicate(fields, movie_id);

  const sameDirector = movie.director.director_name.toLowerCase() === fields.director_name.toLowerCase();
  movie.set({
    title: fields.title,
    release_year: fields.release_year,
    duration: fields.duration,
    description: fields.description,
    genres: fields.genres,
    director: {
      director_id: sameDirector ? movie.director.director_id : await directorIdFor(fields.director_name, movie_id),
      director_name: fields.director_name
    }
  });
  await movie.save();
  res.json(movie);
});

router.delete('/movies/:id', async (req, res) => {
  const movie_id = number(req.params.id, 'Movie');
  if (await Rental.exists({ movie_id })) throw fail(409, 'This movie has rental records and cannot be deleted');
  const result = await Movie.deleteOne({ movie_id });
  if (!result.deletedCount) throw fail(404, 'Movie not found');
  res.json({ message: 'Movie deleted' });
});

router.post('/movies/:id/copies', async (req, res) => {
  const movie_id = number(req.params.id, 'Movie');
  const copy = { copy_id: await nextCopyId(), copy_status: 'Available', copy_condition: copyCondition((req.body || {}).copy_condition) };
  const movie = await Movie.findOneAndUpdate({ movie_id }, { $push: { copies: copy } }, { new: true, runValidators: true }).lean();
  if (!movie) throw fail(404, 'Movie not found');
  res.status(201).json(copy);
});

router.patch('/movies/:id/copies/:copyId', async (req, res) => {
  const movie_id = number(req.params.id, 'Movie');
  const copy_id = number(req.params.copyId, 'Copy');
  const body = req.body || {};
  const status = string(body.copy_status);
  if (!COPY_STATUSES.includes(status)) throw fail(400, 'Choose Available, Damaged or Lost');
  const result = await Movie.updateOne(
    { movie_id, copies: { $elemMatch: { copy_id, copy_status: { $ne: 'Rented' } } } },
    { $set: { 'copies.$.copy_status': status, 'copies.$.copy_condition': copyCondition(body.copy_condition) } }
  );
  if (!result.matchedCount) await explainCopyFailure(movie_id, copy_id);
  res.json({ message: 'Copy updated' });
});

router.delete('/movies/:id/copies/:copyId', async (req, res) => {
  const movie_id = number(req.params.id, 'Movie');
  const copy_id = number(req.params.copyId, 'Copy');
  if (await Rental.exists({ copy_id })) throw fail(409, 'This copy has rental records. Mark it Damaged or Lost instead.');
  const result = await Movie.updateOne(
    { movie_id, copies: { $elemMatch: { copy_id, copy_status: { $ne: 'Rented' } } } },
    { $pull: { copies: { copy_id } } }
  );
  if (!result.matchedCount) await explainCopyFailure(movie_id, copy_id);
  res.json({ message: 'Copy deleted' });
});

const publicStaff = ({ staff_id, first_name, last_name, role, email }) => ({ staff_id, first_name, last_name, role, email });

router.get('/staff', administrator, async (req, res) => {
  res.json(await Staff.find({}, '-_id staff_id first_name last_name role email').sort({ staff_id: 1 }).lean());
});

router.post('/staff', administrator, async (req, res) => {
  const body = req.body || {};
  const role = string(body.role);
  if (!ROLES.includes(role)) throw fail(400, 'Choose a role');
  const problem = passwordProblem(body.password);
  if (problem) throw fail(400, problem);
  const person = await Staff.create({
    staff_id: await nextId(Staff, 'staff_id', 601),
    first_name: string(body.first_name),
    last_name: string(body.last_name),
    email: string(body.email),
    role,
    password_hash: hashPassword(body.password)
  });
  res.status(201).json(publicStaff(person));
});

router.patch('/staff/:id', administrator, async (req, res) => {
  const staff_id = number(req.params.id, 'Staff');
  const body = req.body || {};
  const person = await Staff.findOne({ staff_id });
  if (!person) throw fail(404, 'Staff not found');
  if (body.role !== undefined) {
    const role = string(body.role);
    if (!ROLES.includes(role)) throw fail(400, 'Choose a role');
    if (staff_id === req.staff.staff_id && role !== person.role) throw fail(409, 'You cannot change your own role');
    person.role = role;
  }
  if (body.password) {
    const problem = passwordProblem(body.password);
    if (problem) throw fail(400, problem);
    person.password_hash = hashPassword(body.password);
  }
  await person.save();
  res.json(publicStaff(person));
});

router.delete('/staff/:id', administrator, async (req, res) => {
  const staff_id = number(req.params.id, 'Staff');
  if (staff_id === req.staff.staff_id) throw fail(409, 'You cannot delete your own account');
  if (await Rental.exists({ staff_id })) throw fail(409, 'This staff member has rental records and cannot be deleted');
  const result = await Staff.deleteOne({ staff_id });
  if (!result.deletedCount) throw fail(404, 'Staff not found');
  res.json({ message: 'Staff deleted' });
});

module.exports = router;
