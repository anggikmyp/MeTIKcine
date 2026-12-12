
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL belum diatur di file .env');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  },
  max: 10
});

// Mengubah placeholder MySQL (?) menjadi PostgreSQL ($1, $2, dst.)
function convertSQL(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

// Menjalankan query dan menyesuaikan hasilnya
async function execute(client, sql, params = []) {
  let query = sql.trim().replace(/;$/, '');
  const isInsert = /^\s*INSERT\s+INTO/i.test(query);

  // PostgreSQL membutuhkan RETURNING untuk mendapatkan ID hasil INSERT
  if (isInsert && !/\bRETURNING\b/i.test(query)) {
    query += ' RETURNING id';
  }

  const result = await client.query(convertSQL(query), params);

  if (/^\s*(SELECT|WITH)\b/i.test(query)) {
    return [result.rows];
  }

  return [{
    insertId: result.rows[0]?.id ?? null,
    affectedRows: result.rowCount,
    rows: result.rows
  }];
}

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

module.exports = db;
