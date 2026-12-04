# MovieHRentals

Requirements: Node.js and MongoDB running on this computer.

    npm install
    npm run seed
    npm test
    npm start

Then open http://localhost:3000/clerk.html

Another database address (for example Atlas), in PowerShell, before seed and start:

    $env:MONGODB_URI = "your connection string"

Never commit a connection string that contains a password.

Done: customers, rentals, returns, late fees, Clerk page.
Not done yet: login and roles, Admin, public catalog, Manager.
There is no login yet, so the server only accepts connections from this computer.
