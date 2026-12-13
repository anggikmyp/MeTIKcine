
const { Pool } = require('pg');
const path = require('path');
const dotenv = require('dotenv');

// ======================================================
// LOAD ENV DARI FOLDER BACKEND
// ======================================================

dotenv.config({
  path: path.join(__dirname, '.env'),
  override: true
});

// ======================================================
// VALIDASI DATABASE URL
// ======================================================

if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL belum diatur di backend/.env'
  );
}

let databaseUrl;

try {
  databaseUrl = new URL(process.env.DATABASE_URL);

  if (
    !['postgres:', 'postgresql:'].includes(databaseUrl.protocol)
  ) {
    throw new Error('Protocol database harus PostgreSQL.');
  }

  console.log('================================');
  console.log('KONFIGURASI DATABASE SUPABASE');
  console.log('================================');
  console.log('Database Host :', databaseUrl.hostname);
  console.log('Database Port :', databaseUrl.port || '5432');
  console.log('Database Name :', databaseUrl.pathname);
  console.log('URL Terdeteksi:', true);
  console.log('================================');

} catch (error) {
  throw new Error(
    `DATABASE_URL tidak valid: ${error.message}`
  );
}

// ======================================================
// POSTGRESQL POOL
// ======================================================

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  ssl: {
    rejectUnauthorized: false
  },

  max: 10,

  idleTimeoutMillis: 30000,

  connectionTimeoutMillis: 10000
});

// ======================================================
// ERROR HANDLER DATABASE
// ======================================================

pool.on('error', (error) => {
  console.error(
    'DATABASE POOL ERROR:',
    error.message
  );
});

// ======================================================
// MENGUBAH PLACEHOLDER MYSQL (?) KE POSTGRESQL ($1, $2)
// ======================================================

function convertSQL(sql) {
  let index = 0;

  return sql.replace(/\?/g, () => {
    return `$${++index}`;
  });
}

// ======================================================
// MENJALANKAN QUERY
// ======================================================

async function execute(client, sql, params = []) {
  let query = sql.trim().replace(/;$/, '');

  const isInsert = /^\s*INSERT\s+INTO/i.test(query);

  // PostgreSQL membutuhkan RETURNING untuk mendapatkan ID INSERT

  if (
    isInsert &&
    !/\bRETURNING\b/i.test(query)
  ) {
    query += ' RETURNING id';
  }

  const convertedQuery = convertSQL(query);

  const result = await client.query(
    convertedQuery,
    params
  );

  // SELECT dan WITH

  if (/^\s*(SELECT|WITH)\b/i.test(query)) {
    return [result.rows];
  }

  // INSERT, UPDATE, DELETE

  return [{
    insertId: result.rows[0]?.id ?? null,
    affectedRows: result.rowCount,
    rows: result.rows
  }];
}

// ======================================================
// DATABASE ADAPTER
// ======================================================

const db = {
  query(sql, params = []) {
    return execute(pool, sql, params);
  },

  async getConnection() {
    const client = await pool.connect();

    return {
      query(sql, params = []) {
        return execute(client, sql, params);
      },

      async beginTransaction() {
        await client.query('BEGIN');
      },

      async commit() {
        await client.query('COMMIT');
      },

      async rollback() {
        await client.query('ROLLBACK');
      },

      release() {
        client.release();
      }
    };
  },

  async end() {
    await pool.end();
  }
};

// ======================================================
// EXPORT DATABASE
// ======================================================

module.exports = db;
