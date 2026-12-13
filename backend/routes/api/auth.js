
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const { OAuth2Client } = require("google-auth-library");

const db = require("../../db");
const { wrap, fail } = require("../../lib/util");
const { requireLogin } = require("../../middleware/auth");

const { uploadToStorage, removeStorageFile } = require("../../lib/upload");

// ======================================================
// GOOGLE OAUTH CLIENT
// ======================================================

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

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
// KONFIGURASI UPLOAD FOTO PROFIL
// ======================================================

const avatarUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 2 * 1024 * 1024,
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    cb(new Error("Format foto harus JPG, PNG, WEBP, atau GIF."));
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

  return jwt.sign(user, process.env.JWT_SECRET, {
    expiresIn: "8h",
  });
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
      fail("Email/NIM dan kata sandi wajib diisi.", 400, "VALIDATION_ERROR");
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
      [id, id],
    );

    const u = rows[0];

    if (u && u.is_locked) {
      fail(
        "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.",
        423,
        "ACCOUNT_LOCKED",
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
            [u.id],
          );
        } else {
          await db.query(
            `UPDATE db_mtc_users
             SET failed_attempts = ?
             WHERE id = ?`,
            [attempts, u.id],
          );
        }
      }

      fail("Email/NIM atau kata sandi salah.", 401, "INVALID_CREDENTIALS");
    }

    await db.query(
      `UPDATE db_mtc_users
       SET failed_attempts = 0,
           locked_until = NULL
       WHERE id = ?`,
      [u.id],
    );

    const user = createUserData(u);
    const token = createToken(user);

    res.json({
      data: {
        token,
        user,
      },
    });
  }),
);

// ======================================================
// POST /api/v1/auth/google-login
// LOGIN GOOGLE KHUSUS MAHASISWA PNJ
// ======================================================

router.post(
  "/auth/google-login",
  wrap(async (req, res) => {
    const credential = req.body?.credential;

    if (!credential) {
      fail(
        "Credential Google tidak ditemukan.",
        400,
        "GOOGLE_CREDENTIAL_REQUIRED",
      );
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      fail(
        "Konfigurasi Google Login belum tersedia di server.",
        500,
        "GOOGLE_CONFIG_ERROR",
      );
    }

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
        "GOOGLE_VERIFICATION_FAILED",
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
        "GOOGLE_EMAIL_NOT_VERIFIED",
      );
    }

    const email = googleUser.email.trim().toLowerCase();

    console.log("[GOOGLE LOGIN DEBUG]", {
      email: googleUser.email,
      email_verified: googleUser.email_verified,
      allowed_domain: ALLOWED_EMAIL_DOMAIN,
    });

    if (!isAllowedStudentEmail(email)) {
      fail(
        `Login Google hanya diperbolehkan menggunakan email @${ALLOWED_EMAIL_DOMAIN}.`,
        403,
        "EMAIL_DOMAIN_NOT_ALLOWED",
      );
    }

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
      [email],
    );

    const u = rows[0];

    if (!u) {
      fail(
        "Akun mahasiswa belum terdaftar di MeTIKcine. Silakan daftar terlebih dahulu.",
        403,
        "STUDENT_ACCOUNT_NOT_FOUND",
      );
    }

    if (u.role !== "mahasiswa") {
      fail(
        "Login Google hanya diperbolehkan untuk mahasiswa.",
        403,
        "GOOGLE_LOGIN_STUDENT_ONLY",
      );
    }

    const user = createUserData(u);
    const token = createToken(user);

    res.json({
      data: {
        token,
        user,
      },
    });
  }),
);

// ======================================================
// POST /api/v1/auth/google-register
// REGISTRASI MAHASISWA MENGGUNAKAN GOOGLE
// ======================================================

router.post(
  "/auth/google-register",
  wrap(async (req, res) => {
    const credential = req.body?.credential;
    const nim = String(req.body?.nim || "").trim();
    const phone = String(req.body?.phone || "").trim();

    if (!credential) {
      fail(
        "Credential Google tidak ditemukan.",
        400,
        "GOOGLE_CREDENTIAL_REQUIRED",
      );
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      fail(
        "Konfigurasi Google belum tersedia di server.",
        500,
        "GOOGLE_CONFIG_ERROR",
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
        "GOOGLE_VERIFICATION_FAILED",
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
        "GOOGLE_EMAIL_NOT_VERIFIED",
      );
    }

    const email = String(googleUser.email).trim().toLowerCase();
    const name = String(googleUser.name || "").trim();

    // VALIDASI DOMAIN EMAIL
    if (!isAllowedStudentEmail(email)) {
      fail(
        `Registrasi hanya diperbolehkan menggunakan email @${ALLOWED_EMAIL_DOMAIN}.`,
        403,
        "EMAIL_DOMAIN_NOT_ALLOWED",
      );
    }

    // VALIDASI NAMA
    if (!name) {
      fail(
        "Nama akun Google tidak ditemukan.",
        400,
        "GOOGLE_NAME_REQUIRED",
      );
    }

    // VALIDASI NIM
    if (!/^\d{8,12}$/.test(nim)) {
      fail(
        "NIM harus berupa angka 8 sampai 12 digit.",
        400,
        "INVALID_NIM",
      );
    }

    // VALIDASI NOMOR TELEPON
    if (phone && !/^[0-9+\-\s]{8,20}$/.test(phone)) {
      fail(
        "Format nomor telepon tidak valid.",
        400,
        "INVALID_PHONE",
      );
    }

    // CEK EMAIL ATAU NIM DUPLIKAT
    const [duplicateRows] = await db.query(
      `SELECT id, email, nim
       FROM db_mtc_users
       WHERE LOWER(email) = LOWER(?) OR nim = ?
       LIMIT 1`,
      [email, nim],
    );

    if (duplicateRows.length > 0) {
      const existing = duplicateRows[0];

      if (
        String(existing.email || "").trim().toLowerCase() === email
      ) {
        fail(
          "Email ini sudah terdaftar. Silakan login menggunakan akun tersebut.",
          409,
          "EMAIL_ALREADY_EXISTS",
        );
      }

      fail(
        "NIM ini sudah terdaftar. Silakan hubungi admin jika membutuhkan bantuan.",
        409,
        "NIM_ALREADY_EXISTS",
      );
    }

    // BUAT PASSWORD ACAK
    const randomPassword = crypto.randomBytes(32).toString("hex");
    const passwordHash = await bcrypt.hash(randomPassword, 10);

    // SIMPAN AKUN BARU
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
        name,
        email,
        nim,
        phone || null,
        passwordHash,
        "mahasiswa",
      ],
    );

    // AMBIL DATA USER BARU
    const [newUserRows] = await db.query(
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
      [email],
    );

    const newUser = newUserRows[0];

    if (!newUser) {
      fail(
        "Akun berhasil dibuat tetapi data pengguna gagal diambil.",
        500,
        "USER_CREATION_ERROR",
      );
    }

    // BUAT TOKEN LOGIN OTOMATIS
    const user = createUserData(newUser);
    const token = createToken(user);

    res.status(201).json({
      data: {
        message: "Registrasi Google berhasil.",
        token,
        user,
      },
    });
  }),
);

