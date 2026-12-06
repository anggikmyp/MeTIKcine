const db = require("../../db");

const SAFETY_WARNING =
  "Peringatan: Obat ini merupakan obat bebas/P3K. Gunakan sesuai petunjuk dan aturan pakai yang tertera. Segera hubungi tenaga medis apabila keluhan tidak membaik.";

/**
 * Helper untuk menormalisasi baris data obat dari database
 * agar kompatibel dengan variasi penamaan kolom dan kebutuhan UI frontend
 */
function formatObatItem(row, includeDetail = false) {
  const stok = Number(row.stok ?? 0);
  const kategori = (row.kategori || "Umum").toString();
  const jenisRaw = (row.jenis || row.tipe || kategori).toString().toLowerCase();

  // Menentukan apakah item masuk alur Pengambilan (sekali pakai) atau Peminjaman (non-sekali pakai)
  const isPeminjaman =
    jenisRaw.includes("pinjam") ||
    jenisRaw.includes("non-sekali") ||
    jenisRaw.includes("non_sekali") ||
    jenisRaw.includes("alat");

  const baseData = {
    id: row.id,
    nama_obat: row.nama_obat || row.nama,
    gambar: row.gambar || row.foto || null,
    deskripsi: row.deskripsi || "",
    kategori,
    jenis_layanan: isPeminjaman ? "peminjaman" : "pengambilan",
    stok,
    tersedia: stok > 0,
    // Penanda untuk tombol aksi di frontend (REQ 4.3.6)
    bisa_diambil: !isPeminjaman && stok > 0,
    bisa_dipinjam: isPeminjaman && stok > 0,
  };

  if (includeDetail) {
    return {
      ...baseData,
      aturan_pakai:
        row.aturan_pakai ||
        row.penggunaan ||
        row.cara_pakai ||
        "Gunakan sesuai petunjuk pada kemasan.",
      peringatan_keselamatan: SAFETY_WARNING,
    };
  }

  return baseData;
}

/**
 * 1. Menampilkan Daftar Katalog, Pencarian, & Filter Kategori Obat
 * (REQ 4.2.1, REQ 4.2.2, REQ 4.2.3, & REQ 4.2.4)
 * GET /api/mahasiswa/obat?search=...&kategori=...&jenis=...&tersedia=true
 */
async function getDaftarObat(req, res) {
  try {
    const search = (req.query.search || req.query.q || "").toString().trim();
    const kategori = (req.query.kategori || "").toString().trim();
    const jenis = (req.query.jenis || "").toString().trim().toLowerCase();
    const hanyaTersedia = req.query.tersedia === "true" || req.query.tersedia === "1";

    let sql = "SELECT * FROM db_mtc_medicine WHERE 1=1";
    const params = [];

    // Filter pencarian berdasarkan nama obat atau deskripsi (REQ 4.2.4)
    if (search) {
      sql += " AND (nama_obat LIKE ? OR deskripsi LIKE ?)";
      const keyword = `%${search}%`;
      params.push(keyword, keyword);
    }

    // Filter berdasarkan kategori obat (REQ 4.2.3)
    if (kategori && kategori.toLowerCase() !== "semua") {
      sql += " AND LOWER(kategori) = ?";
      params.push(kategori.toLowerCase());
    }

    // Filter berdasarkan jenis layanan: pengambilan (P3K) vs peminjaman
    if (jenis === "pengambilan" || jenis === "peminjaman") {
      sql += " AND LOWER(jenis) = ?";
      params.push(jenis);
    }

    // Opsional: hanya tampilkan obat yang stoknya masih ada
    if (hanyaTersedia) {
      sql += " AND stok > 0";
    }

    sql += " ORDER BY nama_obat ASC";

    const [rows] = await db.query(sql, params);

    // Pastikan obat keras tidak pernah ditampilkan ke mahasiswa (Bagian 5.1.2 poin 1)
    const daftarObat = rows
      .filter((item) => {
        const kat = (item.kategori || "").toString().toLowerCase();
        return !kat.includes("obat keras") && !kat.includes("resep");
      })
      .map((item) => formatObatItem(item, false));

    return res.status(200).json({
      status: "success",
      total: daftarObat.length,
      data: daftarObat,
    });
  } catch (error) {
    console.error("Error getDaftarObat:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat memuat katalog obat.",
    });
  }
}

/**
 * 2. Menampilkan Informasi Detail Lengkap Obat
 * (REQ 4.3.5, REQ 4.3.6, & Bagian 5.1.2 poin 3)
 * GET /api/mahasiswa/obat/:id
 */
async function getDetailObat(req, res) {
  try {
    const obatId = Number(req.params.id);

    if (!Number.isInteger(obatId) || obatId <= 0) {
      return res.status(400).json({
        status: "error",
        message: "ID obat tidak valid.",
      });
    }

    const [rows] = await db.query(
      "SELECT * FROM db_mtc_medicine WHERE id = ? LIMIT 1",
      [obatId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Data obat tidak ditemukan dalam katalog.",
      });
    }

    const obat = rows[0];
    const kat = (obat.kategori || "").toString().toLowerCase();

    // Tolak akses jika item bertanda obat keras (Bagian 5.1.2 poin 1)
    if (kat.includes("obat keras") || kat.includes("resep")) {
      return res.status(403).json({
        status: "error",
        message: "Obat keras yang memerlukan resep dokter tidak tersedia melalui sistem ini.",
      });
    }

    return res.status(200).json({
      status: "success",
      data: formatObatItem(obat, true),
    });
  } catch (error) {
    console.error("Error getDetailObat:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat memuat detail informasi obat.",
    });
  }
}

module.exports = {
  getDaftarObat,
  getDetailObat,
};