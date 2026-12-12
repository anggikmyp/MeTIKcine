
const db = require('../db');

// Mengirim notifikasi ke satu pengguna.
// conn bisa menggunakan koneksi transaksi atau koneksi database biasa.
exports.notify = async (userId, title, body, conn = db) => {
  if (!userId) {
    throw new Error('User ID notifikasi tidak valid.');
  }

  return conn.query(
    `INSERT INTO db_mtc_notification
      (user_id, title, body, is_read)
     VALUES (?, ?, ?, 0)`,
    [userId, title, body]
  );
};
