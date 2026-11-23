import 'dotenv/config';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mysql from 'mysql2/promise';

const app = express();
const port = Number(process.env.PORT || 3001);
const databaseName = process.env.DB_NAME || 'my_todo_app';
const allowedListKeys = new Set(['myTrackerHabits', 'myTrackerNotes', 'myTrackerGoals']);
const rootDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');

if (!/^[A-Za-z0-9_]+$/.test(databaseName)) {
  throw new Error('DB_NAME may contain only letters, numbers, and underscores');
}

app.use(express.json({ limit: '1mb' }));

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
};

const pool = mysql.createPool({
  ...dbConfig,
  database: databaseName,
  waitForConnections: true,
  connectionLimit: 10,
});

const ensureSchema = async () => {
  if (process.env.CREATE_DATABASE === 'true') {
    const connection = await mysql.createConnection(dbConfig);
    try {
      await connection.query(`CREATE DATABASE IF NOT EXISTS \`${databaseName}\``);
    } finally {
      await connection.end();
    }
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      state_key VARCHAR(64) PRIMARY KEY,
      state_value JSON NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
};

const readState = async (key) => {
  const [rows] = await pool.execute(
    'SELECT state_value FROM app_state WHERE state_key = ?',
    [key]
  );
  return rows.length ? rows[0].state_value : null;
};

const writeState = async (key, value) => {
  await pool.execute(
    `INSERT INTO app_state (state_key, state_value)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE state_value = VALUES(state_value)`,
    [key, JSON.stringify(value)]
  );
};

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch (error) {
    console.error('Database health check failed:', error);
    res.status(503).json({ ok: false, error: 'Database unavailable' });
  }
});

app.get('/api/tasks', async (_req, res) => {
  try {
    res.json({ items: await readState('tasks') });
  } catch (error) {
    console.error('Error reading tasks:', error);
    res.status(500).json({ error: 'Unable to read tasks' });
  }
});

app.put('/api/tasks', async (req, res) => {
  if (!Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Tasks must be an array' });
  }

  try {
    await writeState('tasks', req.body);
    res.status(204).end();
  } catch (error) {
    console.error('Error saving tasks:', error);
    res.status(500).json({ error: 'Unable to save tasks' });
  }
});

app.get('/api/lists/:key', async (req, res) => {
  if (!allowedListKeys.has(req.params.key)) {
    return res.status(404).json({ error: 'Unknown list' });
  }

  try {
    res.json({ items: await readState(req.params.key) });
  } catch (error) {
    console.error(`Error reading ${req.params.key}:`, error);
    res.status(500).json({ error: 'Unable to read list' });
  }
});

app.put('/api/lists/:key', async (req, res) => {
  if (!allowedListKeys.has(req.params.key)) {
    return res.status(404).json({ error: 'Unknown list' });
  }
  if (!Array.isArray(req.body)) {
    return res.status(400).json({ error: 'List must be an array' });
  }

  try {
    await writeState(req.params.key, req.body);
    res.status(204).end();
  } catch (error) {
    console.error(`Error saving ${req.params.key}:`, error);
    res.status(500).json({ error: 'Unable to save list' });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

app.use(express.static(resolve(rootDirectory, 'dist')));
app.get(/.*/, (_req, res) => {
  res.sendFile(resolve(rootDirectory, 'dist', 'index.html'));
});

try {
  await ensureSchema();
  app.listen(port, () => {
    console.log(`App server listening on port ${port}`);
  });
} catch (error) {
  console.error('Unable to start API server:', error);
  process.exitCode = 1;
}
