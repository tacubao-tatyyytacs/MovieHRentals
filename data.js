const rules = require('./utils/rules');
const directors = ['William Friedkin', 'Stanley Kubrick', 'Alfred Hitchcock', 'James Wan', 'Jordan Peele', 'Ari Aster', 'John Carpenter', 'Wes Craven', 'Jennifer Kent', 'Jonathan Demme'];
const films = [
  ['The Exorcist', 1973, 122, 'A mother seeks help for her possessed daughter.', ['Supernatural', 'Possession']],
  ['The Shining', 1980, 146, 'A caretaker unravels in an isolated hotel.', ['Psychological']],
  ['Psycho', 1960, 109, 'A stop at a quiet motel turns deadly.', ['Thriller']],
  ['The Conjuring', 2013, 112, 'Investigators help a family in a haunted house.', ['Haunted House']],
  ['Get Out', 2017, 104, 'A weekend visit turns sinister.', ['Thriller']],
  ['Hereditary', 2018, 127, 'A grieving family uncovers dark secrets.', ['Occult', 'Psychological']],
  ['Halloween', 1978, 91, 'A masked killer returns to his hometown.', ['Slasher']],
  ['A Nightmare on Elm Street', 1984, 91, 'Teenagers are hunted in their dreams.', ['Supernatural']],
  ['The Babadook', 2014, 94, 'A mother and son face a dark presence.', ['Monster']],
  ['The Silence of the Lambs', 1991, 118, 'A trainee agent tracks a serial killer.', ['Crime']]
];
const statuses = ['Available', 'Rented', 'Available', 'Available', 'Rented', 'Available', 'Rented', 'Available', 'Damaged', 'Lost', 'Rented', 'Rented'];
const copies = statuses.map((copy_status, i) => ({
  movie_id: 201 + (i % 10),
  copy_id: 401 + i,
  copy_status,
  copy_condition: copy_status === 'Damaged' ? 'Scratched disc' : copy_status === 'Lost' ? 'Not returned' : i % 3 === 0 ? 'Fair' : 'Good'
}));
const movies = films.map(([title, release_year, duration, description, genres], i) => ({
  movie_id: 201 + i, title, release_year, duration, description, genres,
  director: { director_id: 101 + i, director_name: directors[i] },
  copies: copies.filter((c) => c.movie_id === 201 + i).map(({ movie_id, ...copy }) => copy)
}));
const extras = [
  [104, 'Saw', 2004, 103, 'Two strangers wake up trapped in a deadly game.', ['Thriller']],
  [104, 'Insidious', 2010, 103, 'Parents try to save their son from a dark realm.', ['Supernatural']],
  [104, 'Insidious: Chapter 2', 2013, 106, 'A haunted family uncovers a secret from the past.', ['Supernatural']],
  [104, 'The Conjuring 2', 2016, 134, 'Investigators help a family haunted in London.', ['Haunted House']],
  [111, 'Oculus', 2013, 104, 'Siblings confront a mirror they blame for a tragedy.', ['Psychological']],
  [111, 'Hush', 2016, 81, 'A deaf writer faces an intruder at her remote home.', ['Slasher']],
  [111, 'Ouija: Origin of Evil', 2016, 99, 'A fake seance business invites a real presence.', ['Possession']],
  [111, "Gerald's Game", 2017, 103, 'A woman is left handcuffed in an isolated house.', ['Psychological']],
  [111, 'Doctor Sleep', 2019, 152, 'A grown Danny Torrance protects a gifted girl.', ['Supernatural']]
];
const names = { 104: 'James Wan', 111: 'Mike Flanagan' };
extras.forEach(([director_id, title, release_year, duration, description, genres], i) => movies.push({
  movie_id: 211 + i, title, release_year, duration, description, genres,
  director: { director_id, director_name: names[director_id] },
  copies: [0, 1].map((n) => ({ copy_id: 413 + i * 2 + n, copy_status: 'Available', copy_condition: 'Good' }))
}));
const people = [['Ana', 'Reyes', 'Carmen'], ['Ben', 'Santos', 'Nazareth'], ['Carla', 'Lim', 'Lapasan'], ['Dino', 'Cruz', 'Bulua'], ['Ella', 'Tan', 'Kauswagan'], ['Franco', 'Uy', 'Macasandig'], ['Gia', 'Ramos', 'Gusa'], ['Hans', 'Go', 'Puerto'], ['Iris', 'Dela Cruz', 'Balulang'], ['Jolo', 'Abad', 'Camaman-an']];
const pad = (n) => String(n).padStart(2, '0');
const customers = people.map(([first_name, last_name, area], i) => ({
  customer_id: 501 + i, first_name, last_name,
  email: first_name.toLowerCase() + '@example.com',
  phone_num: '0900-000-00' + pad(i + 1),
  address: area + ', Cagayan de Oro',
  registration_date: '2026-10-' + pad(5 + i * 2)
}));
const team = [['Liza', 'Mendoza', 'Administrator'], ['Marco', 'Villar', 'Manager'], ['Nina', 'Ong', 'Clerk'], ['Oscar', 'Perez', 'Clerk'], ['Pia', 'Navarro', 'Clerk'], ['Quin', 'Bautista', 'Clerk'], ['Rhea', 'Salazar', 'Inventory'], ['Sam', 'Torres', 'Inventory'], ['Tess', 'Aquino', 'Clerk'], ['Ulric', 'Diaz', 'Clerk']];
const staff = team.map(([first_name, last_name, role], i) => ({
  staff_id: 601 + i, first_name, last_name, role,
  email: first_name.toLowerCase() + '@example.com',
  password_hash: 'not-set-yet'
}));
const rows = [
  [701, 501, 401, 603, '11-02', '11-05', 'Good'], [702, 502, 403, 604, '11-04', '11-09', 'Good'],
  [703, 503, 404, 605, '11-08', '11-11', 'Good'], [704, 504, 409, 603, '11-10', '11-14', 'Damaged'],
  [705, 505, 406, 606, '11-15', '11-17', 'Good'], [706, 506, 411, 604, '11-18'],
  [707, 507, 408, 609, '11-22', '11-25', 'Good'], [708, 508, 402, 603, '11-29'],
  [709, 509, 405, 605, '12-02'], [710, 510, 407, 610, '12-03'], [711, 501, 412, 604, '12-04']
];
const rentals = rows.map(([rental_id, customer_id, copy_id, staff_id, rented, back, condition]) => {
  const rental_date = '2026-' + rented;
  const due_date = rules.dueDate(rental_date);
  const actual_return_date = back ? '2026-' + back : null;
  return {
    rental_id, customer_id, copy_id, staff_id,
    movie_id: copies.find((c) => c.copy_id === copy_id).movie_id,
    rental_date, due_date, actual_return_date,
    rental_fee: rules.RENTAL_FEE,
    late_fee: back ? rules.lateFee(due_date, actual_return_date) : null,
    return_condition: condition || null,
    rental_status: back ? 'Returned' : 'Ongoing'
  };
});
module.exports = { movies, customers, staff, rentals };
