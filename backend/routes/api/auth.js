
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { OAuth2Client } = require("google-auth-library");

const db = require("../../db");
const { wrap, fail } = require("../../lib/util");
const { requireLogin } = require("../../middleware/auth");

// ======================================================
// GOOGLE OAUTH CLIENT
// ======================================================

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

// ======================================================
// KONFIGURASI DOMAIN EMAIL MAHASISWA
// ======================================================

const ALLOWED_EMAIL_DOMAIN = (
  process.env.ALLOWED_EMAIL_DOMAIN || "stu.pnj.ac.id"
)
  .trim()
  .toLowerCase()
  .replace(/^@/, "");

function isAllowedStudentEmail(email) {
  const normalizedEmail = (email || "").trim().toLowerCase();

  return normalizedEmail.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`);
}

// ======================================================
// FOLDER UPLOAD FOTO PROFIL
// ======================================================

const avatarDir = path.join(
  __dirname,
  "..",
  "..",
  "public",
  "uploads",
  "avatars"
);

fs.mkdirSync(avatarDir, { recursive: true });

// ======================================================
// KONFIGURASI MULTER
// ======================================================

const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, avatarDir);
    },

    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();

      const allowedExtensions = [
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
        ".gif"
      ];

      if (!allowedExtensions.includes(ext)) {
        return cb(new Error("Ekstensi foto tidak didukung."));
      }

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
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif"
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Format foto harus JPG, PNG, WEBP, atau GIF."));
    }
  },
});

// ======================================================
// HELPER VALIDASI EMAIL
// ======================================================

function isValidEmail(email) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

// ======================================================
// HELPER MEMBUAT DATA USER
// ======================================================

function createUserData(u) {
  return {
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
}

// ======================================================
// HELPER MEMBUAT JWT METIKCINE
// ======================================================

function createToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET belum dikonfigurasi.");
  }

  return jwt.sign(
    user,
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );
}

// ======================================================
// GET /api/v1/config
// ======================================================

router.get("/config", (req, res) => {
  res.json({
    data: {
      daily_quota: parseInt(process.env.DAILY_QUOTA, 10) || 3,
      max_loan_days: parseInt(process.env.MAX_LOAN_DAYS, 10) || 7,
      low_stock: parseInt(process.env.LOW_STOCK, 10) || 5,
      email_domain: ALLOWED_EMAIL_DOMAIN,
    },
  });
});

// ======================================================
// POST /api/v1/auth/login
// LOGIN MAHASISWA DAN ADMIN
// ======================================================

router.post(
  "/auth/login",
  wrap(async (req, res) => {
    const id = (req.body.identifier || "").trim().toLowerCase();
    const pw = req.body.password || "";

    if (!id || !pw) {
      fail(
        "Email/NIM dan kata sandi wajib diisi.",
        400,
        "VALIDATION_ERROR"
      );
    }

    const [rows] = await db.query(
      `SELECT *,
       (
         locked_until IS NOT NULL
         AND locked_until > NOW()
       ) AS is_locked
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
        const attempts = (u.failed_attempts || 0) + 1;

        if (attempts >= 5) {
          await db.query(
            `UPDATE db_mtc_users
             SET failed_attempts = 0,
                 locked_until = NOW() + INTERVAL '15 minutes'
             WHERE id = ?`,
            [u.id]
          );
        } else {
          await db.query(
            `UPDATE db_mtc_users
             SET failed_attempts = ?
             WHERE id = ?`,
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

    const user = createUserData(u);
    const token = createToken(user);

    res.json({
      data: {
        token,
        user,
      },
    });
  })
);

// ======================================================
// POST /api/v1/auth/google-login
// LOGIN GOOGLE KHUSUS MAHASISWA PNJ
// DOMAIN: @stu.pnj.ac.id
// ======================================================

