const db = require("../../db");

const MAX_DAILY_TAKE_QTY = 3;

function isItemPeminjaman(obatRow) {
  const jenisRaw = (obatRow.jenis || obatRow.tipe || obatRow.type || obatRow.kategori || "")
    .toString()
    .toLowerCase();

  return (
    jenisRaw.includes("pinjam") ||
    jenisRaw.includes("non-sekali") ||
    jenisRaw.includes("non_sekali") ||
    jenisRaw.includes("alat")
  );
}

/**
 * 1. Pengajuan Pengambilan Obat Sekali Pakai
 * POST /api/mahasiswa/pengambilan
 */
async function ajukanPengambilan(req, res) {
  try {
    const userId = req.user?.id;
    const obatId = req.body.obat_id ?? req.body.medicine_id ?? req.body.item_id;
    const jumlah = Number(req.body.jumlah ?? req.body.quantity);
    const waktuPengambilan = req.body.waktu_pengambilan || new Date();
    const alasan = (req.body.alasan ?? req.body.notes ?? req.body.purpose ?? "")
      .toString()
      .trim();

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Sesi pengguna tidak valid. Silakan login kembali.",
      });
    }

    if (!obatId || !Number.isInteger(jumlah) || jumlah < 1) {
      return res.status(400).json({
        status: "error",
        message: "ID obat dan jumlah pengajuan minimal 1 wajib diisi.",
      });
    }

    if (!alasan) {
      return res.status(400).json({
        status: "error",
        message: "Keperluan / alasan pengambilan wajib diisi.",
      });
    }

    const [obatRows] = await db.query(
      "SELECT * FROM db_mtc_medicine WHERE id = ? LIMIT 1",
      [obatId]
    );

    if (obatRows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Data obat tidak ditemukan dalam katalog.",
      });
    }

    const obat = obatRows[0];
    const namaObat = obat.nama_obat || obat.nama || obat.name || "Item";

    const kategoriLower = (obat.kategori || obat.category || "").toString().toLowerCase();
    if (kategoriLower.includes("obat keras") || kategoriLower.includes("resep")) {
      return res.status(403).json({
        status: "error",
        message: "Obat keras yang memerlukan resep dokter tidak dapat diajukan.",
      });
    }

    if (isItemPeminjaman(obat)) {
      return res.status(400).json({
        status: "error",
        message: `${namaObat} merupakan perlengkapan medis non-sekali pakai. Silakan ajukan melalui menu Peminjaman Obat.`,
      });
    }

    if (Number(obat.stok ?? obat.stock ?? 0) < jumlah) {
      return res.status(400).json({
        status: "error",
        message: `Stok ${namaObat} tidak mencukupi (tersisa ${obat.stok ?? obat.stock ?? 0}).`,
      });
    }

    const [quotaRows] = await db.query(
      `SELECT COALESCE(SUM(jumlah), 0) AS total_hari_ini
       FROM db_mtc_transaction
       WHERE user_id = ?
         AND jenis_transaksi = 'pengambilan'
         AND DATE(created_at) = CURDATE()
         AND status NOT IN ('Ditolak', 'Dibatalkan')`,
      [userId]
    );

    const totalHariIni = Number(quotaRows[0]?.total_hari_ini || 0);
    if (totalHariIni + jumlah > MAX_DAILY_TAKE_QTY) {
      const sisaKuota = Math.max(0, MAX_DAILY_TAKE_QTY - totalHariIni);
      return res.status(400).json({
        status: "error",
        message: `Pengajuan melebihi kuota harian (maksimal ${MAX_DAILY_TAKE_QTY} item/hari). Sisa kuota Anda hari ini: ${sisaKuota}.`,
      });
    }

    const [result] = await db.query(
      `INSERT INTO db_mtc_transaction
        (user_id, medicine_id, jenis_transaksi, jumlah, waktu_pengambilan, alasan, status)
       VALUES (?, ?, 'pengambilan', ?, ?, ?, 'Menunggu Persetujuan')`,
      [userId, obatId, jumlah, waktuPengambilan, alasan]
    );

    return res.status(201).json({
      status: "success",
      message:
        "Pengajuan pengambilan obat berhasil dikirim dan sedang menunggu persetujuan Admin.",
      data: {
        id: result.insertId,
        medicine_id: obatId,
        nama_obat: namaObat,
        jenis_transaksi: "pengambilan",
        jumlah,
        waktu_pengambilan: waktuPengambilan,
        alasan,
        status: "Menunggu Persetujuan",
      },
    });
  } catch (error) {
    console.error("Error ajukanPengambilan:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat mengajukan pengambilan obat.",
    });
  }
}

