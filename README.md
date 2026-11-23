# My Tracker

## Run locally

1. Create a MySQL database or copy `.env.example` to `.env` and set
   `CREATE_DATABASE=true` for a MySQL user allowed to create databases.
2. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `.env`.
3. Start the API and frontend in separate terminals:

   ```bash
   npm run server
   npm run dev
   ```

The API creates the `app_state` table automatically. Vite proxies API requests
to `http://localhost:3001`.

## Deploy on Railway

Deploy this repository as a Railway service and add a Railway MySQL service.
The Railway configuration builds the frontend and runs the Express server,
which serves both the app and API.

Configure these app-service variables using Railway's MySQL service references:

```text
NODE_ENV=production
DB_HOST=${{MySQL.MYSQLHOST}}
DB_PORT=${{MySQL.MYSQLPORT}}
DB_USER=${{MySQL.MYSQLUSER}}
DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
DB_NAME=${{MySQL.MYSQLDATABASE}}
```

Replace `MySQL` in the references with the exact Railway MySQL service name.
Do not set `CREATE_DATABASE` in production; Railway provisions the database.
The database user must be allowed to create tables. Enable Railway database
backups before relying on the service for important data.

## Access and data

This is a single shared data store with no login. Anyone who can reach the
deployed URL or API can view, add, edit, or delete its tasks, habits, notes,
and goals. Do not use a public deployment for private data unless you restrict
access at the hosting/network layer or add authentication.
