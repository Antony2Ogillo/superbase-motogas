require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('./db');

(async () => {
  db.init();
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.pg.sql'), 'utf8');
  const statements = sql.split(/;\s*(?:\r?\n|$)/).map(s => s.trim()).filter(Boolean);
  for (const statement of statements) await db.run(statement);
  console.log('Database migrated using PostgreSQL/Supabase.');
  await db.close();
})().catch(async error => {
  console.error(error);
  try { await db.close(); } catch (_) {}
  process.exit(1);
});
