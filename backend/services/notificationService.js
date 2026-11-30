const db = require('../config/db');
exports.kirim = async (userId, pesan, conn = db) => {
  await conn.query('INSERT INTO DB_MTC_NOTIFICATION (user_id, pesan) VALUES (?,?)', [userId, pesan]);
};