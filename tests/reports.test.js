const test = require('node:test');
const assert = require('node:assert');
const { buildReports } = require('../utils/reports');
const { movies, customers, rentals } = require('../data');

const report = buildReports(movies, customers, rentals, '2026-12-04');

test('two rentals are overdue on December 4', () => assert.deepStrictEqual(report.overdue.map((r) => r.rental_id), [708, 706]));
test('copy counts match the sample data', () => {
  assert.strictEqual(report.summary.rented, 5);
  assert.strictEqual(report.summary.available, 23);
});
test('late fees add up', () => assert.strictEqual(report.summary.late_fees, 75));
test('James Wan and Mike Flanagan each have five movies', () => {
  for (const name of ['James Wan', 'Mike Flanagan']) {
    assert.strictEqual(movies.filter((m) => m.director.director_name === name).length, 5);
  }
});
test('movie and copy IDs are unique', () => {
  const ids = movies.flatMap((m) => m.copies.map((c) => c.copy_id));
  assert.strictEqual(new Set(ids).size, ids.length);
  assert.strictEqual(new Set(movies.map((m) => m.movie_id)).size, movies.length);
});
