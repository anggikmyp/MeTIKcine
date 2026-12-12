
const db = require('../../db');
const { notify } = require('../../lib/notify');

const MAX_DAILY_TAKE_QTY = 3;

const STATUS = {
  MENUNGGU: 'menunggu',
  DISETUJUI: 'disetujui',
  DITOLAK: 'ditolak',
  DISERAHKAN: 'diserahkan',
  DIKEMBALIKAN: 'dikembalikan',
  DIBATALKAN: 'dibatalkan',
};

function isItemPeminjaman(obat) {
  return obat.type === 'pinjam';
}

function normalizeReturnCondition(value) {
  const kondisi = String(value || 'baik').toLowerCase().trim();

  if (kondisi.includes('rusak') || kondisi.includes('tidak baik')) {
    return 'rusak';
  }

  return 'baik';
}

function getUserId(req) {
  return req.user?.id;
}

// Kirim notifikasi kepada seluruh admin.
// Kegagalan notifikasi tidak membatalkan pengajuan yang sudah tersimpan.
async function notifyAdmins(title, body) {
  try {
    const [admins] = await db.query(
      `SELECT id FROM db_mtc_users WHERE role = 'admin'`
    );

    for (const admin of admins) {
      await notify(admin.id, title, body);
    }
  } catch (error) {
    console.error('Gagal mengirim notifikasi admin:', error);
  }
}

// =====================================================
// 1. PENGAJUAN PENGAMBILAN OBAT SEKALI PAKAI
// =====================================================

async function ajukanPengambilan(req, res) {
  try {
    const userId = getUserId(req);

    const obatId =
      req.body.obat_id ??
      req.body.medicine_id ??
      req.body.item_id;

    const jumlah = Number(
      req.body.jumlah ?? req.body.quantity ?? req.body.qty
    );

    const waktuPengambilan =
      req.body.waktu_pengambilan ??
      req.body.pickup_date ??
      new Date();

    const alasan = String(
      req.body.alasan ??
      req.body.notes ??
      req.body.purpose ??
      req.body.reason ??
      ''
    ).trim();

    if (!userId) {
      return res.status(401).json({
        status: 'error',
        message: 'Sesi pengguna tidak valid. Silakan login kembali.',
      });
    }

    if (!obatId || !Number.isInteger(jumlah) || jumlah < 1) {
      return res.status(400).json({
        status: 'error',
        message: 'ID obat dan jumlah pengajuan minimal 1 wajib diisi.',
      });
    }

    if (!alasan) {
      return res.status(400).json({
        status: 'error',
        message: 'Keperluan / alasan pengambilan wajib diisi.',
      });
    }

    const [obatRows] = await db.query(
      `SELECT id, name, category, type, stock
       FROM db_mtc_medicine
       WHERE id = ?
       LIMIT 1`,
      [obatId]
    );

    if (obatRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data obat tidak ditemukan dalam katalog.',
      });
    }

    const obat = obatRows[0];
    const namaObat = obat.name;
    const kategori = String(obat.category || '').toLowerCase();

    if (kategori.includes('obat keras') || kategori.includes('resep')) {
      return res.status(403).json({
        status: 'error',
        message: 'Obat keras yang memerlukan resep dokter tidak dapat diajukan.',
      });
    }

    if (isItemPeminjaman(obat)) {
      return res.status(400).json({
        status: 'error',
        message: `${namaObat} merupakan perlengkapan medis yang dipinjam. Silakan ajukan melalui menu Peminjaman Obat.`,
      });
    }

    if (Number(obat.stock) < jumlah) {
      return res.status(400).json({
        status: 'error',
        message: `Stok ${namaObat} tidak mencukupi (tersisa ${obat.stock}).`,
      });
    }

    const [quotaRows] = await db.query(
      `SELECT COALESCE(SUM(qty), 0) AS total_hari_ini
       FROM db_mtc_transaction
       WHERE user_id = ?
         AND type = 'ambil'
         AND (created_at AT TIME ZONE 'Asia/Jakarta')::date =
             (NOW() AT TIME ZONE 'Asia/Jakarta')::date
         AND status NOT IN ('ditolak', 'dibatalkan')`,
      [userId]
    );

    const totalHariIni = Number(quotaRows[0]?.total_hari_ini || 0);

    if (totalHariIni + jumlah > MAX_DAILY_TAKE_QTY) {
      const sisaKuota = Math.max(0, MAX_DAILY_TAKE_QTY - totalHariIni);

      return res.status(400).json({
        status: 'error',
        message: `Pengajuan melebihi kuota harian (maksimal ${MAX_DAILY_TAKE_QTY} item/hari). Sisa kuota Anda hari ini: ${sisaKuota}.`,
      });
    }

    const [result] = await db.query(
      `INSERT INTO db_mtc_transaction
        (user_id, medicine_id, type, qty, reason, pickup_date, status)
       VALUES (?, ?, 'ambil', ?, ?, ?, 'menunggu')`,
      [userId, obatId, jumlah, alasan, waktuPengambilan]
    );

    await notifyAdmins(
      'Pengajuan pengambilan obat baru',
      `Mahasiswa mengajukan pengambilan ${namaObat} sebanyak ${jumlah} item.`
    );

    return res.status(201).json({
      status: 'success',
      message: 'Pengajuan pengambilan obat berhasil dikirim dan sedang menunggu persetujuan Admin.',
      data: {
        id: result.insertId,
        medicine_id: obatId,
        nama_obat: namaObat,
        jenis_transaksi: 'pengambilan',
        jumlah,
        waktu_pengambilan: waktuPengambilan,
        alasan,
        status: STATUS.MENUNGGU,
      },
    });
  } catch (error) {
    console.error('Error ajukanPengambilan:', error);

    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan pada server saat mengajukan pengambilan obat.',
    });
  }
}