router.post(
  "/auth/google-login",
  wrap(async (req, res) => {
    const credential = req.body?.credential;

    if (!credential) {
      fail(
        "Credential Google tidak ditemukan.",
        400,
        "GOOGLE_CREDENTIAL_REQUIRED"
      );
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      fail(
        "Konfigurasi Google Login belum tersedia di server.",
        500,
        "GOOGLE_CONFIG_ERROR"
      );
    }

    // VERIFIKASI TOKEN GOOGLE

    let ticket;

    try {
      ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
    } catch (error) {
      fail(
        "Verifikasi akun Google gagal. Silakan coba lagi.",
        401,
        "GOOGLE_VERIFICATION_FAILED"
      );
    }

    const googleUser = ticket.getPayload();

    if (
      !googleUser ||
      !googleUser.email ||
      googleUser.email_verified !== true
    ) {
      fail(
        "Email Google belum terverifikasi.",
        401,
        "GOOGLE_EMAIL_NOT_VERIFIED"
      );
    }

    // VALIDASI DOMAIN EMAIL @stu.pnj.ac.id

    const email = googleUser.email.trim().toLowerCase();

    if (!isAllowedStudentEmail(email)) {
      fail(
        "Login Google hanya diperbolehkan menggunakan email @stu.pnj.ac.id.",
        403,
        "EMAIL_DOMAIN_NOT_ALLOWED"
      );
    }

    // CARI AKUN MAHASISWA DI DATABASE

    const [rows] = await db.query(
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
       WHERE LOWER(email) = LOWER(?)
       LIMIT 1`,
      [email]
    );

    const u = rows[0];

    if (!u) {
      fail(
        "Akun mahasiswa belum terdaftar di MeTIKcine. Silakan daftar terlebih dahulu.",
        403,
        "STUDENT_ACCOUNT_NOT_FOUND"
      );
    }

    // PASTIKAN BUKAN AKUN ADMIN

    if (u.role !== "mahasiswa") {
      fail(
        "Login Google hanya diperbolehkan untuk mahasiswa.",
        403,
        "GOOGLE_LOGIN_STUDENT_ONLY"
      );
    }

    // BUAT JWT METIKCINE

    const user = createUserData(u);
    const token = createToken(user);

    res.json({
      data: {
        token,
        user,
      },
    });
  })
);

// ======================================================
// POST /api/v1/auth/register
// REGISTRASI MAHASISWA
// ======================================================

router.post(
  "/auth/register",
  wrap(async (req, res) => {
    const requestedRole = "mahasiswa";

    const f = {
      name: (req.body.name || "").trim(),
      email: (req.body.email || "").trim().toLowerCase(),
      nim: (req.body.nim || "").trim(),
      phone: (req.body.phone || "").trim(),
    };

    const pw = req.body.password || "";
    const errors = [];

    if (!f.name) {
      errors.push("Nama wajib diisi.");
    }

    if (!isValidEmail(f.email)) {
      errors.push("Format email tidak valid.");
    }

    if (!isAllowedStudentEmail(f.email)) {
      errors.push(
        `Gunakan email mahasiswa @${ALLOWED_EMAIL_DOMAIN}.`
      );
    }

    if (!/^\d{8,12}$/.test(f.nim)) {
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
      `SELECT id
       FROM db_mtc_users
       WHERE email = ? OR nim = ?`,
      [f.email, f.nim]
    );

    if (dup.length) {
      fail(
        "Email atau NIM sudah terdaftar.",
        409,
        "CONFLICT"
      );
    }

    const hash = await bcrypt.hash(pw, 10);

    await db.query(
      `INSERT INTO db_mtc_users
       (
         name,
         email,
         nim,
         phone,
         password_hash,
         role
       )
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
        message: "Akun mahasiswa berhasil dibuat. Silakan masuk.",
      },
    });
  })
);

// ======================================================
// GET /api/v1/auth/me
// MENGAMBIL PROFIL TERBARU PENGGUNA LOGIN
// ======================================================