// ======================================================
// POST /api/v1/auth/register
// REGISTRASI MAHASISWA MANUAL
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
      errors.push(`Gunakan email mahasiswa @${ALLOWED_EMAIL_DOMAIN}.`);
    }

    if (!/^\d{8,12}$/.test(f.nim)) {
      errors.push("NIM harus berupa angka 8 sampai 12 digit.");
    }

    if (f.phone && !/^[0-9+\-\s]{8,20}$/.test(f.phone)) {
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
      [f.email, f.nim],
    );

    if (dup.length) {
      fail("Email atau NIM sudah terdaftar.", 409, "CONFLICT");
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
      [f.name, f.email, f.nim, f.phone || null, hash, requestedRole],
    );

    res.status(201).json({
      data: {
        message: "Akun mahasiswa berhasil dibuat. Silakan masuk.",
      },
    });
  }),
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
      [req.user.id],
    );

    const me = rows[0];

    if (!me) {
      fail("Data pengguna tidak ditemukan.", 404, "NOT_FOUND");
    }

    res.json({
      data: me,
    });
  }),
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
    const email = (req.body.email || "").trim().toLowerCase();
    const phone = (req.body.phone || "").trim() || null;

    const job_title =
      (req.body.job_title ?? req.body.jabatan ?? "").trim() || null;

    const newClassName =
      req.body.class_name !== undefined
        ? (req.body.class_name || "").trim() || null
        : undefined;

    // VALIDASI NAMA
    if (!name) {
      fail("Nama wajib diisi.");
    }

    // VALIDASI EMAIL
    if (!isValidEmail(email)) {
      fail("Format email tidak valid.", 400, "VALIDATION_ERROR");
    }

    if (!isAllowedStudentEmail(email)) {
      fail(
        `Gunakan email mahasiswa @${ALLOWED_EMAIL_DOMAIN}.`,
        400,
        "EMAIL_DOMAIN_NOT_ALLOWED",
      );
    }

    // VALIDASI NOMOR TELEPON
    if (phone && !/^[0-9+\-\s]{8,20}$/.test(phone)) {
      fail("Format nomor telepon tidak valid.");
    }

    // AMBIL DATA AKUN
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
      [userId],
    );

    const oldUser = oldRows[0];

    if (!oldUser) {
      fail("Data pengguna tidak ditemukan.", 404, "NOT_FOUND");
    }

    // CEK EMAIL DUPLIKAT
    const [duplicateRows] = await db.query(
      `SELECT id
       FROM db_mtc_users
       WHERE LOWER(email) = LOWER(?)
         AND id <> ?
       LIMIT 1`,
      [email, userId],
    );

    if (duplicateRows.length > 0) {
      fail(
        "Email sudah digunakan oleh akun lain.",
        409,
        "EMAIL_ALREADY_EXISTS",
      );
    }

    // TENTUKAN DATA PROFIL
    const className =
      newClassName !== undefined
        ? newClassName
        : oldUser.class_name || null;

    let uploadedAvatar = null;
    let databaseUpdated = false;

    try {
      // UPLOAD FOTO BARU
      if (req.file) {
        uploadedAvatar = await uploadToStorage(req.file, "avatars");
      }

      const avatarUrl = uploadedAvatar?.url || oldUser.avatar || null;

      // UPDATE DATABASE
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
        [name, email, phone, className, job_title, avatarUrl, userId],
      );

      databaseUpdated = true;
    } catch (error) {
      if (!databaseUpdated && uploadedAvatar?.path) {
        await removeStorageFile(uploadedAvatar.path);
      }

      throw error;
    }

    // AMBIL DATA TERBARU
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
      [userId],
    );

    const updatedUser = updatedRows[0];

    if (!updatedUser) {
      fail(
        "Gagal mengambil data profil terbaru.",
        500,
        "PROFILE_UPDATE_ERROR",
      );
    }

    // HAPUS FOTO LAMA JIKA FOTO BARU BERHASIL DISIMPAN
    if (uploadedAvatar && oldUser.avatar) {
      await removeStorageFile(oldUser.avatar);
    }

    // RESPONSE
    res.json({
      data: {
        message: "Profil berhasil diperbarui.",
        user: updatedUser,
      },
    });
  }),
);

module.exports = router;
