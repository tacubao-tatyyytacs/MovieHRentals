const { statusOf, today } = require('./rules');
const sum = (list, key) => list.reduce((total, item) => total + (item[key] || 0), 0);

function buildReports(movies, customers, rentals, now = today()) {
  const people = new Map(customers.map((c) => [c.customer_id, c]));
  const titles = new Map(movies.map((m) => [m.movie_id, m.title]));
  const history = rentals.map((r) => {
    const customer = people.get(r.customer_id) || {};
    return {
      ...r,
      customer_name: [customer.first_name, customer.last_name].filter(Boolean).join(' '),
      phone_num: customer.phone_num || '',
      title: titles.get(r.movie_id) || '',
      rental_status: statusOf(r, now)
    };
  }).sort((a, b) => b.rental_id - a.rental_id);
  const inventory = movies.map((m) => {
    const count = (status) => m.copies.filter((c) => c.copy_status === status).length;
    return {
      title: m.title,
      director: m.director.director_name,
      total: m.copies.length,
      available: count('Available'),
      rented: count('Rented'),
      damaged: count('Damaged'),
      lost: count('Lost')
    };
  }).sort((a, b) => a.title.localeCompare(b.title));
  const overdue = history.filter((r) => r.rental_status === 'Overdue');
  return {
    as_of: now,
    summary: {
      available: sum(inventory, 'available'),
      rented: sum(inventory, 'rented'),
      overdue: overdue.length,
      rental_fees: sum(history, 'rental_fee'),
      late_fees: sum(history, 'late_fee')
    },
    inventory,
    overdue,
    history
  };
}

module.exports = { buildReports };