// =====================================================
// 2. PENGAJUAN PEMINJAMAN
// =====================================================

async function ajukanPeminjaman(req, res) {
  try {
    const userId = getUserId(req);

    const obatId =
      req.body.obat_id ??
      req.body.medicine_id ??
      req.body.item_id;

    const jumlah = Number(
      req.body.jumlah ?? req.body.quantity ?? req.body.qty
    );

    const waktuPeminjaman =
      req.body.waktu_peminjaman ??
      req.body.pickup_date ??
      new Date();

    const waktuPengembalian =
      req.body.waktu_pengembalian ??
      req.body.due_date ??
      null;

    const alasan = String(
      req.body.alasan ??
      req.body.notes ??
      req.body.purpose ??
      req.body.reason ??
      ''
    ).trim();

    if (!userId) {
      return res.status(401).json({
        status: 'error',
        message: 'Sesi pengguna tidak valid. Silakan login kembali.',
      });
    }

    if (!obatId || !Number.isInteger(jumlah) || jumlah < 1) {
      return res.status(400).json({
        status: 'error',
        message: 'ID barang dan jumlah pinjam minimal 1 wajib diisi.',
      });
    }

    if (!alasan) {
      return res.status(400).json({
        status: 'error',
        message: 'Keperluan / alasan peminjaman wajib diisi.',
      });
    }

    const [obatRows] = await db.query(
      `SELECT id, name, category, type, stock
       FROM db_mtc_medicine
       WHERE id = ?
       LIMIT 1`,
      [obatId]
    );

    if (obatRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data obat atau perlengkapan medis tidak ditemukan.',
      });
    }

    const obat = obatRows[0];
    const namaObat = obat.name;

    if (!isItemPeminjaman(obat)) {
      return res.status(400).json({
        status: 'error',
        message: `${namaObat} merupakan obat sekali pakai. Silakan ajukan melalui menu Pengambilan Obat.`,
      });
    }

    if (Number(obat.stock) < jumlah) {
      return res.status(400).json({
        status: 'error',
        message: `Stok ${namaObat} tidak mencukupi untuk dipinjam (tersisa ${obat.stock}).`,
      });
    }

    const [result] = await db.query(
      `INSERT INTO db_mtc_transaction
        (user_id, medicine_id, type, qty, reason, pickup_date, due_date, status)
       VALUES (?, ?, 'pinjam', ?, ?, ?, ?, 'menunggu')`,
      [userId, obatId, jumlah, alasan, waktuPeminjaman, waktuPengembalian]
    );

    await notifyAdmins(
      'Pengajuan peminjaman alat baru',
      `Mahasiswa mengajukan peminjaman ${namaObat} sebanyak ${jumlah} item.`
    );

    return res.status(201).json({
      status: 'success',
      message: 'Pengajuan peminjaman berhasil dikirim. Harap tunggu persetujuan Admin sebelum mengambil barang di pos kesehatan TIK.',
      data: {
        id: result.insertId,
        medicine_id: obatId,
        nama_obat: namaObat,
        jenis_transaksi: 'peminjaman',
        jumlah,
        waktu_peminjaman: waktuPeminjaman,
        waktu_pengembalian: waktuPengembalian,
        alasan,
        status: STATUS.MENUNGGU,
      },
    });
  } catch (error) {
    console.error('Error ajukanPeminjaman:', error);

    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan pada server saat mengajukan peminjaman obat.',
    });
  }
}

// =====================================================
// 3. HANDLER TRANSAKSI GABUNGAN
// =====================================================

