const test = require('node:test');
const assert = require('node:assert');
const rules = require('../utils/rules');
const { movies, rentals } = require('../data');

test('due date is three days after renting', () => assert.strictEqual(rules.dueDate('2026-11-01'), '2026-11-04'));
test('two days late costs 50', () => assert.strictEqual(rules.lateFee('2026-11-04', '2026-11-06'), 50));
test('return on time costs 0', () => assert.strictEqual(rules.lateFee('2026-11-04', '2026-11-04'), 0));
test('negative rental days is an error', () => assert.throws(() => rules.dueDate('2026-11-01', -3)));
test('open rentals match copies marked Rented', () => {
  const open = rentals.filter((r) => !r.actual_return_date).map((r) => r.copy_id).sort();
  const rented = movies.flatMap((m) => m.copies).filter((c) => c.copy_status === 'Rented').map((c) => c.copy_id).sort();
  assert.deepStrictEqual(open, rented);
});
