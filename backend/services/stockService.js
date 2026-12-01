// conn = koneksi dari pool.getConnection() yang sudah beginTransaction()
exports.kurangiStok = async (conn, medicineId, jumlah) => {
  const [r] = await conn.query(
    'UPDATE DB_MTC_MEDICINE SET stok = stok - ? WHERE id = ? AND stok >= ?',
    [jumlah, medicineId, jumlah]
  );
  if (r.affectedRows === 0) throw new Error('STOK_TIDAK_CUKUP');
};
exports.tambahStok = async (conn, medicineId, jumlah) => {
  await conn.query('UPDATE DB_MTC_MEDICINE SET stok = stok + ? WHERE id = ?', [jumlah, medicineId]);
};