
const router = require('express').Router();
const db = require('../../db');
const { requireRole } = require('../../middleware/auth');
const { wrap } = require('../../lib/util');
const {
  apiError,
  invalid,
  notFound,
  idParam,
  str,
} = require('../../lib/api');

const {
  uploadImage,
  uploadToStorage,
  removeStorageFile,
} = require('../../lib/upload');

// requireRole('admin') sudah menjalankan requireLogin.
router.use(requireRole('admin'));

const MEDICINE_TYPES = ['sekali_pakai', 'pinjam'];

function validateMedicine(body) {
  const name = str(body.name);
  const category = str(body.category) || 'Umum';
  const type = str(body.type);
  const description = str(body.description);
  const usage_info = str(body.usage_info);
  const stock = Number(body.stock);

  const errors = [];

  if (!name) errors.push('Nama obat wajib diisi.');

  if (name.length > 100) {
    errors.push('Nama obat maksimal 100 karakter.');
  }

  if (category.length > 50) {
    errors.push('Kategori maksimal 50 karakter.');
  }

  if (!MEDICINE_TYPES.includes(type)) {
    errors.push('Jenis obat tidak valid.');
  }

  if (!Number.isInteger(stock) || stock < 0) {
    errors.push('Stok harus berupa bilangan bulat minimal 0.');
  }

  if (errors.length) invalid(errors);

  return {
    name,
    category,
    type,
    description: description || null,
    usage_info: usage_info || null,
    stock,
  };
}

// ========================================
// DASHBOARD ADMIN
// ========================================

router.get(
  '/dashboard',
  wrap(async (req, res) => {
    const [[stats]] = await db.query(
      `SELECT
        (SELECT COUNT(*)
         FROM db_mtc_users
         WHERE role = 'mahasiswa') AS total_mahasiswa,

        (SELECT COUNT(*)
         FROM db_mtc_medicine
         WHERE is_deleted = FALSE) AS total_obat,

        (SELECT COUNT(*)
         FROM db_mtc_transaction
         WHERE (type = 'pinjam' AND status = 'dikembalikan')
            OR (type = 'ambil' AND status = 'diserahkan')) AS selesai,

        (SELECT COUNT(*)
         FROM db_mtc_transaction
         WHERE status = 'menunggu') AS menunggu,

        (SELECT COUNT(*)
         FROM db_mtc_transaction
         WHERE type = 'pinjam'
           AND status = 'diserahkan') AS dipinjam,

        (SELECT COUNT(*)
         FROM db_mtc_donation
         WHERE status = 'menunggu') AS donasi`
    );

    const [low_stock_medicines] = await db.query(
      `SELECT id, name, stock
       FROM db_mtc_medicine
       WHERE stock <= ?
         AND is_deleted = FALSE
       ORDER BY stock, name`,
      [parseInt(process.env.LOW_STOCK, 10) || 5]
    );

    const [latest_transactions] = await db.query(
      `SELECT
        t.*,
        u.name AS user_name,
        u.nim,
        m.name AS medicine_name
       FROM db_mtc_transaction t
       JOIN db_mtc_users u ON u.id = t.user_id
       JOIN db_mtc_medicine m ON m.id = t.medicine_id
       ORDER BY t.updated_at DESC
       LIMIT 10`
    );

    const [latest_donations] = await db.query(
      `SELECT
        d.*,
        u.name AS user_name
       FROM db_mtc_donation d
       JOIN db_mtc_users u ON u.id = d.user_id
       ORDER BY d.updated_at DESC
       LIMIT 5`
    );

    res.json({
      data: {
        stats,
        low_stock_medicines,
        latest_transactions,
        latest_donations,
      },
    });
  })
);

// ========================================
// DAFTAR MAHASISWA
// ========================================

router.get(
  '/users',
  wrap(async (req, res) => {
    const q = str(req.query.q);

    const [rows] = q
      ? await db.query(
          `SELECT
            id, name, email, nim, phone, class_name, created_at
           FROM db_mtc_users
           WHERE role = 'mahasiswa'
             AND (
               name LIKE ?
               OR nim LIKE ?
               OR email LIKE ?
             )
           ORDER BY name`,
          [`%${q}%`, `%${q}%`, `%${q}%`]
        )
      : await db.query(
          `SELECT
            id, name, email, nim, phone, class_name, created_at
           FROM db_mtc_users
           WHERE role = 'mahasiswa'
           ORDER BY name`
        );

    res.json({ data: rows });
  })
);

// ========================================
// CRUD OBAT
// ========================================

