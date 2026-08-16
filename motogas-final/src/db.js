const { Pool } = require('pg');

let pool;

function init() {
  if (pool) return pool;

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required. MotoGas uses PostgreSQL/Supabase in all environments.');
  }

  const sslEnabled = process.env.DATABASE_SSL !== 'false';

  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: sslEnabled ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' } : false,
    max: Number(process.env.DB_POOL_MAX || 5),
    idleTimeoutMillis: Number(process.env.DB_IDLE_TIMEOUT || 30000),
    connectionTimeoutMillis: Number(process.env.DB_CONNECTION_TIMEOUT || 10000),
    keepAlive: true,
    application_name: 'motogas'
  });

  pool.on('error', (error) => console.error('Unexpected PostgreSQL pool error:', error));
  return pool;
}

function normalizeParams(params = []) {
  return params.map(value => value === undefined ? null : value);
}

function toPostgresParams(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

async function run(sql, params = []) {
  const result = await init().query(toPostgresParams(sql), normalizeParams(params));
  return { rows: result.rows, rowCount: result.rowCount, lastID: null, ...result };
}

async function get(sql, params = []) {
  const result = await init().query(toPostgresParams(sql), normalizeParams(params));
  return result.rows[0] || null;
}

async function all(sql, params = []) {
  const result = await init().query(toPostgresParams(sql), normalizeParams(params));
  return result.rows;
}

async function transaction(work) {
  const client = await init().connect();
  try {
    await client.query('BEGIN');
    const tx = {
      run: async (sql, params = []) => {
        const result = await client.query(toPostgresParams(sql), normalizeParams(params));
        return { rows: result.rows, rowCount: result.rowCount, lastID: null, ...result };
      },
      get: async (sql, params = []) => {
        const result = await client.query(toPostgresParams(sql), normalizeParams(params));
        return result.rows[0] || null;
      },
      all: async (sql, params = []) => {
        const result = await client.query(toPostgresParams(sql), normalizeParams(params));
        return result.rows;
      }
    };
    const result = await work(tx);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function close() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

function driver() { return 'postgresql'; }
function isPostgres() { return true; }
function isMySQL() { return false; }

module.exports = { init, run, get, all, transaction, close, driver, isPostgres, isMySQL };
