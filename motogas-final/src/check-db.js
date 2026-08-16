require('dotenv').config();
const db = require('./db');
(async () => {
  try {
    const row = await db.get('SELECT NOW() AS now, current_database() AS database, version() AS version');
    console.log('PostgreSQL connection successful.');
    console.log(`Database: ${row.database}`);
    console.log(`Server time: ${row.now}`);
    await db.close();
  } catch (error) {
    console.error('PostgreSQL connection failed:', error.message);
    try { await db.close(); } catch (_) {}
    process.exit(1);
  }
})();
