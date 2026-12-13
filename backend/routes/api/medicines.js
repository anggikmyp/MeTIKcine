
const router = require('express').Router();
const db = require('../../db');

const { wrap, fail } = require('../../lib/util');
const { requireLogin, requireRole } = require('../../middleware/auth');

// ============================================================
// GET /api/v1/medicines
// Daftar obat aktif untuk halaman mahasiswa
// ============================================================

router.get(
  '/medicines',
  requireLogin,
  wrap(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const type = String(req.query.type || '').trim();
    const category = String(req.query.category || '').trim();

    const conditions = ['is_deleted = FALSE'];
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

    const where = `WHERE ${conditions.join(' AND ')}`;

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
      `SELECT *
       FROM db_mtc_medicine
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    const existing = rows[0];

    if (!existing) {
      fail('Obat tidak ditemukan.', 404, 'NOT_FOUND');
    }

    if (existing.is_deleted) {
      fail(
        'Obat sudah dihapus. Pulihkan obat terlebih dahulu.',
        400,
        'MEDICINE_DELETED'
      );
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
       WHERE id = ?
         AND is_deleted = FALSE`,
      [
        name,
        category,
        type,
        description,
        usage_info,
        image_url,
        stock,
        id,
      ]
    );

    res.json({
      data: {
        message: 'Data obat berhasil diperbarui.',
      },
    });
  })
);

// ============================================================
// DELETE /api/v1/medicines/:id
// Admin: soft delete obat
// ============================================================

router.delete(
  '/medicines/:id',
  requireRole('admin'),
  wrap(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (!Number.isInteger(id) || id < 1) {
      fail('ID obat tidak valid.');
    }

    const [rows] = await db.query(
      `SELECT id, is_deleted
       FROM db_mtc_medicine
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    const existing = rows[0];

    if (!existing) {
      fail('Obat tidak ditemukan.', 404, 'NOT_FOUND');
    }

    if (existing.is_deleted) {
      fail(
        'Obat sudah dihapus sebelumnya.',
        400,
        'MEDICINE_ALREADY_DELETED'
      );
    }

    await db.query(
      `UPDATE db_mtc_medicine
       SET is_deleted = TRUE,
           updated_at = NOW()
       WHERE id = ?`,
      [id]
    );

    res.json({
      data: {
        id,
        message: 'Obat berhasil dihapus dari katalog.',
      },
    });
  })
);

// ============================================================
// POST /api/v1/medicines/:id/restore
// Admin: pulihkan obat
// ============================================================

router.post(
  '/medicines/:id/restore',
  requireRole('admin'),
  wrap(async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (!Number.isInteger(id) || id < 1) {
      fail('ID obat tidak valid.');
    }

    const [rows] = await db.query(
      `SELECT id, is_deleted
       FROM db_mtc_medicine
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    const existing = rows[0];

    if (!existing) {
      fail('Obat tidak ditemukan.', 404, 'NOT_FOUND');
    }

    if (!existing.is_deleted) {
      fail(
        'Obat masih aktif.',
        400,
        'MEDICINE_NOT_DELETED'
      );
    }

    await db.query(
      `UPDATE db_mtc_medicine
       SET is_deleted = FALSE,
           updated_at = NOW()
       WHERE id = ?`,
      [id]
    );

    res.json({
      data: {
        id,
        message: 'Obat berhasil dipulihkan.',
      },
    });
  })
);

module.exports = router;
