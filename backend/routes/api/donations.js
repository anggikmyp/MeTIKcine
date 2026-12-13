
const router = require('express').Router();
const db = require('../../db');

const { requireLogin, requireRole } = require('../../middleware/auth');
const { today, isDate, wrap, fail } = require('../../lib/util');

const {
  uploadImage,
  uploadToStorage,
  removeStorageFile,
} = require('../../lib/upload');

// =====================================================
// HELPER
// =====================================================

function getText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function getQty(value) {
  const qty = Number(value);
  return Number.isSafeInteger(qty) ? qty : NaN;
}

function getDonationId(value) {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id < 1) {
    fail('ID donasi tidak valid.');
  }

  return id;
}

// =====================================================
// GET DONATIONS
// =====================================================

router.get(
  '/donations',
  requireLogin,
  wrap(async (req, res) => {
    const status = [
      'menunggu',
      'diterima',
      'ditolak',
      'dibatalkan',
    ].includes(req.query.status)
      ? req.query.status
      : '';

    const q = getText(req.query.q);

    let where = '1 = 1';
    const params = [];

    if (req.user.role === 'mahasiswa') {
      where += ' AND d.user_id = ?';
      params.push(req.user.id);
    } else if (req.user.role !== 'admin') {
      fail(
        'Kamu tidak memiliki akses melihat donasi.',
        403,
        'FORBIDDEN'
      );
    }

    if (status) {
      where += ' AND d.status = ?';
      params.push(status);
    }

    if (q && req.user.role === 'admin') {
      where += `
        AND (
          u.name LIKE ?
          OR u.nim LIKE ?
          OR d.medicine_name LIKE ?
        )
      `;

      const keyword = `%${q}%`;
      params.push(keyword, keyword, keyword);
    }

    const [rows] = await db.query(
      `
        SELECT
          d.id,
          d.user_id,
          d.medicine_name,
          d.qty,
          d.expiry_date,
          d.condition_type,
          d.condition_desc,
          d.image_url,
          d.medicine_id,
          d.status,
          d.admin_note,
          d.created_at,
          d.updated_at,
          u.name AS user_name,
          u.nim,
          u.phone
        FROM db_mtc_donation d
        INNER JOIN db_mtc_users u
          ON u.id = d.user_id
        WHERE ${where}
        ORDER BY
          (d.status = 'menunggu') DESC,
          d.created_at DESC
      `,
      params
    );

    const donations = rows.map((item) => ({
      ...item,
      foto_url: item.image_url || null,
    }));

    return res.json({
      data: donations,
      total: donations.length,
    });
  })
);

// =====================================================
// CREATE DONATION
// =====================================================

router.post(
  '/donations',
  requireRole('mahasiswa'),
  uploadImage,
  wrap(async (req, res) => {
    const medicine_name = getText(
      req.body.medicine_name ||
      req.body.nama_obat
    );

    const qty = getQty(
      req.body.qty ??
      req.body.quantity ??
      req.body.jumlah
    );

    const expiry_date = getText(
      req.body.expiry_date ||
      req.body.expired_date ||
      req.body.tanggal_kadaluwarsa
    );

    const condition_type =
      req.body.condition_type === 'sisa'
        ? 'sisa'
        : 'baru';

    const condition_desc = (
      getText(
        req.body.condition_desc ||
        req.body.notes ||
        req.body.keterangan
      ) || 'Kondisi baik / layak pakai'
    ).slice(0, 255);

    const errors = [];

    if (!medicine_name) {
      errors.push('Nama obat wajib diisi.');
    }

    if (medicine_name.length > 100) {
      errors.push('Nama obat maksimal 100 karakter.');
    }

    if (!Number.isSafeInteger(qty) || qty < 1) {
      errors.push(
        'Jumlah donasi minimal 1 dan harus berupa angka bulat.'
      );
    }

    if (!isDate(expiry_date)) {
      errors.push('Format tanggal kedaluwarsa tidak valid.');
    } else if (expiry_date <= today()) {
      errors.push(
        'Tanggal kedaluwarsa harus berada di masa depan.'
      );
    }

    if (errors.length) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: errors[0],
          details: errors,
        },
      });
    }

    let uploadedImage = null;

    try {
      if (req.file) {
        uploadedImage = await uploadToStorage(
          req.file,
          'donations'
        );
      }

      const [result] = await db.query(
        `
          INSERT INTO db_mtc_donation (
            user_id,
            medicine_name,
            qty,
            expiry_date,
            condition_type,
            condition_desc,
            image_url,
            status
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, 'menunggu')
        `,
        [
          req.user.id,
          medicine_name,
          qty,
          expiry_date,
          condition_type,
          condition_desc,
          uploadedImage?.url || null,
        ]
      );

      return res.status(201).json({
        data: {
          id: result.insertId,
          user_id: req.user.id,
          medicine_name,
          qty,
          expiry_date,
          condition_type,
          condition_desc,
          image_url: uploadedImage?.url || null,
          foto_url: uploadedImage?.url || null,
          status: 'menunggu',
          message:
            'Donasi berhasil dikirim dan menunggu verifikasi admin.',
        },
      });
    } catch (error) {
      if (uploadedImage?.path) {
        await removeStorageFile(uploadedImage.path);
      }

      throw error;
    }
  })
);

