
const router = require("express").Router();
const db = require("../../db");
const { wrap, fail } = require("../../lib/util");
const { requireLogin, requireRole } = require("../../middleware/auth");

const DAILY_QUOTA = parseInt(process.env.DAILY_QUOTA, 10) || 3;
const MAX_LOAN_DAYS = parseInt(process.env.MAX_LOAN_DAYS, 10) || 7;

// ============================================================
// HELPER TANGGAL
// ============================================================

function today() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type) => parts.find((part) => part.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function addDays(dateString, days) {
  const [year, month, day] = dateString.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + Number(days));

  return date.toISOString().slice(0, 10);
}

function isDate(value) {
  if (typeof value !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// ============================================================
// HELPER NOTIFIKASI
// ============================================================

async function notify(userId, title, body, connection = db) {
  await connection.query(
    `INSERT INTO db_mtc_notification
      (user_id, title, body, is_read)
     VALUES (?, ?, ?, 0)`,
    [userId, title, body],
  );
}

async function notifyAdmins(title, body, connection = db) {
  const [admins] = await connection.query(
    `SELECT id
     FROM db_mtc_users
     WHERE role = 'admin'`,
  );

  for (const admin of admins) {
    await notify(admin.id, title, body, connection);
  }
}

// ============================================================
// DASHBOARD MAHASISWA
// ============================================================

const getStudentDashboard = wrap(async (req, res) => {
  const userId = req.user.id;

  const [countRows] = await db.query(
    `SELECT
       COUNT(*) FILTER (WHERE type = 'ambil') AS ambil,
       COUNT(*) FILTER (WHERE type = 'pinjam') AS pinjam
     FROM db_mtc_transaction
     WHERE user_id = ?`,
    [userId],
  );

  const [donationRows] = await db.query(
    `SELECT COUNT(*) AS n
     FROM db_mtc_donation
     WHERE user_id = ?`,
    [userId],
  );

  const [featured_medicines] = await db.query(
    `SELECT
       id,
       name,
       category,
       type,
       description,
       usage_info,
       image_url,
       stock
     FROM db_mtc_medicine
     WHERE stock > 0
       AND is_deleted = FALSE
     ORDER BY created_at DESC
     LIMIT 6`,
  );

  // Riwayat tetap mengambil obat yang sudah dihapus.
  const [recent_transactions] = await db.query(
    `SELECT
       t.id,
       t.type,
       t.qty,
       t.status,
       t.pickup_date,
       t.due_date,
       t.created_at,
       m.name AS medicine_name,
       m.image_url
     FROM db_mtc_transaction t
     JOIN db_mtc_medicine m ON m.id = t.medicine_id
     WHERE t.user_id = ?
     ORDER BY t.created_at DESC
     LIMIT 5`,
    [userId],
  );

  const c = countRows[0] || {};
  const d = donationRows[0] || {};

  res.json({
    data: {
      counts: {
        ambil: Number(c.ambil || 0),
        pinjam: Number(c.pinjam || 0),
        donasi: Number(d.n || 0),
      },
      featured_medicines,
      recent_transactions,
    },
  });
});

router.get(
  "/transactions/dashboard",
  requireRole("mahasiswa"),
  getStudentDashboard,
);

router.get(
  "/student/dashboard",
  requireRole("mahasiswa"),
  getStudentDashboard,
);

// ============================================================
// GET DAFTAR TRANSAKSI
// Riwayat obat yang sudah dihapus tetap ditampilkan.
// ============================================================

router.get(
  "/transactions",
  requireLogin,
  wrap(async (req, res) => {
    const type = ["ambil", "pinjam"].includes(req.query.type)
      ? req.query.type
      : "";

    const allowedStatuses = [
      "menunggu",
      "disetujui",
      "ditolak",
      "diserahkan",
      "dikembalikan",
      "dibatalkan",
    ];

    const status = allowedStatuses.includes(req.query.status)
      ? req.query.status
      : "";

    const q = String(req.query.q || "").trim();

    let where = "1=1";
    const params = [];

    if (req.user.role === "mahasiswa") {
      where += " AND t.user_id = ?";
      params.push(req.user.id);
    }

    if (type) {
      where += " AND t.type = ?";
      params.push(type);
    }

    if (status) {
      where += " AND t.status = ?";
      params.push(status);
    }

    if (q && req.user.role === "admin") {
      where += ` AND (
        u.name ILIKE ?
        OR u.nim ILIKE ?
        OR m.name ILIKE ?
      )`;

      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }

    const [rows] = await db.query(
      `SELECT
         t.*,
         u.name AS user_name,
         u.nim,
         u.phone,
         m.name AS medicine_name,
         m.stock AS medicine_stock,
         m.image_url,
         m.is_deleted AS medicine_deleted
       FROM db_mtc_transaction t
       JOIN db_mtc_users u ON u.id = t.user_id
       JOIN db_mtc_medicine m ON m.id = t.medicine_id
       WHERE ${where}
       ORDER BY
         (t.status = 'menunggu') DESC,
         t.return_requested DESC,
         t.created_at DESC`,
      params,
    );

    res.json({
      data: rows,
    });
  }),
);

// ============================================================
// POST PENGAJUAN PENGAMBILAN / PEMINJAMAN
// ============================================================

router.post(
  "/transactions",
  requireRole("mahasiswa"),
  wrap(async (req, res) => {
    const userId = req.user.id;

    const medicine_id = parseInt(
      req.body.medicine_id ?? req.body.obat_id,
      10,
    );

    const qty = parseInt(
      req.body.qty ?? req.body.quantity ?? req.body.jumlah,
      10,
    );

    const reason = String(
      req.body.reason || req.body.alasan || req.body.notes || "",
    ).trim();

    if (!Number.isInteger(medicine_id) || medicine_id < 1) {
      fail("Obat wajib dipilih.");
    }

    const [medicineRows] = await db.query(
      `SELECT *
       FROM db_mtc_medicine
       WHERE id = ?
         AND is_deleted = FALSE
       LIMIT 1`,
      [medicine_id],
    );

    const med = medicineRows[0];

    if (!med) {
      fail(
        "Obat tidak ditemukan atau sudah dihapus dari katalog.",
        404,
        "NOT_FOUND",
      );
    }

    const type = ["ambil", "pinjam"].includes(req.body.type)
      ? req.body.type
      : med.type === "pinjam"
        ? "pinjam"
        : "ambil";

    const expectedMedType = type === "ambil" ? "sekali_pakai" : "pinjam";

    if (med.type !== expectedMedType) {
      fail("Jenis transaksi tidak sesuai dengan jenis obat.");
    }

    const rawPickup = req.body.pickup_date || req.body.tanggal_pengambilan;
    const rawDue = req.body.due_date || req.body.tanggal_pengembalian;

    const pickup_date = rawPickup || today();

    const due_date =
      type === "pinjam"
        ? rawDue || addDays(pickup_date, MAX_LOAN_DAYS)
        : null;

    const errors = [];

    if (!Number.isInteger(qty) || qty < 1) {
      errors.push("Jumlah minimal 1.");
    } else if (qty > Number(med.stock)) {
      errors.push(`Jumlah melebihi stok yang tersedia (${med.stock}).`);
    }

    if (!reason) {
      errors.push("Keperluan atau keluhan wajib diisi.");
    }

    if (!isDate(pickup_date) || pickup_date < today()) {
      errors.push("Tanggal pengambilan tidak valid atau sudah lewat.");
    }

    if (type === "pinjam") {
      if (
        !isDate(due_date) ||
        due_date < pickup_date ||
        due_date > addDays(pickup_date, MAX_LOAN_DAYS)
      ) {
        errors.push(
          `Tanggal pengembalian harus setelah tanggal pengambilan dan maksimal ${MAX_LOAN_DAYS} hari.`,
        );
      }
    }

    // PEMERIKSAAN KUOTA HARIAN
    if (type === "ambil" && Number.isInteger(qty) && qty >= 1) {
      const [quotaRows] = await db.query(
        `SELECT COALESCE(SUM(qty), 0) AS used
         FROM db_mtc_transaction
         WHERE user_id = ?
           AND type = 'ambil'
           AND (created_at AT TIME ZONE 'Asia/Jakarta')::date = ?::date
           AND status NOT IN ('ditolak', 'dibatalkan')`,
        [userId, today()],
      );

      const used = Number(quotaRows[0]?.used || 0);

      if (used + qty > DAILY_QUOTA) {
        errors.push(
          `Kuota pengambilan harian ${DAILY_QUOTA} item. Hari ini sudah digunakan ${used} item.`,
        );
      }
    }

    if (errors.length) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: errors[0],
          details: errors,
        },
      });
    }

    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // CEK ULANG OBAT DAN STOK DI DALAM TRANSAKSI
      const [lockedMedicine] = await conn.query(
        `SELECT *
         FROM db_mtc_medicine
         WHERE id = ?
         FOR UPDATE`,
        [medicine_id],
      );

      const currentMedicine = lockedMedicine[0];

      if (!currentMedicine || currentMedicine.is_deleted) {
        fail(
          "Obat tidak ditemukan atau sudah dihapus dari katalog.",
          404,
          "NOT_FOUND",
        );
      }

      if (Number(currentMedicine.stock) < qty) {
        fail("Stok obat tidak mencukupi.");
      }

      const [insertResult] = await conn.query(
        `INSERT INTO db_mtc_transaction
          (user_id, medicine_id, type, qty, reason, pickup_date, due_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, medicine_id, type, qty, reason, pickup_date, due_date],
      );

      await notifyAdmins(
        "Pengajuan obat baru",
        `Ada pengajuan ${type} obat ${currentMedicine.name} sebanyak ${qty} item. Silakan periksa pengajuan mahasiswa.`,
        conn,
      );

      await conn.commit();

      res.status(201).json({
        data: {
          id: insertResult.insertId,
          status: "menunggu",
          message:
            "Pengajuan berhasil dikirim dan admin telah diberi notifikasi.",
        },
      });
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }),
);

// ============================================================
// MAHASISWA MENGAJUKAN PENGEMBALIAN
// Tetap diizinkan untuk obat yang sudah dihapus.
// ============================================================

const handleRequestReturn = wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const userId = req.user.id;

  if (!Number.isInteger(id) || id < 1) {
    fail("ID transaksi tidak valid.");
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT
         t.*,
         m.name AS medicine_name
       FROM db_mtc_transaction t
       JOIN db_mtc_medicine m ON m.id = t.medicine_id
       WHERE t.id = ?
         AND t.user_id = ?
       FOR UPDATE OF t`,
      [id, userId],
    );

    const transaction = rows[0];

    if (!transaction) {
      fail("Transaksi tidak ditemukan.", 404, "NOT_FOUND");
    }

    if (transaction.type !== "pinjam") {
      fail("Hanya barang pinjaman yang dapat dikembalikan.");
    }

    if (transaction.status !== "diserahkan") {
      fail("Barang harus sudah diserahkan sebelum mengajukan pengembalian.");
    }

    if (Number(transaction.return_requested) === 1) {
      fail("Permintaan pengembalian sudah dikirim.");
    }

    await conn.query(
      `UPDATE db_mtc_transaction
       SET return_requested = 1,
           return_condition = NULL
       WHERE id = ?`,
      [id],
    );

    await notifyAdmins(
      "Permintaan pengembalian obat",
      `Mahasiswa mengajukan pengembalian ${transaction.medicine_name} sebanyak ${transaction.qty} item. Silakan periksa pengembaliannya.`,
      conn,
    );

    await conn.commit();

    res.json({
      data: {
        message:
          "Permintaan pengembalian berhasil dikirim dan admin telah diberi notifikasi.",
      },
    });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
});

