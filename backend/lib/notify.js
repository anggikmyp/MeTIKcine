const db = require('../db');

// conn boleh connection transaksi, atau db biasa
exports.notify = (userId, title, body, conn = db) =>
  conn.query(
    'INSERT INTO db_mtc_notification (user_id, title, body) VALUES (?,?,?)',
    [userId, title, body]
  );