// GET /api/v1/admin/medicines
router.get(
  '/medicines',
  wrap(async (req, res) => {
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
        updated_at,
        is_deleted
       FROM db_mtc_medicine
       WHERE is_deleted = FALSE
       ORDER BY name ASC`
    );

    res.json({ data: rows });
  })
);

// GET /api/v1/admin/medicines/deleted
router.get(
  '/medicines/deleted',
  wrap(async (req, res) => {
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
        updated_at,
        is_deleted
       FROM db_mtc_medicine
       WHERE is_deleted = TRUE
       ORDER BY updated_at DESC`
    );

    res.json({ data: rows });
  })
);

// ========================================
// TAMBAH OBAT
// POST /api/v1/admin/medicines
// ========================================

router.post(
  '/medicines',
  uploadImage,
  wrap(async (req, res) => {
    const medicine = validateMedicine(req.body);

    let uploadedImage = null;

    try {
      if (req.file) {
        uploadedImage = await uploadToStorage(
          req.file,
          'medicines'
        );
      }

      const [result] = await db.query(
        `INSERT INTO db_mtc_medicine
          (
            name,
            category,
            type,
            description,
            usage_info,
            image_url,
            stock,
            is_deleted
          )
         VALUES (?, ?, ?, ?, ?, ?, ?, FALSE)`,
        [
          medicine.name,
          medicine.category,
          medicine.type,
          medicine.description,
          medicine.usage_info,
          uploadedImage?.url || null,
          medicine.stock,
        ]
      );

      const [[created]] = await db.query(
        `SELECT *
         FROM db_mtc_medicine
         WHERE id = ?`,
        [result.insertId]
      );

      res.status(201).json({ data: created });
    } catch (error) {
      if (uploadedImage?.path) {
        await removeStorageFile(uploadedImage.path);
      }

      throw error;
    }
  })
);

// ========================================
// EDIT OBAT
// PUT /api/v1/admin/medicines/:id
// ========================================

router.put(
  '/medicines/:id',
  uploadImage,
  wrap(async (req, res) => {
    const id = idParam(req);
    const medicine = validateMedicine(req.body);

    const [[existing]] = await db.query(
      `SELECT *
       FROM db_mtc_medicine
       WHERE id = ?`,
      [id]
    );

    if (!existing) notFound('Obat');

    if (existing.is_deleted) {
      throw apiError(
        'Obat sudah dihapus. Pulihkan obat terlebih dahulu.',
        400,
        'MEDICINE_DELETED'
      );
    }

    let uploadedImage = null;
    let databaseUpdated = false;

    try {
      if (req.file) {
        uploadedImage = await uploadToStorage(
          req.file,
          'medicines'
        );
      }

      const newImage =
        uploadedImage?.url || existing.image_url;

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
          medicine.name,
          medicine.category,
          medicine.type,
          medicine.description,
          medicine.usage_info,
          newImage,
          medicine.stock,
          id,
        ]
      );

      databaseUpdated = true;

      const [[updated]] = await db.query(
        `SELECT *
         FROM db_mtc_medicine
         WHERE id = ?`,
        [id]
      );

      if (uploadedImage && existing.image_url) {
        await removeStorageFile(existing.image_url);
      }

      res.json({ data: updated });
    } catch (error) {
      if (!databaseUpdated && uploadedImage?.path) {
        await removeStorageFile(uploadedImage.path);
      }

      throw error;
    }
  })
);

// ========================================
// SOFT DELETE OBAT
// ========================================

router.delete(
  '/medicines/:id',
  wrap(async (req, res) => {
    const id = idParam(req);

    const [[existing]] = await db.query(
      `SELECT id, is_deleted
       FROM db_mtc_medicine
       WHERE id = ?`,
      [id]
    );

    if (!existing) notFound('Obat');

    if (existing.is_deleted) {
      throw apiError(
        'Obat sudah dihapus sebelumnya.',
        400,
        'MEDICINE_ALREADY_DELETED'
      );
    }

    await db.query(
      `UPDATE db_mtc_medicine
       SET is_deleted = TRUE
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

// ========================================
// RESTORE / PULIHKAN OBAT
// ========================================

router.post(
  '/medicines/:id/restore',
  wrap(async (req, res) => {
    const id = idParam(req);

    const [[existing]] = await db.query(
      `SELECT id, is_deleted
       FROM db_mtc_medicine
       WHERE id = ?`,
      [id]
    );

    if (!existing) notFound('Obat');

    if (!existing.is_deleted) {
      throw apiError(
        'Obat masih aktif.',
        400,
        'MEDICINE_NOT_DELETED'
      );
    }

    await db.query(
      `UPDATE db_mtc_medicine
       SET is_deleted = FALSE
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