/**
 * 2. Pengajuan Peminjaman Obat / Perlengkapan Non-Sekali Pakai
 * POST /api/mahasiswa/peminjaman
 */
async function ajukanPeminjaman(req, res) {
  try {
    const userId = req.user?.id;
    const obatId = req.body.obat_id ?? req.body.medicine_id ?? req.body.item_id;
    const jumlah = Number(req.body.jumlah ?? req.body.quantity);
    const waktuPeminjaman = req.body.waktu_peminjaman || new Date();
    const waktuPengembalian = req.body.waktu_pengembalian || null;
    const alasan = (req.body.alasan ?? req.body.notes ?? req.body.purpose ?? "")
      .toString()
      .trim();

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Sesi pengguna tidak valid. Silakan login kembali.",
      });
    }

    if (!obatId || !Number.isInteger(jumlah) || jumlah < 1) {
      return res.status(400).json({
        status: "error",
        message: "ID barang dan jumlah pinjam minimal 1 wajib diisi.",
      });
    }

    if (!alasan) {
      return res.status(400).json({
        status: "error",
        message: "Keperluan / alasan peminjaman wajib diisi.",
      });
    }

    const [obatRows] = await db.query(
      "SELECT * FROM db_mtc_medicine WHERE id = ? LIMIT 1",
      [obatId]
    );

    if (obatRows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Data obat atau perlengkapan medis tidak ditemukan.",
      });
    }

    const obat = obatRows[0];
    const namaObat = obat.nama_obat || obat.nama || obat.name || "Item";

    if (!isItemPeminjaman(obat)) {
      return res.status(400).json({
        status: "error",
        message: `${namaObat} merupakan obat sekali pakai. Silakan ajukan melalui menu Pengambilan Obat.`,
      });
    }

    if (Number(obat.stok ?? obat.stock ?? 0) < jumlah) {
      return res.status(400).json({
        status: "error",
        message: `Stok ${namaObat} tidak mencukupi untuk dipinjam (tersisa ${obat.stok ?? obat.stock ?? 0}).`,
      });
    }

    const [result] = await db.query(
      `INSERT INTO db_mtc_transaction
        (user_id, medicine_id, jenis_transaksi, jumlah, waktu_peminjaman, waktu_pengembalian, alasan, status)
       VALUES (?, ?, 'peminjaman', ?, ?, ?, ?, 'Menunggu Persetujuan')`,
      [
        userId,
        obatId,
        jumlah,
        waktuPeminjaman,
        waktuPengembalian,
        alasan,
      ]
    );

    return res.status(201).json({
      status: "success",
      message:
        "Pengajuan peminjaman berhasil dikirim. Harap tunggu persetujuan Admin sebelum mengambil barang di pos kesehatan TIK.",
      data: {
        id: result.insertId,
        medicine_id: obatId,
        nama_obat: namaObat,
        jenis_transaksi: "peminjaman",
        jumlah,
        waktu_peminjaman: waktuPeminjaman,
        waktu_pengembalian: waktuPengembalian,
        alasan,
        status: "Menunggu Persetujuan",
      },
    });
  } catch (error) {
    console.error("Error ajukanPeminjaman:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat mengajukan peminjaman obat.",
    });
  }
}

/**
 * Handler gabungan untuk POST /api/v1/transactions
 */
