
const router = require('express').Router();
const db = require('../../db');
const { wrap } = require('../../lib/util');
const { requireRole } = require('../../middleware/auth');
const { invalid, notFound } = require('../../lib/api');

// Pengaturan batas pengambilan dan peminjaman
const DAILY_QUOTA = Number(process.env.DAILY_QUOTA || 5);
const MAX_LOAN_DAYS = Number(process.env.MAX_LOAN_DAYS || 7);

// Mendapatkan tanggal hari ini
function today() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Menambahkan jumlah hari ke tanggal
function addDays(date, days) {
  const result = new Date(`${date}T00:00:00`);

  result.setDate(result.getDate() + days);

  const year = result.getFullYear();
  const month = String(result.getMonth() + 1).padStart(2, '0');
  const day = String(result.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Memeriksa format dan validitas tanggal
// Tidak menggunakan toISOString() agar tidak terjadi
// pergeseran tanggal akibat konversi zona waktu UTC.
function isDate(value) {
  if (typeof value !== 'string') return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);

  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

// =====================================================
// CREATE TRANSACTION
// Pengajuan pengambilan atau peminjaman obat
// =====================================================

router.post(
  '/transactions',
  requireRole('mahasiswa'),
  wrap(async (req, res) => {
    const uid = req.user.id;

    const medicine_id = parseInt(
      req.body.medicine_id ?? req.body.obat_id,
      10
    );

    const qty = parseInt(
      req.body.qty ??
      req.body.quantity ??
      req.body.jumlah,
      10
    );

    const reason = (
      req.body.reason ||
      req.body.alasan ||
      req.body.notes ||
      ''
    ).trim();

    // Validasi ID obat
    if (!Number.isInteger(medicine_id) || medicine_id < 1) {
      invalid(['Obat wajib dipilih.']);
    }

    // Mengambil data obat
    const [[med]] = await db.query(
      'SELECT * FROM db_mtc_medicine WHERE id = ?',
      [medicine_id]
    );

    if (!med) {
      notFound('Obat');
    }

    // Menentukan jenis transaksi
    const type = ['ambil', 'pinjam'].includes(req.body.type)
      ? req.body.type
      : med.type === 'pinjam'
        ? 'pinjam'
        : 'ambil';

    const expectedMedType =
      type === 'ambil' ? 'sekali_pakai' : 'pinjam';

    // Memastikan jenis transaksi sesuai jenis obat
    if (med.type !== expectedMedType) {
      invalid(['Obat tidak sesuai dengan jenis pengajuan.']);
    }

    // Tanggal pengambilan
    const pickup_date = req.body.pickup_date || today();

    // Tanggal pengembalian untuk peminjaman
    const due_date =
      type === 'pinjam'
        ? req.body.due_date || addDays(pickup_date, MAX_LOAN_DAYS)
        : null;

    const errors = [];

    // Validasi jumlah
    if (!Number.isInteger(qty) || qty < 1) {
      errors.push('Jumlah minimal 1.');
    } else if (qty > Number(med.stock)) {
      errors.push(
        `Jumlah melebihi stok yang tersedia (${med.stock}).`
      );
    }

    // Validasi alasan
    if (!reason) {
      errors.push('Keperluan / keluhan wajib diisi.');
    }

    // Validasi tanggal pengambilan
    const pickOk =
      isDate(pickup_date) && pickup_date >= today();

    if (!pickOk) {
      errors.push(
        'Tanggal pengambilan tidak valid atau sudah lewat.'
      );
    }

    // Validasi kuota pengambilan harian
    if (
      type === 'ambil' &&
      Number.isInteger(qty) &&
      qty >= 1
    ) {
      const [[u]] = await db.query(
        `SELECT COALESCE(SUM(qty), 0) AS used
         FROM db_mtc_transaction
         WHERE user_id = ?
           AND type = 'ambil'
           AND DATE(created_at) = ?
           AND status NOT IN ('ditolak', 'dibatalkan')`,
        [uid, today()]
      );

      if (Number(u.used) + qty > DAILY_QUOTA) {
        errors.push(
          `Kuota pengambilan harian ${DAILY_QUOTA} item (hari ini sudah ${u.used}).`
        );
      }
    }

    // Validasi tanggal pengembalian
    if (
      type === 'pinjam' &&
      (
        !pickOk ||
        !isDate(due_date) ||
        due_date < pickup_date ||
        due_date > addDays(pickup_date, MAX_LOAN_DAYS)
      )
    ) {
      errors.push(
        `Tanggal pengembalian harus sesudah tanggal ambil dan maksimal ${MAX_LOAN_DAYS} hari.`
      );
    }

    // Mengirim seluruh error validasi
    if (errors.length) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: errors[0],
          details: errors
        }
      });
    }

    // Menyimpan transaksi ke database
    const [ins] = await db.query(
      `INSERT INTO db_mtc_transaction
       (user_id, medicine_id, type, qty, reason, pickup_date, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        uid,
        med.id,
        type,
        qty,
        reason,
        pickup_date,
        due_date
      ]
    );

    // Respons berhasil
    res.status(201).json({
      data: {
        id: ins.insertId,
        status: 'menunggu',
        message: 'Pengajuan terkirim dengan status Menunggu Persetujuan.'
      }
    });
  })
);

// ========================================
// MAHASISWA MENGAJUKAN PENGEMBALIAN
// PATCH /api/v1/transactions/:id/return
// ========================================

router.patch(
  '/transactions/:id/return',
  requireRole('mahasiswa'),
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const userId = req.user.id;

    if (!Number.isInteger(id) || id < 1) {
      invalid(['ID transaksi tidak valid.']);
    }

    const [[transaction]] = await db.query(
      `SELECT *
       FROM db_mtc_transaction
       WHERE id = ?
       AND user_id = ?`,
      [id, userId]
    );

    if (!transaction) {
      notFound('Transaksi');
    }

    if (transaction.type !== 'pinjam') {
      invalid([
        'Hanya barang pinjaman yang dapat dikembalikan.'
      ]);
    }

    if (!['disetujui', 'diserahkan'].includes(transaction.status)) {
      invalid([
        'Status peminjaman belum memungkinkan pengembalian.'
      ]);
    }

    if (Number(transaction.return_requested) === 1) {
      invalid([
        'Permintaan pengembalian sudah dikirim dan menunggu admin.'
      ]);
    }

    await db.query(
      `UPDATE db_mtc_transaction
       SET return_requested = 1,
           return_condition = NULL,
           admin_note = NULL
       WHERE id = ?`,
      [id]
    );

    return res.json({
      success: true,
      message: 'Permintaan pengembalian berhasil dikirim.',
    });
  })
);

// ========================================
// GET RIWAYAT TRANSAKSI MAHASISWA
// GET /api/v1/transactions
// ========================================

router.get(
  '/transactions',
  requireRole('mahasiswa'),
  wrap(async (req, res) => {
    const [rows] = await db.query(
      `SELECT
        t.id,
        t.user_id,
        t.medicine_id,
        t.type,
        t.qty,
        t.qty AS quantity,
        t.reason,
        t.reason AS notes,
        t.pickup_date,
        t.due_date,
        t.status,
        t.return_requested,
        t.return_condition,
        t.admin_note,
        t.created_at,
        t.updated_at,
        m.name AS medicine_name,
        m.image_url,
        m.stock

       FROM db_mtc_transaction t

       JOIN db_mtc_medicine m
         ON m.id = t.medicine_id

       WHERE t.user_id = ?

       ORDER BY t.created_at DESC`,
      [req.user.id]
    );

    return res.json({
      success: true,
      data: rows,
    });
  })
);

module.exports = router;
