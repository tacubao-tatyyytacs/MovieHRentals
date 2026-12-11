const $ = (id) => document.getElementById(id);
const money = (value) => value == null ? '-' : 'PHP ' + value.toFixed(2);
const element = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });

function fill(id, columns, rows) {
  const head = document.createElement('thead');
  const headRow = document.createElement('tr');
  headRow.append(...columns.map(([label]) => element('th', label)));
  head.append(headRow);
  const body = document.createElement('tbody');
  body.append(...rows.map((item) => {
    const row = document.createElement('tr');
    row.append(...columns.map(([, value]) => element('td', value(item))));
    return row;
  }));
  if (!rows.length) {
    const row = document.createElement('tr');
    row.append(Object.assign(element('td', 'No records'), { colSpan: columns.length }));
    body.append(row);
  }
  $(id).replaceChildren(head, body);
}

const key = (name) => (item) => item[name];

function showHistory(history) {
  const chosen = $('customer').value;
  fill('history', [['ID', key('rental_id')], ['Customer', key('customer_name')], ['Movie', key('title')], ['Rented', key('rental_date')], ['Due', key('due_date')], ['Returned', (r) => r.actual_return_date || '-'], ['Status', key('rental_status')], ['Fee', (r) => money(r.rental_fee)], ['Late fee', (r) => money(r.late_fee)]],
    history.filter((r) => !chosen || String(r.customer_id) === chosen));
}

(async () => {
  try {
    const response = await fetch('/api/reports');
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    const s = data.summary;
    $('message').textContent = 'As of ' + data.as_of;
    $('summary').replaceChildren(...[['Available copies', s.available], ['Rented copies', s.rented], ['Overdue rentals', s.overdue], ['Rental fees recorded', money(s.rental_fees)], ['Late fees recorded', money(s.late_fees)]].map(([label, value]) => {
      const card = document.createElement('section');
      card.append(element('div', label), element('strong', value));
      return card;
    }));
    fill('overdue', [['ID', key('rental_id')], ['Customer', key('customer_name')], ['Phone', key('phone_num')], ['Movie', key('title')], ['Copy', key('copy_id')], ['Due', key('due_date')]], data.overdue);
    fill('inventory', [['Movie', key('title')], ['Director', key('director')], ['Total', key('total')], ['Available', key('available')], ['Rented', key('rented')], ['Damaged', key('damaged')], ['Lost', key('lost')]], data.inventory);
    const customers = new Map(data.history.map((r) => [r.customer_id, r.customer_name]));
    $('customer').replaceChildren(new Option('All customers', ''), ...[...customers].map(([id, name]) => new Option(name, id)));
    $('customer').addEventListener('change', () => showHistory(data.history));
    showHistory(data.history);
  } catch (error) {
    $('message').textContent = error.message;
  }
})();

$('print').addEventListener('click', () => window.print());
