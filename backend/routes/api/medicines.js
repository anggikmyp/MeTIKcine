
const router = require('express').Router();
const db = require('../../db');

const { wrap, fail } = require('../../lib/util');
const { requireLogin, requireRole } = require('../../middleware/auth');

// ============================================================
// GET /api/v1/medicines
// Daftar obat untuk halaman mahasiswa
// ============================================================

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
      conditions.push('(name ILIKE ? OR category ILIKE ?)');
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
      data: rows
    });
  })
);

// ============================================================
// PUT /api/v1/medicines/:id
// Admin: ubah data dan stok obat
// ============================================================

router.put(
  '/medicines/:id',
  requireRole('admin'),
  wrap(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (!Number.isInteger(id) || id < 1) {
      fail('ID obat tidak valid.');
    }

    const [rows] = await db.query(
      'SELECT * FROM db_mtc_medicine WHERE id = ? LIMIT 1',
      [id]
    );

    const existing = rows[0];

    if (!existing) {
      fail('Obat tidak ditemukan.', 404, 'NOT_FOUND');
    }

    const name = String(
      req.body.name ?? existing.name ?? ''
    ).trim();

    const category = String(
      req.body.category ?? existing.category ?? ''
    ).trim();

    const type = req.body.type !== undefined
      ? String(req.body.type).trim()
      : existing.type;

    const description = String(
      req.body.description ?? existing.description ?? ''
    ).trim();

    const usage_info = String(
      req.body.usage_info ?? existing.usage_info ?? ''
    ).trim();

    const stock = req.body.stock !== undefined
      ? Number(req.body.stock)
      : Number(existing.stock);

    const image_url = req.body.image_url !== undefined
      ? String(req.body.image_url || '').trim() || null
      : existing.image_url;

    if (!name) {
      fail('Nama obat wajib diisi.');
    }

    if (!category) {
      fail('Kategori obat wajib diisi.');
    }

    if (!['sekali_pakai', 'pinjam'].includes(type)) {
      fail('Jenis obat tidak valid.');
    }

    if (!Number.isInteger(stock) || stock < 0) {
      fail('Stok tidak boleh negatif.');
    }

    await db.query(
      `UPDATE db_mtc_medicine
       SET
         name = ?,
         category = ?,
         type = ?,
         description = ?,
         usage_info = ?,
         image_url = ?,
         stock = ?,
         updated_at = NOW()
       WHERE id = ?`,
      [
        name,
        category,
        type,
        description,
        usage_info,
        image_url,
        stock,
        id
      ]
    );

    res.json({
      data: {
        message: 'Data obat berhasil diperbarui.'
      }
    });
  })
);

// ============================================================
// DELETE /api/v1/medicines/:id
// Admin: hapus obat
// ============================================================

router.delete(
  '/medicines/:id',
  requireRole('admin'),
  wrap(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (!Number.isInteger(id) || id < 1) {
      fail('ID obat tidak valid.');
    }

    try {
      const [result] = await db.query(
        'DELETE FROM db_mtc_medicine WHERE id = ?',
        [id]
      );

      if (!result.affectedRows) {
        fail('Obat tidak ditemukan.', 404, 'NOT_FOUND');
      }

      res.json({
        data: {
          message: 'Obat berhasil dihapus.'
        }
      });

    } catch (err) {
      if (err.code === '23503') {
        fail(
          'Obat tidak dapat dihapus karena sudah memiliki riwayat transaksi.'
        );
      }

      throw err;
    }
  })
);

module.exports = router;
