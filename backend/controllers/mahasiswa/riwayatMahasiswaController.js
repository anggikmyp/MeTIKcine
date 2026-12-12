
const db = require("../../db");

/**
 * GET /api/mahasiswa/riwayat
 *
 * kategori:
 * - semua
 * - pengambilan
 * - peminjaman
 * - pengembalian
 * - donasi
 */

async function getRiwayatMahasiswa(req, res) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Sesi pengguna tidak valid. Silakan login kembali.",
      });
    }

    const kategori = String(
      req.query.kategori || req.query.jenis || "semua"
    ).toLowerCase().trim();

    const kategoriValid = [
      "semua",
      "pengambilan",
      "peminjaman",
      "pengembalian",
      "donasi",
    ];

    if (!kategoriValid.includes(kategori)) {
      return res.status(400).json({
        status: "error",
        message: "Kategori riwayat tidak valid.",
      });
    }

    const riwayatGabungan = [];

    // =========================================
    // A. RIWAYAT PENGAMBILAN, PEMINJAMAN,
    //    DAN PENGEMBALIAN
    // =========================================

    if (kategori !== "donasi") {
      let sql = `
        SELECT
          t.id,
          t.user_id,
          t.medicine_id,
          t.type,
          t.qty,
          t.reason,
          t.pickup_date,
          t.due_date,
          t.status,
          t.return_requested,
          t.return_condition,
          t.admin_note,
          t.created_at,
          t.updated_at,

          m.name AS medicine_name,
          m.category AS medicine_category,
          m.image_url AS medicine_image

        FROM db_mtc_transaction t

        LEFT JOIN db_mtc_medicine m
          ON m.id = t.medicine_id

        WHERE t.user_id = ?
      `;

      const params = [userId];

      if (kategori === "pengambilan") {
        sql += ` AND t.type = 'ambil'`;
      }

      if (kategori === "peminjaman") {
        sql += ` AND t.type = 'pinjam'`;
      }

      if (kategori === "pengembalian") {
        sql += `
          AND t.type = 'pinjam'
          AND (
            t.return_requested = 1
            OR t.status = 'dikembalikan'
          )
        `;
      }

      sql += ` ORDER BY t.created_at DESC`;

      const [transaksiRows] = await db.query(sql, params);

      for (const row of transaksiRows) {
        riwayatGabungan.push({
          id: row.id,
          sumber: "transaksi",

          kategori:
            row.type === "ambil"
              ? "pengambilan"
              : "peminjaman",

          nama_obat: row.medicine_name || "Item medis tidak tersedia",
          gambar_obat: row.medicine_image || null,
          kategori_obat: row.medicine_category || null,

          jumlah: row.qty,
          alasan: row.reason || null,

          jadwal: {
            waktu_pengambilan: row.pickup_date || null,
            waktu_peminjaman:
              row.type === "pinjam"
                ? row.pickup_date || null
                : null,
            waktu_pengembalian: row.due_date || null,
          },

          status: row.status,

          return_requested: Number(row.return_requested || 0),
          return_condition: row.return_condition || null,
          catatan_admin: row.admin_note || null,

          tanggal_transaksi: row.created_at,
          updated_at: row.updated_at,
        });
      }
    }

    // =========================================
    // B. RIWAYAT DONASI
    // =========================================

    if (kategori === "semua" || kategori === "donasi") {
      const [donasiRows] = await db.query(
        `
          SELECT
            id,
            user_id,
            medicine_name,
            qty,
            expiry_date,
            condition_type,
            condition_desc,
            medicine_id,
            status,
            admin_note,
            created_at,
            updated_at

          FROM db_mtc_donation

          WHERE user_id = ?

          ORDER BY created_at DESC
        `,
        [userId]
      );

      for (const row of donasiRows) {
        riwayatGabungan.push({
          id: row.id,
          sumber: "donasi",
          kategori: "donasi",

          nama_obat: row.medicine_name,
          gambar_obat: null,
          jumlah: row.qty,

          detail_donasi: {
            kondisi: row.condition_type,
            tanggal_kadaluwarsa: row.expiry_date,
            keterangan: row.condition_desc || null,
            medicine_id: row.medicine_id || null,
          },

          status: row.status,
          catatan_admin: row.admin_note || null,

          tanggal_transaksi: row.created_at,
          updated_at: row.updated_at,
        });
      }
    }

    // =========================================
    // C. URUTKAN DARI YANG TERBARU
    // =========================================

    riwayatGabungan.sort(
      (a, b) =>
        new Date(b.tanggal_transaksi) -
        new Date(a.tanggal_transaksi)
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
      message: "Terjadi kesalahan saat memuat riwayat transaksi.",
    });
  }
}


/**
 * GET /api/mahasiswa/riwayat/:id?tipe=transaksi|donasi
 *
 * Detail satu transaksi atau donasi milik mahasiswa.
 */

async function getDetailRiwayat(req, res) {
  try {
    const userId = req.user?.id;
    const itemId = Number(req.params.id);

    const tipe = String(
      req.query.tipe || ""
    ).toLowerCase().trim();

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Sesi pengguna tidak valid.",
      });
    }

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({
        status: "error",
        message: "ID riwayat tidak valid.",
      });
    }

    // =========================================
    // A. DETAIL TRANSAKSI
    // =========================================

    if (tipe !== "donasi") {
      const [transaksiRows] = await db.query(
        `
          SELECT
            t.*,

            m.name AS medicine_name,
            m.category AS medicine_category,
            m.description AS medicine_description,
            m.image_url AS medicine_image

          FROM db_mtc_transaction t

          LEFT JOIN db_mtc_medicine m
            ON m.id = t.medicine_id

          WHERE t.id = ?
            AND t.user_id = ?

          LIMIT 1
        `,
        [itemId, userId]
      );

      if (transaksiRows.length > 0) {
        const row = transaksiRows[0];

        return res.status(200).json({
          status: "success",

          data: {
            id: row.id,
            sumber: "transaksi",

            kategori:
              row.type === "ambil"
                ? "pengambilan"
                : "peminjaman",

            nama_obat: row.medicine_name,
            gambar_obat: row.medicine_image || null,
            kategori_obat: row.medicine_category || null,
            deskripsi_obat: row.medicine_description || null,

            jumlah: row.qty,
            alasan: row.reason || null,

            waktu_pengambilan: row.pickup_date || null,
            waktu_peminjaman:
              row.type === "pinjam"
                ? row.pickup_date || null
                : null,
            waktu_pengembalian: row.due_date || null,

            status: row.status,

            return_requested: Number(row.return_requested || 0),
            return_condition: row.return_condition || null,
            catatan_admin: row.admin_note || null,

            tanggal_transaksi: row.created_at,
            updated_at: row.updated_at,
          },
        });
      }
    }

    // =========================================
    // B. DETAIL DONASI
    // =========================================

    if (tipe === "donasi" || tipe === "") {
      const [donasiRows] = await db.query(
        `
          SELECT *
          FROM db_mtc_donation

          WHERE id = ?
            AND user_id = ?

          LIMIT 1
        `,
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

            nama_obat: row.medicine_name,
            jumlah: row.qty,

            kondisi: row.condition_type,
            tanggal_kadaluwarsa: row.expiry_date,
            keterangan: row.condition_desc || null,

            status: row.status,
            catatan_admin: row.admin_note || null,

            tanggal_transaksi: row.created_at,
            updated_at: row.updated_at,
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
      message: "Terjadi kesalahan saat memuat detail riwayat.",
    });
  }
}


module.exports = {
  getRiwayatMahasiswa,
  getDetailRiwayat,
};
