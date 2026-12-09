
const router = require('express').Router();
const db = require('../../db');
const { wrap } = require('../../lib/util');
const { requireLogin, requireRole } = require('../../middleware/auth');
const {
  invalid,
  notFound,
  idParam,
  str,
} = require('../../lib/api');

const DAILY_QUOTA = Number(process.env.DAILY_QUOTA || 5);
const MAX_LOAN_DAYS = Number(process.env.MAX_LOAN_DAYS || 7);

function today() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const result = new Date(`${date}T00:00:00`);
  result.setDate(result.getDate() + days);

  const year = result.getFullYear();
  const month = String(result.getMonth() + 1).padStart(2, '0');
  const day = String(result.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function isDate(value) {
  if (typeof value !== 'string') return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// CREATE: Pengajuan pengambilan atau peminjaman obat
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

    if (!medicine_id || medicine_id < 1) {
      invalid(['Obat wajib dipilih.']);
    }

    const [[med]] = await db.query(
      'SELECT * FROM db_mtc_medicine WHERE id = ?',
      [medicine_id]
    );

    if (!med) {
      notFound('Obat');
    }

    const type = ['ambil', 'pinjam'].includes(req.body.type)
      ? req.body.type
      : med.type === 'pinjam'
        ? 'pinjam'
        : 'ambil';

    const expectedMedType =
      type === 'ambil' ? 'sekali_pakai' : 'pinjam';

    if (med.type !== expectedMedType) {
      invalid(['Obat tidak sesuai dengan jenis pengajuan.']);
    }

    const pickup_date = req.body.pickup_date || today();

    const due_date =
      type === 'pinjam'
        ? req.body.due_date || addDays(pickup_date, MAX_LOAN_DAYS)
        : null;

    const errors = [];

    if (!Number.isInteger(qty) || qty < 1) {
      errors.push('Jumlah minimal 1.');
    } else if (qty > Number(med.stock)) {
      errors.push(
        `Jumlah melebihi stok yang tersedia (${med.stock}).`
      );
    }

    if (!reason) {
      errors.push('Keperluan / keluhan wajib diisi.');
    }

    const pickOk =
      isDate(pickup_date) && pickup_date >= today();

    if (!pickOk) {
      errors.push(
        'Tanggal pengambilan tidak valid atau sudah lewat.'
      );
    }

    if (type === 'ambil' && Number.isInteger(qty) && qty >= 1) {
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

    if (errors.length) {
      invalid(errors);
    }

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

    res.status(201).json({
      data: {
        id: ins.insertId,
        status: 'menunggu',
        message: 'Pengajuan terkirim dengan status Menunggu Persetujuan.'
      }
    });
  })
);

module.exports = router;
