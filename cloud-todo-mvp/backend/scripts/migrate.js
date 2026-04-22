const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { loadEnv } = require('../src/config/env');

async function migrate() {
  const env = loadEnv();
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is required for migrations');
  }

  const pool = new Pool({ connectionString: env.databaseUrl });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const migrationDir = path.join(__dirname, '..', 'migrations');
    const files = fs.readdirSync(migrationDir).filter((file) => file.endsWith('.sql')).sort();

    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationDir, file), 'utf8');
      await client.query(sql);
      console.log(`applied=${file}`);
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error(error);
  process.exit(1);
});
