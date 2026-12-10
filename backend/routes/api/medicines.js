const router = require('express').Router();
const db = require('../../db');
const { wrap, fail } = require('../../lib/util');
const { requireRole } = require('../../middleware/auth');
const uploadLib = require('../../lib/upload');

// Menangani upload gambar obat jika ada (multipart/form-data)
const handleUpload =
  typeof uploadLib.uploadImage === 'function'
    ? uploadLib.uploadImage
    : uploadLib.uploadImage && typeof uploadLib.uploadImage.single === 'function'
      ? uploadLib.uploadImage.single('image')
      : (req, res, next) => next();

// GET /api/v1/medicines (Daftar katalog obat, filter kategori, & pencarian)
router.get(
  '/medicines',
  wrap(async (req, res) => {
    const q = (req.query.q || req.query.search || '').trim();
    const category = (req.query.category || req.query.kategori || '').trim();
    const rawType = (req.query.type || req.query.jenis || '').trim().toLowerCase();
    const available = req.query.available === 'true' || req.query.available === '1';

    let where = '1=1';
    const params = [];

    if (q) {
      where += ' AND (name LIKE ? OR description LIKE ? OR category LIKE ?)';
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }

    if (category && category.toLowerCase() !== 'semua') {
      where += ' AND LOWER(category) = ?';
      params.push(category.toLowerCase());
    }

    // Normalisasi filter tipe dari frontend (ambil -> sekali_pakai, pinjam -> pinjam)
    const mappedType =
      rawType === 'ambil' || rawType === 'sekali_pakai'
        ? 'sekali_pakai'
        : rawType === 'pinjam'
          ? 'pinjam'
          : '';

    if (mappedType) {
      where += ' AND type = ?';
      params.push(mappedType);
    }

    if (available) {
      where += ' AND stock > 0';
    }

    const [rows] = await db.query(
      `SELECT * FROM db_mtc_medicine WHERE ${where} ORDER BY name ASC`,
      params
    );

    res.json({ data: rows });
  })
);

// GET /api/v1/medicines/:id (Detail informasi & aturan pakai obat)
router.get(
  '/medicines/:id',
  wrap(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id < 1) {
      fail('ID obat tidak valid.');
    }

    const [[med]] = await db.query('SELECT * FROM db_mtc_medicine WHERE id = ?', [id]);
    if (!med) {
      fail('Obat tidak ditemukan.', 404, 'NOT_FOUND');
    }

    res.json({ data: med });
  })
);

// POST /api/v1/medicines (Admin: tambah obat baru)
router.post(
  '/medicines',
  requireRole('admin'),
  handleUpload,
  wrap(async (req, res) => {
    const name = (req.body.name || '').trim();
    const category = (req.body.category || 'Umum').trim();
    const type = req.body.type === 'pinjam' ? 'pinjam' : 'sekali_pakai';
    const description = (req.body.description || '').trim();
    const usage_info = (req.body.usage_info || '').trim();
    const stock = parseInt(req.body.stock ?? 0, 10);
    const image_url = req.file
      ? `/uploads/${req.file.filename}`
      : (req.body.image_url || '').trim() || null;

    const errors = [];
    if (!name) errors.push('Nama obat wajib diisi.');
    if (!Number.isInteger(stock) || stock < 0) errors.push('Stok tidak boleh negatif.');
    if (errors.length) {
      fail(errors[0], 400, 'VALIDATION_ERROR', errors);
    }

    const [ins] = await db.query(
      `INSERT INTO db_mtc_medicine (name, category, type, description, usage_info, image_url, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, category, type, description, usage_info, image_url, stock]
    );

    res.status(201).json({
      data: {
        id: ins.insertId,
        message: 'Obat berhasil ditambahkan.',
      },
    });
  })
);

// PUT /api/v1/medicines/:id (Admin: ubah data & stok obat)
router.put(
  '/medicines/:id',
  requireRole('admin'),
  handleUpload,
  wrap(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id < 1) {
      fail('ID obat tidak valid.');
    }

    const [[existing]] = await db.query('SELECT * FROM db_mtc_medicine WHERE id = ?', [id]);
    if (!existing) {
      fail('Obat tidak ditemukan.', 404, 'NOT_FOUND');
    }

    const name = (req.body.name ?? existing.name).trim();
    const category = (req.body.category ?? existing.category).trim();
    const type = req.body.type
      ? req.body.type === 'pinjam'
        ? 'pinjam'
        : 'sekali_pakai'
      : existing.type;
    const description = (req.body.description ?? existing.description ?? '').trim();
    const usage_info = (req.body.usage_info ?? existing.usage_info ?? '').trim();
    const stock = req.body.stock !== undefined ? parseInt(req.body.stock, 10) : existing.stock;
    const image_url = req.file
      ? `/uploads/${req.file.filename}`
      : req.body.image_url !== undefined
        ? (req.body.image_url || '').trim() || null
        : existing.image_url;

    const errors = [];
    if (!name) errors.push('Nama obat wajib diisi.');
    if (!Number.isInteger(stock) || stock < 0) errors.push('Stok tidak boleh negatif.');
    if (errors.length) {
      fail(errors[0], 400, 'VALIDATION_ERROR', errors);
    }

    await db.query(
      `UPDATE db_mtc_medicine
          SET name = ?, category = ?, type = ?, description = ?, usage_info = ?, image_url = ?, stock = ?
        WHERE id = ?`,
      [name, category, type, description, usage_info, image_url, stock, id]
    );

    res.json({ data: { message: 'Data obat berhasil diperbarui.' } });
  })
);

// DELETE /api/v1/medicines/:id (Admin: hapus obat)
router.delete(
  '/medicines/:id',
  requireRole('admin'),
  wrap(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id < 1) {
      fail('ID obat tidak valid.');
    }

    try {
      const [r] = await db.query('DELETE FROM db_mtc_medicine WHERE id = ?', [id]);
      if (!r.affectedRows) {
        fail('Obat tidak ditemukan.', 404, 'NOT_FOUND');
      }
      res.json({ data: { message: 'Obat berhasil dihapus.' } });
    } catch (err) {
      if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        fail('Obat tidak dapat dihapus karena sudah memiliki riwayat transaksi.');
      }
      throw err;
    }
  })
);

module.exports = router; 