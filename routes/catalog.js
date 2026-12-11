const router = require('express').Router();
const { Movie } = require('../models');

router.get('/', async (req, res) => {
  const movies = await Movie.find({}, '-_id movie_id title release_year duration description director.director_name genres copies.copy_status').sort({ title: 1 }).lean();
  res.json(movies.map((m) => ({
    movie_id: m.movie_id,
    title: m.title,
    release_year: m.release_year,
    duration: m.duration,
    description: m.description || '',
    director: m.director.director_name,
    genres: m.genres,
    available: m.copies.filter((c) => c.copy_status === 'Available').length,
    total: m.copies.length
  })));
});

module.exports = router;
