const { Pool } = require('pg');

function createPool(databaseUrl) {
  if (!databaseUrl) {
    return null;
  }
  return new Pool({ connectionString: databaseUrl });
}

module.exports = { createPool };