// =====================================================
// CANCEL DONATION
// =====================================================

router.patch(
  '/donations/:id/cancel',
  requireRole('mahasiswa'),
  wrap(async (req, res) => {
    const id = getDonationId(req.params.id);

    const [result] = await db.query(
      `
        UPDATE db_mtc_donation
        SET
          status = 'dibatalkan',
          updated_at = NOW()
        WHERE id = ?
          AND user_id = ?
          AND status = 'menunggu'
      `,
      [id, req.user.id]
    );

    if (!result.affectedRows) {
      fail(
        'Donasi tidak ditemukan atau sudah tidak bisa dibatalkan.',
        400,
        'DONATION_NOT_CANCELLABLE'
      );
    }

    return res.json({
      data: {
        message: 'Donasi berhasil dibatalkan.',
      },
    });
  })
);

// =====================================================
// VERIFY DONATION
// Admin menerima atau menolak donasi
// =====================================================

router.patch(
  '/donations/:id/verify',
  requireRole('admin'),
  wrap(async (req, res) => {
    const id = getDonationId(req.params.id);

    const action = getText(req.body.action);

    const note =
      getText(req.body.admin_note).slice(0, 255) || null;

    if (!['terima', 'tolak'].includes(action)) {
      fail(
        'Aksi tidak valid. Gunakan terima atau tolak.',
        400,
        'INVALID_ACTION'
      );
    }

    // ================================================
    // TOLAK DONASI
    // ================================================

    if (action === 'tolak') {
      const [result] = await db.query(
        `
          UPDATE db_mtc_donation
          SET
            status = 'ditolak',
            admin_note = ?,
            updated_at = NOW()
          WHERE id = ?
            AND status = 'menunggu'
        `,
        [note, id]
      );

      if (!result.affectedRows) {
        fail(
          'Donasi tidak ditemukan atau sudah diproses.',
          400,
          'DONATION_ALREADY_PROCESSED'
        );
      }

      return res.json({
        data: {
          id,
          status: 'ditolak',
          message: 'Donasi berhasil ditolak.',
        },
      });
    }

    // ================================================
    // TERIMA DONASI
    // ================================================

    const conn = await db.getConnection();

    let transactionStarted = false;

    try {
      await conn.beginTransaction();
      transactionStarted = true;

      // Kunci donasi supaya tidak diproses dua kali.
      const [[donation]] = await conn.query(
        `
          SELECT *
          FROM db_mtc_donation
          WHERE id = ?
          FOR UPDATE
        `,
        [id]
      );

      if (!donation) {
        fail(
          'Donasi tidak ditemukan.',
          404,
          'NOT_FOUND'
        );
      }

      if (donation.status !== 'menunggu') {
        fail(
          'Donasi ini sudah pernah diproses.',
          400,
          'DONATION_ALREADY_PROCESSED'
        );
      }

      let medicineId = req.body.medicine_id;

      const pilihObatBaru =
        medicineId === 'baru' ||
        medicineId === undefined ||
        medicineId === null ||
        medicineId === '';

      let stockAction = '';
      let finalStock = 0;

      // ==============================================
      // ADMIN MEMILIH OBAT BARU
      // CARI OBAT DENGAN NAMA YANG SAMA TERLEBIH DAHULU
      // ==============================================

      if (pilihObatBaru) {
        // Kunci berdasarkan nama obat untuk mencegah
        // dua transaksi bersamaan membuat obat duplikat.
        await conn.query(
          `
            SELECT pg_advisory_xact_lock(
              hashtext(LOWER(TRIM(?)))
            )
          `,
          [donation.medicine_name]
        );

        const [[existingMedicine]] = await conn.query(
          `
            SELECT id, stock
            FROM db_mtc_medicine
            WHERE LOWER(TRIM(name)) =
                  LOWER(TRIM(?))
              AND COALESCE(is_deleted, FALSE) = FALSE
            ORDER BY id ASC
            LIMIT 1
            FOR UPDATE
          `,
          [donation.medicine_name]
        );

        if (existingMedicine) {
          // OBAT SUDAH ADA: TAMBAHKAN STOK.
          medicineId = existingMedicine.id;

          const [updateResult] = await conn.query(
            `
              UPDATE db_mtc_medicine
              SET
                stock = COALESCE(stock, 0) + ?,
                updated_at = NOW()
              WHERE id = ?
                AND COALESCE(is_deleted, FALSE) = FALSE
            `,
            [donation.qty, medicineId]
          );

          if (!updateResult.affectedRows) {
            fail(
              'Gagal memperbarui stok obat.',
              500,
              'STOCK_UPDATE_FAILED'
            );
          }

          finalStock =
            Number(existingMedicine.stock || 0) +
            Number(donation.qty);

          stockAction = 'stok_ditambahkan';
        } else {
          // OBAT BELUM ADA: BUAT DATA OBAT BARU.
          const type =
            req.body.type_baru === 'pinjam'
              ? 'pinjam'
              : 'sekali_pakai';

          const [medicineResult] = await conn.query(
            `
              INSERT INTO db_mtc_medicine (
                name,
                category,
                type,
                description,
                stock
              )
              VALUES (?, 'Donasi', ?, ?, ?)
            `,
            [
              donation.medicine_name,
              type,
              donation.condition_desc,
              donation.qty,
            ]
          );

          medicineId = medicineResult.insertId;
          finalStock = Number(donation.qty);
          stockAction = 'obat_baru_dibuat';
        }
      } else {
        // ============================================
        // ADMIN MEMILIH OBAT YANG SUDAH ADA MANUAL
        // ============================================

        medicineId = Number(medicineId);

        if (
          !Number.isSafeInteger(medicineId) ||
          medicineId < 1
        ) {
          fail('Obat tujuan tidak valid.');
        }

        const [[medicine]] = await conn.query(
          `
            SELECT id, stock
            FROM db_mtc_medicine
            WHERE id = ?
              AND COALESCE(is_deleted, FALSE) = FALSE
            FOR UPDATE
          `,
          [medicineId]
        );

        if (!medicine) {
          fail(
            'Obat tujuan tidak ditemukan atau sudah dihapus.',
            404,
            'MEDICINE_NOT_FOUND'
          );
        }

        const [updateResult] = await conn.query(
          `
            UPDATE db_mtc_medicine
            SET
              stock = COALESCE(stock, 0) + ?,
              updated_at = NOW()
            WHERE id = ?
              AND COALESCE(is_deleted, FALSE) = FALSE
          `,
          [donation.qty, medicineId]
        );

        if (!updateResult.affectedRows) {
          fail(
            'Gagal memperbarui stok obat.',
            500,
            'STOCK_UPDATE_FAILED'
          );
        }

        finalStock =
          Number(medicine.stock || 0) +
          Number(donation.qty);

        stockAction = 'stok_ditambahkan';
      }

      // ==============================================
      // UPDATE STATUS DONASI
      // ==============================================

      await conn.query(
        `
          UPDATE db_mtc_donation
          SET
            status = 'diterima',
            medicine_id = ?,
            admin_note = ?,
            updated_at = NOW()
          WHERE id = ?
            AND status = 'menunggu'
        `,
        [medicineId, note, id]
      );

      await conn.commit();
      transactionStarted = false;

      return res.json({
        data: {
          id,
          medicine_id: medicineId,
          status: 'diterima',
          stock_action: stockAction,
          stock_added: Number(donation.qty),
          final_stock: finalStock,
          message:
            stockAction === 'stok_ditambahkan'
              ? `Donasi diterima. Stok obat berhasil ditambahkan sebanyak ${donation.qty}.`
              : 'Donasi diterima dan data obat baru berhasil dibuat.',
        },
      });
    } catch (error) {
      if (transactionStarted) {
        await conn.rollback();
      }

      throw error;
    } finally {
      conn.release();
    }
  })
);

// =====================================================
// EXPORT ROUTER
// =====================================================

module.exports = router;
