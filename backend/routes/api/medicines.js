
const router = require('express').Router();
const db = require('../../db');
const { wrap } = require('../../lib/util');
const { requireLogin, requireRole } = require('../../middleware/auth');
const {
  MED_TYPES,
  invalid,
  notFound,
  idParam,
  str,
  medicine,
  conflict,
} = require('../../lib/api');
const { uploadImage, imageUrl, removeFile } = require('../../lib/upload');

// GET: Menampilkan semua obat
router.get('/medicines', requireLogin, wrap(async (req, res) => {
  const type = str(req.query.type);
  const q = str(req.query.q);
  const category = str(req.query.category);

  if (type && !MED_TYPES.includes(type)) {
    invalid(['Jenis obat tidak valid.']);
  }

  let sql = 'SELECT * FROM db_mtc_medicine WHERE 1=1';
  const params = [];

  if (type) {
    sql += ' AND type = ?';
    params.push(type);
  }

  if (q) {
    sql += ' AND (name LIKE ? OR description LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }

  if (str(req.query.available) === '1') {
    sql += ' AND stock > 0';
  }

  const [rows] = await db.query(sql + ' ORDER BY name', params);

  res.json({
    data: rows.map(medicine),
  });
}));

// GET: Menampilkan kategori obat
router.get('/medicines/categories', requireLogin, wrap(async (req, res) => {
  const type = str(req.query.type);

  if (type && !MED_TYPES.includes(type)) {
    invalid(['Jenis obat tidak valid.']);
  }

  const [rows] = type
    ? await db.query(
        'SELECT DISTINCT category FROM db_mtc_medicine WHERE type = ? ORDER BY category',
        [type]
      )
    : await db.query(
        'SELECT DISTINCT category FROM db_mtc_medicine ORDER BY category'
      );

  res.json({
    data: rows.map(row => row.category),
  });
}));

// GET: Detail satu obat
router.get('/medicines/:id', requireLogin, wrap(async (req, res) => {
  const id = idParam(req);

  const [[row]] = await db.query(
    'SELECT * FROM db_mtc_medicine WHERE id = ?',
    [id]
  );

  if (!row) notFound('Obat');

  res.json({
    data: medicine(row),
  });
}));

// CREATE: Tambah obat baru
router.post(
  '/medicines',
  requireRole('admin'),
  uploadImage,
  wrap(async (req, res) => {
    const name = str(req.body.name);
    const category = str(req.body.category) || 'Umum';
    const type = str(req.body.type) || 'sekali_pakai';
    const description = str(req.body.description);
    const usageInfo = str(req.body.usage_info);
    const stock = Number(req.body.stock);

    const errors = [];

    if (!name) errors.push('Nama obat wajib diisi.');
    if (!MED_TYPES.includes(type)) errors.push('Jenis obat tidak valid.');
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push('Stok harus berupa angka minimal 0.');
    }

    if (errors.length) {
      if (req.file) removeFile(imageUrl(req.file));
      invalid(errors);
    }

    const photo = imageUrl(req.file);

    const [result] = await db.query(
      `INSERT INTO db_mtc_medicine
       (name, category, type, description, usage_info, image_url, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        category,
        type,
        description || null,
        usageInfo || null,
        photo,
        stock,
      ]
    );

    const [[created]] = await db.query(
      'SELECT * FROM db_mtc_medicine WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      message: 'Obat berhasil ditambahkan.',
      data: medicine(created),
    });
  })
);

// UPDATE: Mengubah data obat
router.put(
  '/medicines/:id',
  requireRole('admin'),
  uploadImage,
  wrap(async (req, res) => {
    const id = idParam(req);

    const [[oldMedicine]] = await db.query(
      'SELECT * FROM db_mtc_medicine WHERE id = ?',
      [id]
    );

    if (!oldMedicine) {
      if (req.file) removeFile(imageUrl(req.file));
      notFound('Obat');
    }

    const name = str(req.body.name ?? oldMedicine.name);
    const category = str(req.body.category ?? oldMedicine.category);
    const type = str(req.body.type ?? oldMedicine.type);
    const description = str(
      req.body.description ?? oldMedicine.description
    );
    const usageInfo = str(
      req.body.usage_info ?? oldMedicine.usage_info
    );
    const stock = Number(req.body.stock ?? oldMedicine.stock);

    const errors = [];

    if (!name) errors.push('Nama obat wajib diisi.');
    if (!MED_TYPES.includes(type)) errors.push('Jenis obat tidak valid.');
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push('Stok harus berupa angka minimal 0.');
    }

    if (errors.length) {
      if (req.file) removeFile(imageUrl(req.file));
      invalid(errors);
    }

    const photo = req.file
      ? imageUrl(req.file)
      : oldMedicine.image_url;

    await db.query(
      `UPDATE db_mtc_medicine
       SET name = ?,
           category = ?,
           type = ?,
           description = ?,
           usage_info = ?,
           image_url = ?,
           stock = ?
       WHERE id = ?`,
      [
        name,
        category,
        type,
        description || null,
        usageInfo || null,
        photo,
        stock,
        id,
      ]
    );

    if (req.file && oldMedicine.image_url) {
      removeFile(oldMedicine.image_url);
    }

    const [[updated]] = await db.query(
      'SELECT * FROM db_mtc_medicine WHERE id = ?',
      [id]
    );

    res.json({
      message: 'Data obat berhasil diperbarui.',
      data: medicine(updated),
    });
  })
);

// DELETE: Menghapus obat
router.delete(
  '/medicines/:id',
  requireRole('admin'),
  wrap(async (req, res) => {
    const id = idParam(req);

    const [[oldMedicine]] = await db.query(
      'SELECT * FROM db_mtc_medicine WHERE id = ?',
      [id]
    );

    if (!oldMedicine) notFound('Obat');

    const [[usage]] = await db.query(
      `SELECT
        (SELECT COUNT(*) FROM db_mtc_transaction WHERE medicine_id = ?) AS transactions,
        (SELECT COUNT(*) FROM db_mtc_donation WHERE medicine_id = ?) AS donations`,
      [id, id]
    );

    if (Number(usage.transactions) > 0 || Number(usage.donations) > 0) {
      conflict(
        'Obat tidak bisa dihapus karena sudah memiliki riwayat transaksi atau donasi. Silakan ubah stok menjadi 0 jika obat tidak digunakan lagi.'
      );
    }

    await db.query(
      'DELETE FROM db_mtc_medicine WHERE id = ?',
      [id]
    );

    if (oldMedicine.image_url) {
      removeFile(oldMedicine.image_url);
    }

    res.json({
      message: 'Obat berhasil dihapus.',
    });
  })
);

module.exports = router;
