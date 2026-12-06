const db = require("../../db");

/**
 * 1. Menampilkan Daftar Riwayat Aktivitas Mahasiswa (Pengambilan, Peminjaman, Pengembalian, & Donasi)
 * (Bagian 4.7, REQ 4.7.1 - REQ 4.7.4, & Bagian 5.1.3 poin 4)
 * GET /api/mahasiswa/riwayat?kategori=semua|pengambilan|peminjaman|pengembalian|donasi
 */
async function getRiwayatMahasiswa(req, res) {
  try {
    const userId = req.user.id;
    const kategori = (req.query.kategori || req.query.jenis || "semua")
      .toString()
      .trim()
      .toLowerCase();

    const riwayatGabungan = [];

    // A. Ambil riwayat dari db_mtc_transaction (Pengambilan, Peminjaman, & Pengembalian)
    if (kategori !== "donasi") {
      let sqlTransaksi = `
        SELECT 
          t.id,
          t.medicine_id,
          m.nama_obat,
          m.gambar AS gambar_obat,
          t.jenis_transaksi,
          t.jumlah,
          t.waktu_pengambilan,
          t.waktu_peminjaman,
          t.waktu_pengembalian,
          t.alasan,
          t.catatan_pengembalian,
          t.status,
          t.created_at
        FROM db_mtc_transaction t
        LEFT JOIN db_mtc_medicine m ON t.medicine_id = m.id
        WHERE t.user_id = ?
      `;
      const paramsTransaksi = [userId];

      if (kategori === "pengambilan") {
        sqlTransaksi += " AND t.jenis_transaksi = 'pengambilan'";
      } else if (kategori === "peminjaman") {
        sqlTransaksi += " AND t.jenis_transaksi = 'peminjaman'";
      } else if (kategori === "pengembalian") {
        sqlTransaksi +=
          " AND t.jenis_transaksi = 'peminjaman' AND t.status IN ('Menunggu Konfirmasi Pengembalian', 'Dikembalikan')";
      }

      const [transaksiRows] = await db.query(sqlTransaksi, paramsTransaksi);

      for (const row of transaksiRows) {
        riwayatGabungan.push({
          id: row.id,
          sumber: "transaksi",
          kategori: row.jenis_transaksi, // 'pengambilan' atau 'peminjaman'
          nama_obat: row.nama_obat || "Obat tidak tersedia",
          gambar_obat: row.gambar_obat || null,
          jumlah: row.jumlah,
          tanggal_transaksi: row.created_at,
          jadwal: {
            waktu_pengambilan: row.waktu_pengambilan || null,
            waktu_peminjaman: row.waktu_peminjaman || null,
            waktu_pengembalian: row.waktu_pengembalian || null,
          },
          alasan: row.alasan || null,
          catatan_pengembalian: row.catatan_pengembalian || null,
          status: row.status,
        });
      }
    }

    // B. Ambil riwayat dari db_mtc_donation (Donasi Obat)
    if (kategori === "semua" || kategori === "donasi") {
      const [donasiRows] = await db.query(
        `SELECT 
          id,
          nama_obat,
          jumlah,
          kondisi,
          tanggal_kadaluwarsa,
          keterangan,
          foto_obat,
          status,
          created_at
         FROM db_mtc_donation
         WHERE user_id = ?`,
        [userId]
      );

      for (const row of donasiRows) {
        riwayatGabungan.push({
          id: row.id,
          sumber: "donasi",
          kategori: "donasi",
          nama_obat: row.nama_obat,
          gambar_obat: row.foto_obat || null,
          jumlah: row.jumlah,
          tanggal_transaksi: row.created_at,
          detail_donasi: {
            kondisi: row.kondisi,
            tanggal_kadaluwarsa: row.tanggal_kadaluwarsa,
            keterangan: row.keterangan || null,
          },
          status: row.status,
        });
      }
    }

    // Urutkan seluruh riwayat berdasarkan tanggal terbaru (REQ 4.7.4)
    riwayatGabungan.sort(
      (a, b) => new Date(b.tanggal_transaksi) - new Date(a.tanggal_transaksi)
    );

    return res.status(200).json({
      status: "success",
      total: riwayatGabungan.length,
      data: riwayatGabungan,
    });
  } catch (error) {
    console.error("Error getRiwayatMahasiswa:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat memuat riwayat transaksi.",
    });
  }
}

/**
 * 2. Menampilkan Detail Satu Riwayat Transaksi atau Donasi (REQ 4.7.3)
 * GET /api/mahasiswa/riwayat/:id?tipe=transaksi|donasi
 */
async function getDetailRiwayat(req, res) {
  try {
    const userId = req.user.id;
    const itemId = Number(req.params.id);
    const tipe = (req.query.tipe || "").toString().trim().toLowerCase();

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({
        status: "error",
        message: "ID riwayat tidak valid.",
      });
    }

    // Cari pada tabel transaksi jika tipe bukan 'donasi'
    if (tipe !== "donasi") {
      const [transaksiRows] = await db.query(
        `SELECT 
          t.*,
          m.nama_obat,
          m.gambar AS gambar_obat,
          m.deskripsi AS deskripsi_obat,
          m.kategori AS kategori_obat
         FROM db_mtc_transaction t
         LEFT JOIN db_mtc_medicine m ON t.medicine_id = m.id
         WHERE t.id = ? AND t.user_id = ?
         LIMIT 1`,
        [itemId, userId]
      );

      if (transaksiRows.length > 0) {
        const row = transaksiRows[0];
        return res.status(200).json({
          status: "success",
          data: {
            id: row.id,
            sumber: "transaksi",
            kategori: row.jenis_transaksi,
            nama_obat: row.nama_obat,
            gambar_obat: row.gambar_obat || null,
            kategori_obat: row.kategori_obat || null,
            jumlah: row.jumlah,
            waktu_pengambilan: row.waktu_pengambilan || null,
            waktu_peminjaman: row.waktu_peminjaman || null,
            waktu_pengembalian: row.waktu_pengembalian || null,
            alasan: row.alasan || null,
            catatan_pengembalian: row.catatan_pengembalian || null,
            status: row.status,
            tanggal_transaksi: row.created_at,
          },
        });
      }
    }

    // Cari pada tabel donasi jika tipe === 'donasi' atau tidak ditemukan di tabel transaksi
    if (tipe === "donasi" || tipe === "") {
      const [donasiRows] = await db.query(
        "SELECT * FROM db_mtc_donation WHERE id = ? AND user_id = ? LIMIT 1",
        [itemId, userId]
      );

      if (donasiRows.length > 0) {
        const row = donasiRows[0];
        return res.status(200).json({
          status: "success",
          data: {
            id: row.id,
            sumber: "donasi",
            kategori: "donasi",
            nama_obat: row.nama_obat,
            gambar_obat: row.foto_obat || null,
            jumlah: row.jumlah,
            kondisi: row.kondisi,
            tanggal_kadaluwarsa: row.tanggal_kadaluwarsa,
            keterangan: row.keterangan || null,
            status: row.status,
            tanggal_transaksi: row.created_at,
          },
        });
      }
    }

    return res.status(404).json({
      status: "error",
      message: "Detail riwayat transaksi tidak ditemukan.",
    });
  } catch (error) {
    console.error("Error getDetailRiwayat:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat memuat detail riwayat.",
    });
  }
}

module.exports = {
  getRiwayatMahasiswa,
  getDetailRiwayat,
};