async function buatTransaksi(req, res) {
  const tipeRaw = String(
    req.body.type ??
    req.body.jenis_transaksi ??
    ''
  ).toLowerCase();

  if (tipeRaw === 'pinjam' || tipeRaw.includes('peminjaman')) {
    return ajukanPeminjaman(req, res);
  }

  return ajukanPengambilan(req, res);
}

// =====================================================
// 4. PEMBATALAN TRANSAKSI
// =====================================================

async function batalkanTransaksi(req, res) {
  try {
    const userId = getUserId(req);
    const transaksiId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        status: 'error',
        message: 'Sesi pengguna tidak valid. Silakan login kembali.',
      });
    }

    if (!Number.isInteger(transaksiId) || transaksiId <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'ID transaksi tidak valid.',
      });
    }

    const [rows] = await db.query(
      `SELECT id, type, status
       FROM db_mtc_transaction
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [transaksiId, userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pengajuan transaksi tidak ditemukan.',
      });
    }

    const transaksi = rows[0];

    if (transaksi.status !== STATUS.MENUNGGU) {
      return res.status(400).json({
        status: 'error',
        message: `Pengajuan tidak dapat dibatalkan karena status saat ini sudah '${transaksi.status}'.`,
      });
    }

    await db.query(
      `UPDATE db_mtc_transaction
       SET status = 'dibatalkan'
       WHERE id = ? AND user_id = ?`,
      [transaksiId, userId]
    );

    await notifyAdmins(
      'Pengajuan dibatalkan mahasiswa',
      `Pengajuan transaksi #${transaksiId} telah dibatalkan oleh mahasiswa.`
    );

    return res.status(200).json({
      status: 'success',
      message: transaksi.type === 'pinjam'
        ? 'Peminjaman dibatalkan.'
        : 'Pengambilan dibatalkan.',
      data: {
        id: transaksiId,
        status: STATUS.DIBATALKAN,
      },
    });
  } catch (error) {
    console.error('Error batalkanTransaksi:', error);

    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan pada server saat membatalkan transaksi.',
    });
  }
}

// =====================================================
// 5. PENGAJUAN PENGEMBALIAN BARANG
// =====================================================

async function ajukanPengembalian(req, res) {
  try {
    const userId = getUserId(req);
    const transaksiId = Number(req.params.id);

    const kondisiPengembalian = normalizeReturnCondition(
      req.body?.kondisi ?? req.body?.return_condition
    );

    if (!userId) {
      return res.status(401).json({
        status: 'error',
        message: 'Sesi pengguna tidak valid. Silakan login kembali.',
      });
    }

    if (!Number.isInteger(transaksiId) || transaksiId <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'ID peminjaman tidak valid.',
      });
    }

    const [rows] = await db.query(
      `SELECT id, type, status, return_requested
       FROM db_mtc_transaction
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [transaksiId, userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data peminjaman tidak ditemukan.',
      });
    }

    const transaksi = rows[0];

    if (transaksi.type !== 'pinjam') {
      return res.status(400).json({
        status: 'error',
        message: 'Transaksi ini merupakan pengambilan sekali pakai dan tidak perlu dikembalikan.',
      });
    }

    if (transaksi.status !== STATUS.DISERAHKAN) {
      return res.status(400).json({
        status: 'error',
        message: `Pengembalian belum dapat diproses karena status peminjaman saat ini '${transaksi.status}'.`,
      });
    }

    if (Number(transaksi.return_requested) === 1) {
      return res.status(400).json({
        status: 'error',
        message: 'Pengajuan pengembalian untuk transaksi ini sudah dikirim.',
      });
    }

    await db.query(
      `UPDATE db_mtc_transaction
       SET return_requested = 1,
           return_condition = ?
       WHERE id = ? AND user_id = ?`,
      [kondisiPengembalian, transaksiId, userId]
    );

    await notifyAdmins(
      'Permintaan pengembalian alat',
      `Mahasiswa mengajukan pengembalian untuk transaksi #${transaksiId}.`
    );

    return res.status(200).json({
      status: 'success',
      message: 'Pengajuan pengembalian berhasil dicatat. Silakan serahkan barang ke Admin pos kesehatan TIK untuk konfirmasi akhir.',
      data: {
        id: transaksiId,
        status: transaksi.status,
        return_requested: 1,
        return_condition: kondisiPengembalian,
      },
    });
  } catch (error) {
    console.error('Error ajukanPengembalian:', error);

    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan pada server saat mengajukan pengembalian obat.',
    });
  }
}

module.exports = {
  ajukanPengambilan,
  ajukanPeminjaman,
  buatTransaksi,
  batalkanTransaksi,
  ajukanPengembalian,
};
