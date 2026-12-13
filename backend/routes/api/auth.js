
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const db = require("../../db");
const { wrap, fail } = require("../../lib/util");
const { requireLogin } = require("../../middleware/auth");

// Folder penyimpanan foto profil.
// Folder ini berada di backend/public/uploads/avatars.
const avatarDir = path.join(
  __dirname,
  "..",
  "..",
  "public",
  "uploads",
  "avatars"
);

fs.mkdirSync(avatarDir, { recursive: true });

// Konfigurasi upload foto profil.
const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, avatarDir);
    },

    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();

      cb(
        null,
        `user-${req.user.id}-${Date.now()}${ext}`
      );
    },
  }),

  limits: {
    fileSize: 2 * 1024 * 1024,
  },

  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Format file foto tidak didukung."));
    }
  },
});

// GET /api/v1/config
router.get("/config", (req, res) => {
  res.json({
    data: {
      daily_quota: parseInt(process.env.DAILY_QUOTA, 10) || 3,
      max_loan_days: parseInt(process.env.MAX_LOAN_DAYS, 10) || 7,
      low_stock: parseInt(process.env.LOW_STOCK, 10) || 5,
      email_domain: process.env.ALLOWED_EMAIL_DOMAIN || null,
    },
  });
});

// POST /api/v1/auth/login
router.post(
  "/auth/login",
  wrap(async (req, res) => {
    const id = (req.body.identifier || "").trim().toLowerCase();
    const pw = req.body.password || "";

    const [rows] = await db.query(
      `SELECT *,
       (locked_until IS NOT NULL AND locked_until > NOW()) AS is_locked
       FROM db_mtc_users
       WHERE email = ? OR nim = ?
       LIMIT 1`,
      [id, id]
    );

    const u = rows[0];

    if (u && u.is_locked) {
      fail(
        "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.",
        423,
        "ACCOUNT_LOCKED"
      );
    }

    if (!u || !(await bcrypt.compare(pw, u.password_hash))) {
      if (u) {
        const attempts = u.failed_attempts + 1;

        if (attempts >= 5) {
          await db.query(
            `UPDATE db_mtc_users
             SET failed_attempts = 0,
                 locked_until = DATE_ADD(NOW(), INTERVAL 15 MINUTE)
             WHERE id = ?`,
            [u.id]
          );
        } else {
          await db.query(
            "UPDATE db_mtc_users SET failed_attempts = ? WHERE id = ?",
            [attempts, u.id]
          );
        }
      }

      fail(
        "Email/NIM atau kata sandi salah.",
        401,
        "INVALID_CREDENTIALS"
      );
    }

    await db.query(
      `UPDATE db_mtc_users
       SET failed_attempts = 0,
           locked_until = NULL
       WHERE id = ?`,
      [u.id]
    );

    const user = {
      id: u.id,
      name: u.name,
      email: u.email,
      nim: u.nim,
      phone: u.phone,
      class_name: u.class_name,
      job_title: u.job_title,
      avatar: u.avatar || null,
      role: u.role,
    };

    const token = jwt.sign(
      user,
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      data: {
        token,
        user,
      },
    });
  })
);