router.patch(
  "/transactions/:id/return",
  requireRole("mahasiswa"),
  handleRequestReturn,
);

router.patch(
  "/transactions/:id/request-return",
  requireRole("mahasiswa"),
  handleRequestReturn,
);

// ============================================================
// MAHASISWA MEMBATALKAN PENGAJUAN
// Tetap diizinkan untuk transaksi lama.
// ============================================================

router.patch(
  "/transactions/:id/cancel",
  requireRole("mahasiswa"),
  wrap(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const userId = req.user.id;

    if (!Number.isInteger(id) || id < 1) {
      fail("ID transaksi tidak valid.");
    }

    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      const [rows] = await conn.query(
        `SELECT
           t.*,
           m.name AS medicine_name
         FROM db_mtc_transaction t
         JOIN db_mtc_medicine m ON m.id = t.medicine_id
         WHERE t.id = ?
           AND t.user_id = ?
         FOR UPDATE OF t`,
        [id, userId],
      );

      const transaction = rows[0];

      if (!transaction) {
        fail("Transaksi tidak ditemukan.", 404, "NOT_FOUND");
      }

      if (transaction.status !== "menunggu") {
        fail(
          "Hanya pengajuan yang masih menunggu persetujuan yang dapat dibatalkan.",
        );
      }

      await conn.query(
        `UPDATE db_mtc_transaction
         SET status = 'dibatalkan'
         WHERE id = ?`,
        [id],
      );

      await notifyAdmins(
        "Pengajuan dibatalkan",
        `Mahasiswa membatalkan pengajuan ${transaction.medicine_name}.`,
        conn,
      );

      await conn.commit();

      res.json({
        data: {
          message: "Pengajuan berhasil dibatalkan.",
        },
      });
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }),
);