async function buatTransaksi(req, res) {
  const tipeRaw = (req.body.type ?? req.body.jenis_transaksi ?? "")
    .toString()
    .toLowerCase();

  if (tipeRaw.includes("pinjam")) {
    return ajukanPeminjaman(req, res);
  }
  return ajukanPengambilan(req, res);
}

/**
 * 3. Pembatalan Pengajuan Pengambilan / Peminjaman oleh Mahasiswa
 * PATCH /api/mahasiswa/transaksi/:id/cancel
 */
async function batalkanTransaksi(req, res) {
  try {
    const userId = req.user?.id;
    const transaksiId = Number(req.params.id);

    if (!Number.isInteger(transaksiId) || transaksiId <= 0) {
      return res.status(400).json({
        status: "error",
        message: "ID transaksi tidak valid.",
      });
    }

    const [rows] = await db.query(
      "SELECT id, jenis_transaksi, status FROM db_mtc_transaction WHERE id = ? AND user_id = ? LIMIT 1",
      [transaksiId, userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Data pengajuan transaksi tidak ditemukan.",
      });
    }

    const transaksi = rows[0];

    if (transaksi.status !== "Menunggu Persetujuan") {
      return res.status(400).json({
        status: "error",
        message: `Pengajuan tidak dapat dibatalkan karena status saat ini sudah '${transaksi.status}'.`,
      });
    }

    await db.query(
      "UPDATE db_mtc_transaction SET status = 'Dibatalkan' WHERE id = ?",
      [transaksiId]
    );

    const labelStatus =
      transaksi.jenis_transaksi === "peminjaman"
        ? "Peminjaman dibatalkan"
        : "Pengambilan dibatalkan";

    return res.status(200).json({
      status: "success",
      message: `${labelStatus}.`,
      data: {
        id: transaksiId,
        status: "Dibatalkan",
      },
    });
  } catch (error) {
    console.error("Error batalkanTransaksi:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat membatalkan transaksi.",
    });
  }
}

/**
 * 4. Pengajuan Pengembalian Obat yang Dipinjam
 * PATCH /api/mahasiswa/peminjaman/:id/kembalikan
 */
async function ajukanPengembalian(req, res) {
  try {
    const userId = req.user?.id;
    const transaksiId = Number(req.params.id);
    const kondisiPengembalian = (req.body?.kondisi || "Baik / Utuh")
      .toString()
      .trim();

    if (!Number.isInteger(transaksiId) || transaksiId <= 0) {
      return res.status(400).json({
        status: "error",
        message: "ID peminjaman tidak valid.",
      });
    }

    const [rows] = await db.query(
      `SELECT id, jenis_transaksi, status
       FROM db_mtc_transaction
       WHERE id = ? AND user_id = ? LIMIT 1`,
      [transaksiId, userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Data peminjaman tidak ditemukan.",
      });
    }

    const transaksi = rows[0];

    if (transaksi.jenis_transaksi !== "peminjaman") {
      return res.status(400).json({
        status: "error",
        message: "Transaksi ini merupakan pengambilan sekali pakai dan tidak perlu dikembalikan.",
      });
    }

    const allowedStatuses = ["Disetujui", "Obat telah diserahkan"];
    if (!allowedStatuses.includes(transaksi.status)) {
      return res.status(400).json({
        status: "error",
        message: `Pengembalian belum dapat diproses karena status peminjaman saat ini '${transaksi.status}'.`,
      });
    }

    await db.query(
      `UPDATE db_mtc_transaction
       SET status = 'Menunggu Konfirmasi Pengembalian',
           catatan_pengembalian = ?
       WHERE id = ?`,
      [kondisiPengembalian, transaksiId]
    );

    return res.status(200).json({
      status: "success",
      message:
        "Pengajuan pengembalian berhasil dicatat. Silakan serahkan barang ke Admin pos kesehatan TIK untuk konfirmasi akhir.",
      data: {
        id: transaksiId,
        status: "Menunggu Konfirmasi Pengembalian",
        kondisi: kondisiPengembalian,
      },
    });
  } catch (error) {
    console.error("Error ajukanPengembalian:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat mengajukan pengembalian obat.",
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