// POST /api/v1/auth/register
router.post(
  "/auth/register",
  wrap(async (req, res) => {
    const requestedRole =
      req.body.role === "admin" ? "admin" : "mahasiswa";

    const autoNim = String(
      Math.floor(1000000000 + Math.random() * 9000000000)
    );

    const f = {
      name: (req.body.name || "").trim(),
      email: (req.body.email || "").trim().toLowerCase(),

      nim:
        requestedRole === "admin" && !req.body.nim
          ? autoNim
          : (req.body.nim || "").trim(),

      phone: (req.body.phone || "").trim(),
    };

    const pw = req.body.password || "";
    const errors = [];

    if (!f.name) {
      errors.push("Nama wajib diisi.");
    }

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) {
      errors.push("Format email tidak valid.");
    }

    const dom = process.env.ALLOWED_EMAIL_DOMAIN;

    if (requestedRole === "admin") {
      if (!/@(mhsw\.)?pnj\.ac\.id$/.test(f.email)) {
        errors.push(
          "Admin wajib menggunakan email PNJ (@pnj.ac.id atau @mhsw.pnj.ac.id)."
        );
      }
    } else if (dom && !f.email.endsWith("@" + dom)) {
      errors.push(`Gunakan email kampus (@${dom}).`);
    }

    if (
      requestedRole !== "admin" &&
      !/^\d{8,12}$/.test(f.nim)
    ) {
      errors.push("NIM harus berupa angka 8 sampai 12 digit.");
    }

    if (
      f.phone &&
      !/^[0-9+\-\s]{8,20}$/.test(f.phone)
    ) {
      errors.push("Format nomor telepon tidak valid.");
    }

    if (pw.length < 8) {
      errors.push("Kata sandi minimal 8 karakter.");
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

    const [dup] = await db.query(
      "SELECT id FROM db_mtc_users WHERE email = ? OR nim = ?",
      [f.email, f.nim]
    );

    if (dup.length) {
      fail("Email atau NIM sudah terdaftar.", 409, "CONFLICT");
    }

    const hash = await bcrypt.hash(pw, 10);

    await db.query(
      `INSERT INTO db_mtc_users
       (name, email, nim, phone, password_hash, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        f.name,
        f.email,
        f.nim,
        f.phone || null,
        hash,
        requestedRole,
      ]
    );

    res.status(201).json({
      data: {
        message: `Akun ${requestedRole} berhasil dibuat. Silakan masuk.`,
      },
    });
  })
);

// GET /api/v1/auth/me
router.get(
  "/auth/me",
  requireLogin,
  wrap(async (req, res) => {
    const [[me]] = await db.query(
      `SELECT
        id,
        name,
        email,
        nim,
        phone,
        class_name,
        job_title,
        avatar,
        role
       FROM db_mtc_users
       WHERE id = ?`,
      [req.user.id]
    );

    res.json({
      data: me,
    });
  })
);

// PUT /api/v1/auth/profile
router.put(
  "/auth/profile",
  requireLogin,
  avatarUpload.single("avatar"),
  wrap(async (req, res) => {
    const name = (req.body.name || "").trim();

    const phone =
      (req.body.phone || "").trim() || null;

    const class_name =
      (req.body.class_name || "").trim() || null;

    const job_title =
      (req.body.job_title ?? req.body.jabatan ?? "").trim() || null;

    if (!name) {
      fail("Nama wajib diisi.");
    }

    // Ambil foto lama terlebih dahulu.
    const [[oldUser]] = await db.query(
      "SELECT avatar FROM db_mtc_users WHERE id = ?",
      [req.user.id]
    );

    if (!oldUser) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }

      fail("Data pengguna tidak ditemukan.", 404, "NOT_FOUND");
    }

    // Jika ada foto baru, gunakan alamat foto baru.
    // Jika tidak ada, pertahankan foto lama.
    const avatarUrl = req.file
      ? `/uploads/avatars/${req.file.filename}`
      : oldUser.avatar || null;

    await db.query(
      `UPDATE db_mtc_users
       SET name = ?,
           phone = ?,
           class_name = ?,
           job_title = ?,
           avatar = ?
       WHERE id = ?`,
      [
        name,
        phone,
        class_name,
        job_title,
        avatarUrl,
        req.user.id,
      ]
    );

    // Ambil data terbaru setelah berhasil diperbarui.
    const [[updatedUser]] = await db.query(
      `SELECT
        id,
        name,
        email,
        nim,
        phone,
        class_name,
        job_title,
        avatar,
        role
       FROM db_mtc_users
       WHERE id = ?`,
      [req.user.id]
    );

    // Hapus foto lama setelah foto baru berhasil disimpan.
    if (
      req.file &&
      oldUser.avatar &&
      oldUser.avatar.startsWith("/uploads/avatars/")
    ) {
      const oldFilename = path.basename(oldUser.avatar);
      const oldFilePath = path.join(avatarDir, oldFilename);

      if (
        fs.existsSync(oldFilePath) &&
        oldFilePath !== req.file.path
      ) {
        fs.unlinkSync(oldFilePath);
      }
    }

    res.json({
      data: {
        message: "Profil berhasil diperbarui.",
        user: updatedUser,
      },
    });
  })
);

module.exports = router;
