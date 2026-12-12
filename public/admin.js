const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const td = (...children) => el('td', {}, ...children);
const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });

let me = null;
let movies = [];
let people = [];
let editing = null;
let selected = null;

const say = (text) => {
  $('message').textContent = text;
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

async function api(path, method = 'GET', body) {
  const response = await fetch('/api/admin' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message);
  return data;
}

async function run(task, after = 'movies') {
  try {
    const result = await task();
    if (after === 'movies') await loadMovies();
    if (after === 'staff') await loadStaff();
    return result;
  } catch (error) {
    say(error.message);
  }
}

function resetMovieForm() {
  editing = null;
  $('movie-form').reset();
  $('movie-form-title').textContent = 'Add Movie';
  $('movie-save').textContent = 'Add movie';
  $('movie-cancel').hidden = true;
  $('copy-count-label').hidden = false;
}

function editMovie(movie) {
  editing = movie.movie_id;
  const fields = $('movie-form').elements;
  fields.title.value = movie.title;
  fields.release_year.value = movie.release_year;
  fields.duration.value = movie.duration;
  fields.director_name.value = movie.director.director_name;
  fields.genres.value = movie.genres.join(', ');
  fields.description.value = movie.description || '';
  $('movie-form-title').textContent = 'Edit Movie';
  $('movie-save').textContent = 'Save changes';
  $('movie-cancel').hidden = false;
  $('copy-count-label').hidden = true;
  fields.title.focus();
}

function showMovies() {
  $('movies').replaceChildren(...movies.map((movie) => el('tr', {},
    td(movie.title),
    td(String(movie.release_year)),
    td(movie.director.director_name),
    td(movie.genres.join(', ')),
    td(movie.copies.filter((c) => c.copy_status === 'Available').length + ' of ' + movie.copies.length),
    td(
      button('Edit', () => editMovie(movie)),
      button('Copies', () => { selected = movie.movie_id; showCopies(); }),
      button('Delete', () => {
        if (!confirm('Delete "' + movie.title + '"? This cannot be undone.')) return;
        run(async () => {
          await api('/movies/' + movie.movie_id, 'DELETE');
          if (selected === movie.movie_id) selected = null;
          if (editing === movie.movie_id) resetMovieForm();
          say('Deleted ' + movie.title);
        });
      }, 'danger')
    )
  )));
}

function showCopies() {
  const movie = movies.find((m) => m.movie_id === selected);
  $('copies-panel').hidden = !movie;
  if (!movie) return;
  $('copies-title').textContent = 'Copies of ' + movie.title;
  $('copies').replaceChildren(...movie.copies.map((copy) => {
    const rented = copy.copy_status === 'Rented';
    const status = el('select', { disabled: rented, ariaLabel: 'Copy status' });
    status.append(...(rented ? ['Rented'] : ['Available', 'Damaged', 'Lost']).map((s) => new Option(s, s)));
    status.value = copy.copy_status;
    const condition = el('input', { value: copy.copy_condition, maxLength: 50, disabled: rented, ariaLabel: 'Copy condition' });
    return el('tr', {},
      td(String(copy.copy_id)),
      td(status),
      td(condition),
      td(rented ? 'Rented out' : '',
        ...(rented ? [] : [
          button('Save', () => run(async () => {
            await api('/movies/' + movie.movie_id + '/copies/' + copy.copy_id, 'PATCH', { copy_status: status.value, copy_condition: condition.value });
            say('Copy ' + copy.copy_id + ' updated');
          })),
          button('Delete', () => {
            if (!confirm('Delete copy ' + copy.copy_id + '?')) return;
            run(async () => {
              await api('/movies/' + movie.movie_id + '/copies/' + copy.copy_id, 'DELETE');
              say('Copy ' + copy.copy_id + ' deleted');
            });
          }, 'danger')
        ])
      )
    );
  }));
}

function showStaff() {
  $('staff').replaceChildren(...people.map((person) => {
    const own = person.staff_id === me.staff_id;
    const role = el('select', { disabled: own, ariaLabel: 'Role' });
    role.append(...['Clerk', 'Manager', 'Inventory', 'Administrator'].map((r) => new Option(r, r)));
    role.value = person.role;
    const password = el('input', { type: 'password', placeholder: 'Leave blank to keep', maxLength: 100, autocomplete: 'new-password', ariaLabel: 'New password' });
    return el('tr', {},
      td(String(person.staff_id)),
      td(person.first_name + ' ' + person.last_name),
      td(person.email),
      td(role),
      td(password),
      td(
        button('Save', () => run(async () => {
          await api('/staff/' + person.staff_id, 'PATCH', { role: role.value, password: password.value });
          say('Updated ' + person.first_name);
        }, 'staff')),
        own ? 'This is you' : button('Delete', () => {
          if (!confirm('Delete the account of ' + person.first_name + ' ' + person.last_name + '?')) return;
          run(async () => {
            await api('/staff/' + person.staff_id, 'DELETE');
            say('Deleted ' + person.first_name);
          }, 'staff');
        }, 'danger')
      )
    );
  }));
}

async function loadMovies() {
  movies = await api('/movies');
  showMovies();
  showCopies();
}

async function loadStaff() {
  people = await api('/staff');
  showStaff();
}

$('movie-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  const body = Object.fromEntries(new FormData(form));
  run(async () => {
    if (editing) {
      await api('/movies/' + editing, 'PUT', body);
      say('Saved ' + body.title);
    } else {
      await api('/movies', 'POST', body);
      say('Added ' + body.title);
    }
    resetMovieForm();
  });
});

$('movie-cancel').addEventListener('click', resetMovieForm);

$('copy-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!selected) return;
  run(async () => {
    await api('/movies/' + selected + '/copies', 'POST', Object.fromEntries(new FormData(event.target)));
    say('Copy added');
  });
});

$('staff-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  run(async () => {
    const person = await api('/staff', 'POST', Object.fromEntries(new FormData(form)));
    say('Created account for ' + person.first_name);
    form.reset();
  }, 'staff');
});

window.ready.then(async (user) => {
  me = user;
  if (me.role === 'Inventory') {
    document.querySelector('h1').textContent = 'Inventory';
    document.title = 'MovieHRentals Inventory';
  }
  await run(() => null);
  if (me.role === 'Administrator') {
    $('staff-form-section').hidden = false;
    $('staff-section').hidden = false;
    await run(() => null, 'staff');
  }
});
