const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

let movies = [];

function show() {
  const words = $('search').value.trim().toLowerCase();
  const genre = $('genre').value;
  const onlyAvailable = $('stock').value === 'available';
  const list = movies.filter((m) =>
    (!words || [m.title, m.director, ...m.genres].some((text) => text.toLowerCase().includes(words))) &&
    (!genre || m.genres.includes(genre)) &&
    (!onlyAvailable || m.available > 0));

  $('catalog').replaceChildren(...list.map((m) => el('article', { className: 'card' },
    el('h2', { textContent: m.title }),
    el('p', { className: 'meta', textContent: m.release_year + ' · ' + m.duration + ' min · Directed by ' + m.director }),
    el('p', {}, ...m.genres.map((g) => el('span', { className: 'chip', textContent: g }))),
    el('p', { textContent: m.description }),
    el('p', { className: m.available ? 'badge in' : 'badge out', textContent: m.available ? m.available + ' of ' + m.total + ' copies available' : 'Not available right now' })
  )));
  $('message').textContent = list.length ? list.length + ' movie' + (list.length === 1 ? '' : 's') + ' shown' : 'No movies match your search';
}

(async () => {
  try {
    const response = await fetch('/api/catalog');
    if (!response.ok) throw new Error('Could not load the catalog');
    movies = await response.json();
    const genres = [...new Set(movies.flatMap((m) => m.genres))].sort();
    $('genre').replaceChildren(new Option('All genres', ''), ...genres.map((g) => new Option(g, g)));
    show();
  } catch (error) {
    $('message').textContent = error.message;
  }
})();

$('filters').addEventListener('submit', (event) => event.preventDefault());
for (const id of ['search', 'genre', 'stock']) $(id).addEventListener('input', show);
