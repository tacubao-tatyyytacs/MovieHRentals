# MovieHRentals

Requirements: Node.js and MongoDB running on this computer.

    npm install
    npm run seed
    npm test
    npm start

Open http://localhost:3000 for the public catalog and http://localhost:3000/login.html for staff.

Another database address (for example Atlas), in PowerShell, before seed and start:

    $env:MONGODB_URI = "your connection string"

Never commit a connection string that contains a password.

## Staff accounts

`npm run seed` gives every sample staff member the demo password `Movie@2026` (change it with `$env:DEMO_PASSWORD = "..."` before seeding). Accounts are in the staff collection:

| Role | Email | Can use |
|---|---|---|
| Administrator | liza@example.com | Admin (movies, copies, staff accounts), Manager, Clerk |
| Manager | marco@example.com | Manager dashboard and reports, Clerk |
| Clerk | nina@example.com | Clerk desk |
| Inventory | rhea@example.com | Admin: movies and copies only |

Passwords are stored as scrypt hashes. Sessions use a signed HttpOnly cookie that lasts 8 hours. Set `SESSION_SECRET` to keep sessions valid after a restart. After 5 wrong passwords for the same email, login is blocked for 15 minutes. Use the Admin page to change the demo passwords.

## What each page does

- Public catalog (`/`): anyone can search movies by title, director or genre and see which are available. There is no online reservation; rent at the counter.
- Clerk (`/clerk.html`): register customers, rent, return, late fees. The rental is recorded under the logged-in staff member.
- Manager (`/manager.html`): dashboard, overdue list, inventory, rental history, print.
- Admin (`/admin.html`): add, edit and delete movies; add, change and delete copies; create, update and delete staff accounts (Administrator only).

A movie, copy or staff member with rental records cannot be deleted. Mark copies Damaged or Lost instead.

The server only accepts connections from this computer.