router.get(
  "/auth/me",
  requireLogin,
  wrap(async (req, res) => {
    const [rows] = await db.query(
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

    const me = rows[0];

    if (!me) {
      fail(
        "Data pengguna tidak ditemukan.",
        404,
        "NOT_FOUND"
      );
    }

    res.json({
      data: me,
    });
  })
);

// ======================================================
// PUT /api/v1/auth/profile
// EDIT PROFIL PENGGUNA LOGIN
// ======================================================

router.put(
  "/auth/profile",
  requireLogin,
  avatarUpload.single("avatar"),
  wrap(async (req, res) => {
    const userId = req.user.id;

    const name = (req.body.name || "").trim();

    const email = (req.body.email || "")
      .trim()
      .toLowerCase();

    const phone = (req.body.phone || "").trim() || null;

    const job_title = (
      req.body.job_title ??
      req.body.jabatan ??
      ""
    ).trim() || null;

    const newClassName =
      req.body.class_name !== undefined
        ? (req.body.class_name || "").trim() || null
        : undefined;

    // VALIDASI NAMA

    if (!name) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }

      fail("Nama wajib diisi.");
    }

    // VALIDASI EMAIL

    if (!isValidEmail(email)) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }

      fail("Format email tidak valid.");
    }

    // VALIDASI NOMOR TELEPON

    if (
      phone &&
      !/^[0-9+\-\s]{8,20}$/.test(phone)
    ) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }

      fail("Format nomor telepon tidak valid.");
    }

    // AMBIL DATA AKUN MILIK PENGGUNA YANG LOGIN

    const [oldRows] = await db.query(
      `SELECT
         id,
         name,
         email,
         phone,
         class_name,
         job_title,
         avatar,
         role
       FROM db_mtc_users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );

    const oldUser = oldRows[0];

    if (!oldUser) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }

      fail(
        "Data pengguna tidak ditemukan.",
        404,
        "NOT_FOUND"
      );
    }

    // CEK EMAIL DUPLIKAT

    const [duplicateRows] = await db.query(
      `SELECT id
       FROM db_mtc_users
       WHERE LOWER(email) = LOWER(?)
         AND id <> ?
       LIMIT 1`,
      [email, userId]
    );

    if (duplicateRows.length > 0) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }

      fail(
        "Email sudah digunakan oleh akun lain.",
        409,
        "EMAIL_ALREADY_EXISTS"
      );
    }

    // TENTUKAN DATA PROFIL

    const avatarUrl = req.file
      ? `/uploads/avatars/${req.file.filename}`
      : oldUser.avatar || null;

    const className =
      newClassName !== undefined
        ? newClassName
        : oldUser.class_name || null;

    // UPDATE PROFIL

    try {
      await db.query(
        `UPDATE db_mtc_users
         SET
           name = ?,
           email = ?,
           phone = ?,
           class_name = ?,
           job_title = ?,
           avatar = ?,
           updated_at = NOW()
         WHERE id = ?`,
        [
          name,
          email,
          phone,
          className,
          job_title,
          avatarUrl,
          userId,
        ]
      );

    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      throw error;
    }

    // AMBIL DATA TERBARU DARI DATABASE

    const [updatedRows] = await db.query(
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
      [userId]
    );

    const updatedUser = updatedRows[0];

    if (!updatedUser) {
      fail(
        "Gagal mengambil data profil terbaru.",
        500,
        "PROFILE_UPDATE_ERROR"
      );
    }

    // HAPUS FOTO LAMA JIKA FOTO BARU BERHASIL DISIMPAN

    if (
      req.file &&
      oldUser.avatar &&
      oldUser.avatar.startsWith("/uploads/avatars/")
    ) {
      const oldFilename = path.basename(oldUser.avatar);

      const oldFilePath = path.join(
        avatarDir,
        oldFilename
      );

      if (
        fs.existsSync(oldFilePath) &&
        oldFilePath !== req.file.path
      ) {
        fs.unlinkSync(oldFilePath);
      }
    }

    // RESPONSE

    res.json({
      data: {
        message: "Profil berhasil diperbarui.",
        user: updatedUser,
      },
    });
  })
);

module.exports = router;
