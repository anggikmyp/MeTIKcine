const db = require("../../db");

// Samakan dengan konstanta pada middleware/validateMahasiswa.js (TBD No. 2)
const MAX_DAILY_TAKE_QTY = 3;

/**
 * Helper untuk mengecek apakah item obat termasuk kategori peminjaman (non-sekali pakai)
 */
function isItemPeminjaman(obatRow) {
  const jenisRaw = (obatRow.jenis || obatRow.tipe || obatRow.kategori || "")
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
 * 1. Pengajuan Pengambilan Obat Sekali Pakai (Bagian 4.3 & REQ 4.3.1 - REQ 4.3.6)
 * POST /api/mahasiswa/pengambilan
 */
async function ajukanPengambilan(req, res) {
  try {
    const userId = req.user.id;
    const { obat_id, jumlah, waktu_pengambilan, alasan } = req.body;

    // 1. Pastikan obat tersedia di katalog db_mtc_medicine
    const [obatRows] = await db.query(
      "SELECT * FROM db_mtc_medicine WHERE id = ? LIMIT 1",
      [obat_id]
    );

    if (obatRows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Data obat tidak ditemukan dalam katalog.",
      });
    }

    const obat = obatRows[0];
    const namaObat = obat.nama_obat || obat.nama;

    // 2. Pastikan obat bukan obat keras dan memang item sekali pakai (pengambilan)
    const kategoriLower = (obat.kategori || "").toString().toLowerCase();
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

    // 3. Validasi ketersediaan stok
    if (Number(obat.stok) < jumlah) {
      return res.status(400).json({
        status: "error",
        message: `Stok ${namaObat} tidak mencukupi (tersisa ${obat.stok}).`,
      });
    }

    // 4. Cek batas kuota harian mahasiswa (Bagian 4.3.1 & Bagian 5.1.4 poin 3)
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

    // 5. Simpan pengajuan ke db_mtc_transaction dengan status 'Menunggu Persetujuan' (REQ 4.3.6)
    // Catatan: Stok baru dikurangi saat Admin menyetujui/menyerahkan obat (Bagian 4.3.2 & 5.1.4)
    const [result] = await db.query(
      `INSERT INTO db_mtc_transaction
        (user_id, medicine_id, jenis_transaksi, jumlah, waktu_pengambilan, alasan, status)
       VALUES (?, ?, 'pengambilan', ?, ?, ?, 'Menunggu Persetujuan')`,
      [userId, obat_id, jumlah, waktu_pengambilan, alasan]
    );

    return res.status(201).json({
      status: "success",
      message:
        "Pengajuan pengambilan obat berhasil dikirim dan sedang menunggu persetujuan Admin.",
      data: {
        id: result.insertId,
        medicine_id: obat_id,
        nama_obat: namaObat,
        jenis_transaksi: "pengambilan",
        jumlah,
        waktu_pengambilan,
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
 * 2. Pengajuan Peminjaman Obat / Perlengkapan Non-Sekali Pakai (Bagian 4.4 & REQ 4.4.1 - REQ 4.4.5)
 * POST /api/mahasiswa/peminjaman
 */
async function ajukanPeminjaman(req, res) {
  try {
    const userId = req.user.id;
    const {
      obat_id,
      jumlah,
      waktu_peminjaman,
      waktu_pengembalian,
      alasan,
    } = req.body;

    // 1. Pastikan obat/perlengkapan ada di katalog
    const [obatRows] = await db.query(
      "SELECT * FROM db_mtc_medicine WHERE id = ? LIMIT 1",
      [obat_id]
    );

    if (obatRows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Data obat atau perlengkapan medis tidak ditemukan.",
      });
    }

    const obat = obatRows[0];
    const namaObat = obat.nama_obat || obat.nama;

    // 2. Pastikan item memang termasuk kategori non-sekali pakai (bisa dipinjam)
    if (!isItemPeminjaman(obat)) {
      return res.status(400).json({
        status: "error",
        message: `${namaObat} merupakan obat sekali pakai. Silakan ajukan melalui menu Pengambilan Obat.`,
      });
    }

    // 3. Validasi ketersediaan stok
    if (Number(obat.stok) < jumlah) {
      return res.status(400).json({
        status: "error",
        message: `Stok ${namaObat} tidak mencukupi untuk dipinjam (tersisa ${obat.stok}).`,
      });
    }

    // 4. Simpan pengajuan peminjaman dengan status 'Menunggu Persetujuan' (REQ 4.4.5)
    const [result] = await db.query(
      `INSERT INTO db_mtc_transaction
        (user_id, medicine_id, jenis_transaksi, jumlah, waktu_peminjaman, waktu_pengembalian, alasan, status)
       VALUES (?, ?, 'peminjaman', ?, ?, ?, ?, 'Menunggu Persetujuan')`,
      [
        userId,
        obat_id,
        jumlah,
        waktu_peminjaman,
        waktu_pengembalian,
        alasan,
      ]
    );

    return res.status(201).json({
      status: "success",
      message:
        "Pengajuan peminjaman berhasil dikirim. Harap tunggu persetujuan Admin sebelum mengambil barang di pos kesehatan TIK.",
      data: {
        id: result.insertId,
        medicine_id: obat_id,
        nama_obat: namaObat,
        jenis_transaksi: "peminjaman",
        jumlah,
        waktu_peminjaman,
        waktu_pengembalian,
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
 * 3. Pembatalan Pengajuan Pengambilan / Peminjaman oleh Mahasiswa (Flowchart Mahasiswa)
 * PATCH /api/mahasiswa/transaksi/:id/cancel
 */
async function batalkanTransaksi(req, res) {
  try {
    const userId = req.user.id;
    const transaksiId = Number(req.params.id);

    if (!Number.isInteger(transaksiId) || transaksiId <= 0) {
      return res.status(400).json({
        status: "error",
        message: "ID transaksi tidak valid.",
      });
    }

    // Pastikan transaksi milik mahasiswa yang sedang login (Keamanan Bagian 5.1.3 poin 4)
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

    // Pembatalan hanya diizinkan selama belum diproses/disetujui Admin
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
 * 4. Pengajuan Pengembalian Obat yang Dipinjam (Bagian 4.4.2 & Laporan Tahap 2)
 * PATCH /api/mahasiswa/peminjaman/:id/kembalikan
 */
async function ajukanPengembalian(req, res) {
  try {
    const userId = req.user.id;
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

    // Hanya transaksi yang sudah disetujui/diserahkan yang bisa diajukan pengembaliannya
    const allowedStatuses = ["Disetujui", "Obat telah diserahkan"];
    if (!allowedStatuses.includes(transaksi.status)) {
      return res.status(400).json({
        status: "error",
        message: `Pengembalian belum dapat diproses karena status peminjaman saat ini '${transaksi.status}'.`,
      });
    }

    // Ubah status agar Admin melakukan verifikasi fisik & memperbarui stok (Bagian 4.4.2 poin 18)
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
  batalkanTransaksi,
  ajukanPengembalian,
};
