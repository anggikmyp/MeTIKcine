
const router = require('express').Router();
const db = require('../../db');
const { wrap } = require('../../lib/util');
const { requireLogin } = require('../../middleware/auth');

// GET /api/v1/medicines
// Daftar obat untuk halaman mahasiswa.
router.get(
  '/medicines',
  requireLogin,
  wrap(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const type = String(req.query.type || '').trim();
    const category = String(req.query.category || '').trim();

    const conditions = [];
    const params = [];

    if (q) {
      conditions.push('(name LIKE ? OR category LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }

    if (['sekali_pakai', 'pinjam'].includes(type)) {
      conditions.push('type = ?');
      params.push(type);
    }

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const [rows] = await db.query(
      `SELECT
        id,
        name,
        category,
        type,
        description,
        usage_info,
        image_url,
        stock,
        created_at,
        updated_at
      FROM db_mtc_medicine
      ${where}
      ORDER BY name ASC`,
      params
    );

    res.json({
      data: rows,
    });
  })
);

module.exports = router;
