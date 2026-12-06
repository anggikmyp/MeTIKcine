const db = require("../../db");

/**
 * Pengajuan Donasi Obat Layak Pakai oleh Mahasiswa
 * (Bagian 4.5, REQ 4.5.1 - REQ 4.5.2, Bagian 5.1.2, & Storyboard Donasi)
 * POST /api/mahasiswa/donasi
 */
async function ajukanDonasi(req, res) {
  try {
    const userId = req.user.id;
    const { nama_obat, jumlah, kondisi, keterangan } = req.body;
    const tanggalKadaluwarsa =
      req.body.tanggal_kadaluwarsa || req.body.expired_date;

    // Ambil path/nama file foto obat jika diunggah melalui lib/upload.js
    const fotoObat = req.file
      ? (req.file.filename || req.file.path || "").replace(/\\/g, "/")
      : null;

    // Simpan ke db_mtc_donation dengan status awal 'Menunggu Verifikasi' (REQ 4.5.2)
    // Catatan: Stok di db_mtc_medicine baru bertambah setelah Admin memverifikasi & menerima donasi (Bagian 5.1.2 & 5.1.4)
    const [result] = await db.query(
      `INSERT INTO db_mtc_donation
        (user_id, nama_obat, jumlah, kondisi, tanggal_kadaluwarsa, keterangan, foto_obat, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Menunggu Verifikasi')`,
      [
        userId,
        nama_obat,
        jumlah,
        kondisi,
        tanggalKadaluwarsa,
        keterangan || null,
        fotoObat,
      ]
    );

    return res.status(201).json({
      status: "success",
      message:
        "Pengajuan donasi obat berhasil dikirim. Admin akan memverifikasi kelayakan obat sebelum ditambahkan ke stok METIKCINE.",
      data: {
        id: result.insertId,
        nama_obat,
        jumlah,
        kondisi,
        tanggal_kadaluwarsa: tanggalKadaluwarsa,
        keterangan: keterangan || null,
        foto_obat: fotoObat,
        status: "Menunggu Verifikasi",
      },
    });
  } catch (error) {
    console.error("Error ajukanDonasi:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat mengirim pengajuan donasi obat.",
    });
  }
}

module.exports = {
  ajukanDonasi,
};