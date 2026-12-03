const router = require('express').Router();
const db = require('../../db');
const { wrap } = require('../../lib/util');
const { requireLogin } = require('../../middleware/auth');
const { MED_TYPES, invalid, notFound, idParam, str, medicine } = require('../../lib/api');

// Daftar obat. Filter opsional: type, q, category, available=1
router.get('/medicines', requireLogin, wrap(async (req, res) => {
  const type = str(req.query.type);
  const q = str(req.query.q);
  const category = str(req.query.category);
  if (type && !MED_TYPES.includes(type)) invalid(['Parameter type harus sekali_pakai atau pinjam.']);

  let sql = 'SELECT * FROM db_mtc_medicine WHERE 1=1';
  const p = [];
  if (type) { sql += ' AND type = ?'; p.push(type); }
  if (q) { sql += ' AND (name LIKE ? OR description LIKE ?)'; p.push(`%${q}%`, `%${q}%`); }
  if (category) { sql += ' AND category = ?'; p.push(category); }
  if (str(req.query.available) === '1') sql += ' AND stock > 0';

  const [rows] = await db.query(sql + ' ORDER BY name', p);
  res.json({ data: rows.map(medicine) });
}));

// Daftar kategori (untuk dropdown filter). Harus di atas "/medicines/:id".
router.get('/medicines/categories', requireLogin, wrap(async (req, res) => {
  const type = str(req.query.type);
  if (type && !MED_TYPES.includes(type)) invalid(['Parameter type harus sekali_pakai atau pinjam.']);
  const [rows] = type
    ? await db.query('SELECT DISTINCT category FROM db_mtc_medicine WHERE type = ? ORDER BY category', [type])
    : await db.query('SELECT DISTINCT category FROM db_mtc_medicine ORDER BY category');
  res.json({ data: rows.map((r) => r.category) });
}));

router.get('/medicines/:id', requireLogin, wrap(async (req, res) => {
  const [[m]] = await db.query('SELECT * FROM db_mtc_medicine WHERE id = ?', [idParam(req)]);
  if (!m) notFound('Obat');
  res.json({ data: medicine(m) });
}));

module.exports = router;