// ============================================================
// ADMIN: PROSES TRANSAKSI
// ============================================================

async function processAdminTransactionAction(req, res, forcedAction = null) {
  const id = parseInt(req.params.id, 10);
  const action = forcedAction || req.body.action;

  const note =
    String(req.body.admin_note || "")
      .trim()
      .slice(0, 255) || null;

  if (!Number.isInteger(id) || id < 1) {
    fail("ID transaksi tidak valid.");
  }

  if (!["setujui", "tolak", "serahkan", "kembali"].includes(action)) {
    fail("Aksi tidak valid.");
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [transactionRows] = await conn.query(
      `SELECT *
       FROM db_mtc_transaction
       WHERE id = ?
       FOR UPDATE`,
      [id],
    );

    const t = transactionRows[0];

    if (!t) {
      fail("Pengajuan tidak ditemukan.", 404, "NOT_FOUND");
    }

    const [medicineRows] = await conn.query(
      `SELECT *
       FROM db_mtc_medicine
       WHERE id = ?
       FOR UPDATE`,
      [t.medicine_id],
    );

    const m = medicineRows[0];

    if (!m) {
      fail("Data obat tidak ditemukan.", 404, "NOT_FOUND");
    }

    let message = "";

    // ========================================================
    // ADMIN MENYETUJUI
    // Obat yang sudah dihapus tidak boleh disetujui.
    // ========================================================

    if (action === "setujui") {
      if (t.status !== "menunggu") {
        fail("Pengajuan ini sudah diproses.");
      }

      if (m.is_deleted) {
        fail(
          "Obat sudah dihapus dari katalog. Pengajuan tidak dapat disetujui.",
        );
      }

      if (!["ambil", "pinjam"].includes(t.type)) {
        fail("Jenis transaksi tidak valid.");
      }

      if (Number(m.stock) < Number(t.qty)) {
        fail(`Stok ${m.name} tidak mencukupi.`);
      }

      if (t.type === "ambil") {
        const [stockResult] = await conn.query(
          `UPDATE db_mtc_medicine
           SET stock = stock - ?,
               updated_at = NOW()
           WHERE id = ?
             AND is_deleted = FALSE
             AND stock >= ?`,
          [t.qty, m.id, t.qty],
        );

        if (!stockResult.affectedRows) {
          fail("Stok obat tidak mencukupi atau obat sudah dihapus.");
        }
      }

      await conn.query(
        `UPDATE db_mtc_transaction
         SET status = 'disetujui',
             admin_note = ?
         WHERE id = ?`,
        [note, id],
      );

      message =
        t.type === "ambil"
          ? "Pengajuan pengambilan disetujui dan stok telah dikurangi."
          : "Pengajuan peminjaman disetujui. Silakan serahkan barang kepada mahasiswa.";
    }

    // ========================================================
    // ADMIN MENOLAK
    // Penolakan transaksi lama tetap diperbolehkan.
    // ========================================================

    else if (action === "tolak") {
      if (t.status !== "menunggu") {
        fail("Pengajuan ini sudah diproses.");
      }

      await conn.query(
        `UPDATE db_mtc_transaction
         SET status = 'ditolak',
             admin_note = ?
         WHERE id = ?`,
        [note, id],
      );

      message = "Pengajuan berhasil ditolak. Stok tidak berubah.";
    }

    // ========================================================
    // ADMIN MENYERAHKAN BARANG
    // Obat terhapus tidak boleh diserahkan untuk transaksi baru.
    // ========================================================

    else if (action === "serahkan") {
      if (t.status !== "disetujui") {
        fail("Hanya pengajuan yang sudah disetujui yang dapat diserahkan.");
      }

      if (m.is_deleted) {
        fail(
          "Obat sudah dihapus dari katalog. Penyerahan tidak dapat diproses.",
        );
      }

      if (t.type === "pinjam") {
        const [stockResult] = await conn.query(
          `UPDATE db_mtc_medicine
           SET stock = stock - ?,
               updated_at = NOW()
           WHERE id = ?
             AND is_deleted = FALSE
             AND stock >= ?`,
          [t.qty, m.id, t.qty],
        );

        if (!stockResult.affectedRows) {
          fail("Stok obat tidak mencukupi atau obat sudah dihapus.");
        }
      }

      await conn.query(
        `UPDATE db_mtc_transaction
         SET status = 'diserahkan',
             admin_note = ?
         WHERE id = ?`,
        [note, id],
      );

      message =
        t.type === "pinjam"
          ? "Barang berhasil diserahkan dan stok telah dikurangi."
          : "Pengambilan obat berhasil dikonfirmasi.";
    }

    // ========================================================
    // ADMIN MENGKONFIRMASI PENGEMBALIAN
    // Tetap diperbolehkan walaupun obat sudah dihapus.
    // ========================================================

    else if (action === "kembali") {
      if (t.type !== "pinjam" || t.status !== "diserahkan") {
        fail(
          "Hanya barang pinjaman yang sudah diserahkan yang dapat dikembalikan.",
        );
      }

      if (Number(t.return_requested) !== 1) {
        fail("Mahasiswa belum mengajukan pengembalian.");
      }

      const condition =
        req.body.return_condition === "rusak" ? "rusak" : "baik";

      if (condition === "baik" && !m.is_deleted) {
        await conn.query(
          `UPDATE db_mtc_medicine
           SET stock = stock + ?,
               updated_at = NOW()
           WHERE id = ?
             AND is_deleted = FALSE`,
          [t.qty, m.id],
        );
      }

      await conn.query(
        `UPDATE db_mtc_transaction
         SET status = 'dikembalikan',
             return_condition = ?,
             admin_note = ?
         WHERE id = ?`,
        [condition, note, id],
      );

      message =
        condition === "baik"
          ? m.is_deleted
            ? "Pengembalian dikonfirmasi. Obat sudah dihapus dari katalog sehingga stok tidak ditambahkan."
            : "Pengembalian dikonfirmasi. Stok obat telah bertambah."
          : "Pengembalian dicatat sebagai barang rusak. Stok tidak ditambahkan.";
    }

    // ========================================================
    // NOTIFIKASI KE MAHASISWA
    // ========================================================

    await notify(
      t.user_id,
      "Update pengajuan",
      `Pengajuan ${m.name}: ${message}`,
      conn,
    );

    await conn.commit();

    res.json({
      data: {
        message,
      },
    });
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// ============================================================
// ROUTE AKSI ADMIN
// ============================================================

router.patch(
  "/transactions/:id/status",
  requireRole("admin"),
  wrap((req, res) => processAdminTransactionAction(req, res)),
);

router.patch(
  "/transactions/:id/approve",
  requireRole("admin"),
  wrap((req, res) => processAdminTransactionAction(req, res, "setujui")),
);

router.patch(
  "/transactions/:id/reject",
  requireRole("admin"),
  wrap((req, res) => processAdminTransactionAction(req, res, "tolak")),
);

router.patch(
  "/transactions/:id/complete-return",
  requireRole("admin"),
  wrap((req, res) => processAdminTransactionAction(req, res, "kembali")),
);

module.exports = router;
