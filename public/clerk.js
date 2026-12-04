const $ = (id) => document.getElementById(id);
let rentals = [];

const say = (text) => { $('message').textContent = text; };

async function api(path, method = 'GET', body) {
  const response = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message);
  return data;
}

const option = (value, text, disabled = false) => Object.assign(new Option(text, value), { disabled });
const cell = (content) => {
  const td = document.createElement('td');
  td.append(content);
  return td;
};

function showRentals() {
  const filter = $('filter').value;
  const list = rentals.filter((r) => filter === 'all' || (filter === 'open' ? r.rental_status !== 'Returned' : r.rental_status === filter));
  $('rentals').replaceChildren(...list.map((r) => {
    const row = document.createElement('tr');
    const status = cell(r.rental_status);
    if (r.rental_status === 'Overdue') status.className = 'overdue';
    const action = cell('');
    if (r.rental_status !== 'Returned') {
      const condition = document.createElement('select');
      condition.setAttribute('aria-label', 'Return condition');
      condition.append(...['Good', 'Fair', 'Damaged'].map((c) => option(c, c)));
      const button = document.createElement('button');
      button.textContent = 'Return';
      button.addEventListener('click', () => run(async () => {
        const result = await api('/rentals/' + r.rental_id + '/return', 'PATCH', { return_condition: condition.value });
        say('Returned. Late fee: PHP ' + result.late_fee.toFixed(2));
      }, button));
      action.append(condition, button);
    }
    row.append(cell(r.rental_id), cell(r.customer_name || ''), cell(r.title || ''), cell(r.copy_id), cell(r.due_date), status, cell(r.late_fee == null ? '-' : 'PHP ' + r.late_fee.toFixed(2)), action);
    return row;
  }));
}

async function load() {
  const [customers, movies, list] = await Promise.all([api('/customers'), api('/movies'), api('/rentals')]);
  $('customer').replaceChildren(...customers.map((c) => option(c.customer_id, c.last_name + ', ' + c.first_name)));
  $('movie').replaceChildren(...movies.map((m) => option(m.movie_id, m.title + (m.available ? ' (' + m.available + ' available)' : ' (not available)'), !m.available)));
  const first = $('movie').querySelector('option:not(:disabled)');
  if (first) $('movie').value = first.value;
  rentals = list;
  showRentals();
}

async function run(task, button) {
  button.disabled = true;
  try {
    await task();
    await load();
  } catch (error) {
    say(error.message);
  } finally {
    button.disabled = false;
  }
}

$('customer-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  run(async () => {
    const customer = await api('/customers', 'POST', Object.fromEntries(new FormData(form)));
    say('Registered ' + customer.first_name + ' ' + customer.last_name);
    form.reset();
  }, event.submitter);
});

$('rental-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const body = { ...Object.fromEntries(new FormData(event.target)), staff_id: $('staff').value };
  run(async () => {
    const rental = await api('/rentals', 'POST', body);
    say('Rented. Due on ' + rental.due_date + '. Fee: PHP ' + rental.rental_fee.toFixed(2));
  }, event.submitter);
});

$('filter').addEventListener('change', showRentals);

(async () => {
  try {
    const staff = await api('/staff');
    $('staff').replaceChildren(...staff.map((s) => option(s.staff_id, s.first_name + ' ' + s.last_name)));
    await load();
  } catch (error) {
    say(error.message);
  }
})();
