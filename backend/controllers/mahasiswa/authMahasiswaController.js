const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");

const JWT_SECRET = process.env.JWT_SECRET || "metikcine_secret_key";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";

/**
 * 1. Registrasi Akun Mahasiswa Baru (Bagian 4.1.2, REQ 4.1.2, & REQ 4.1.3)
 * POST /api/mahasiswa/auth/register
 */
async function register(req, res) {
  try {
    const { nama, email, nim, no_hp, password } = req.body;

    // Cek apakah email atau NIM sudah terdaftar (REQ 4.1.3)
    const [existingUsers] = await db.query(
      "SELECT id, email, nim FROM db_mtc_users WHERE email = ? OR nim = ? LIMIT 1",
      [email, nim]
    );

    if (existingUsers.length > 0) {
      const duplicateField =
        existingUsers[0].email === email ? "Email PNJ" : "NIM";
      return res.status(409).json({
        status: "error",
        message: `${duplicateField} sudah terdaftar sebelumnya. Silakan masuk atau gunakan fitur Lupa Kata Sandi.`,
      });
    }

    // Hash kata sandi sebelum disimpan ke database
    const hashedPassword = await bcrypt.hash(password, 10);

    // Buat token verifikasi email (REQ 4.1.2)
    const verificationToken = crypto.randomBytes(32).toString("hex");

    // Simpan ke tabel db_mtc_users dengan status belum terverifikasi (is_verified = 0)
    const [result] = await db.query(
      `INSERT INTO db_mtc_users 
        (nama, nim, email, no_hp, password, role, is_verified, verification_token) 
       VALUES (?, ?, ?, ?, ?, 'mahasiswa', 0, ?)`,
      [nama, nim, email, no_hp, hashedPassword, verificationToken]
    );

    // Catatan: Integrasikan Nodemailer di sini jika SMTP sudah dikonfigurasi di .env.
    // Untuk kebutuhan testing pengembangan, URL verifikasi dicetak di console server.
    const verifyUrl = `${req.protocol}://${req.get("host")}/api/mahasiswa/auth/verify/${verificationToken}`;
    console.log(`[VERIFIKASI EMAIL] Kirim ke ${email}: ${verifyUrl}`);

    return res.status(201).json({
      status: "success",
      message:
        "Pendaftaran berhasil. Silakan verifikasi akun melalui tautan yang dikirim ke email PNJ Anda sebelum login.",
      data: {
        id: result.insertId,
        nama,
        nim,
        email,
        // Hapus properti verification_token ini saat sudah masuk tahap produksi (production)
        verification_token: verificationToken,
      },
    });
  } catch (error) {
    console.error("Error register mahasiswa:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat memproses pendaftaran.",
    });
  }
}

/**
 * 2. Verifikasi Akun via Token Email (REQ 4.1.2)
 * GET /api/mahasiswa/auth/verify/:token
 */
async function verifyEmail(req, res) {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({
        status: "error",
        message: "Token verifikasi tidak ditemukan.",
      });
    }

    const [users] = await db.query(
      "SELECT id, is_verified FROM db_mtc_users WHERE verification_token = ? LIMIT 1",
      [token]
    );

    if (users.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "Token verifikasi tidak valid atau akun sudah diverifikasi.",
      });
    }

    await db.query(
      "UPDATE db_mtc_users SET is_verified = 1, verification_token = NULL WHERE id = ?",
      [users[0].id]
    );

    return res.status(200).json({
      status: "success",
      message: "Akun berhasil diverifikasi. Silakan login menggunakan email PNJ/NIM dan kata sandi Anda.",
    });
  } catch (error) {
    console.error("Error verifyEmail mahasiswa:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat memverifikasi akun.",
    });
  }
}

/**
 * 3. Login Mahasiswa (Bagian 4.1.2, REQ 4.1.2, & Bagian 5.1.3)
 * POST /api/mahasiswa/auth/login
 */
async function login(req, res) {
  try {
    const identifier = (req.body.email || req.body.nim || "").toString().trim();
    const { password } = req.body;

    // Cari pengguna berdasarkan email atau NIM
    const [users] = await db.query(
      "SELECT id, nama, nim, email, no_hp, password, role, is_verified FROM db_mtc_users WHERE email = ? OR nim = ? LIMIT 1",
      [identifier.toLowerCase(), identifier]
    );

    // Status 401 akan otomatis dihitung sebagai percobaan gagal oleh loginRateLimiter
    if (users.length === 0) {
      return res.status(401).json({
        status: "error",
        message: "Email/NIM atau kata sandi yang Anda masukkan salah.",
      });
    }

    const user = users[0];

    // Verifikasi kecocokan kata sandi
    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        status: "error",
        message: "Email/NIM atau kata sandi yang Anda masukkan salah.",
      });
    }

    // Tolak akses jika akun belum diverifikasi (REQ 4.1.2)
    if (!user.is_verified) {
      return res.status(403).json({
        status: "error",
        message:
          "Akun Anda belum terverifikasi. Silakan periksa email PNJ Anda untuk mengaktifkan akun terlebih dahulu.",
      });
    }

    // Pastikan peran sesuai (role-based access)
    if (user.role !== "mahasiswa") {
      return res.status(403).json({
        status: "error",
        message: "Akses ditolak. Akun ini tidak terdaftar sebagai Mahasiswa TIK.",
      });
    }

    // Buat JWT token sesi
    const token = jwt.sign(
      {
        id: user.id,
        nim: user.nim,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      status: "success",
      message: "Login berhasil.",
      token,
      data: {
        id: user.id,
        nama: user.nama,
        nim: user.nim,
        email: user.email,
        no_hp: user.no_hp,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error login mahasiswa:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat proses login.",
    });
  }
}

/**
 * 4. Permintaan Reset Kata Sandi / Lupa Kata Sandi (REQ 4.1.4)
 * POST /api/mahasiswa/auth/forgot-password
 */
async function forgotPassword(req, res) {
  try {
    const email = (req.body.email || "").toString().trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        status: "error",
        message: "Email PNJ wajib diisi untuk mengatur ulang kata sandi.",
      });
    }

    const [users] = await db.query(
      "SELECT id, email FROM db_mtc_users WHERE email = ? AND role = 'mahasiswa' LIMIT 1",
      [email]
    );

    if (users.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Email mahasiswa tidak ditemukan dalam sistem.",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // Berlaku 1 jam

    await db.query(
      "UPDATE db_mtc_users SET reset_token = ?, reset_token_expires = ? WHERE id = ?",
      [resetToken, resetExpires, users[0].id]
    );

    console.log(`[RESET PASSWORD] Token untuk ${email}: ${resetToken}`);

    return res.status(200).json({
      status: "success",
      message:
        "Instruksi dan token pengaturan ulang kata sandi telah dikirim ke email PNJ Anda.",
      // Hapus properti reset_token ini saat sudah terhubung ke layanan email produksi
      reset_token: resetToken,
    });
  } catch (error) {
    console.error("Error forgotPassword mahasiswa:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat memproses permintaan reset kata sandi.",
    });
  }
}

/**
 * 5. Simpan Kata Sandi Baru (REQ 4.1.1 & REQ 4.1.4)
 * POST /api/mahasiswa/auth/reset-password
 */
async function resetPassword(req, res) {
  try {
    const token = (req.body.token || "").toString().trim();
    const newPassword = (req.body.password || req.body.new_password || "").toString();

    if (!token) {
      return res.status(400).json({
        status: "error",
        message: "Token reset kata sandi wajib diisi.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        status: "error",
        message: "Kata sandi baru wajib minimal 8 karakter.",
      });
    }

    const [users] = await db.query(
      "SELECT id FROM db_mtc_users WHERE reset_token = ? AND reset_token_expires > NOW() LIMIT 1",
      [token]
    );

    if (users.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "Token reset kata sandi tidak valid atau sudah kedaluwarsa.",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db.query(
      "UPDATE db_mtc_users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?",
      [hashedPassword, users[0].id]
    );

    return res.status(200).json({
      status: "success",
      message: "Kata sandi berhasil diperbarui. Silakan login kembali.",
    });
  } catch (error) {
    console.error("Error resetPassword mahasiswa:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat menyimpan kata sandi baru.",
    });
  }
}

/**
 * 6. Logout Mahasiswa (Bagian 5.1.3 poin 8 & Storyboard Profil)
 * POST /api/mahasiswa/auth/logout
 */
async function logout(req, res) {
  // Jika memakai cookie untuk menyimpan token, bersihkan cookie sesi
  if (typeof res.clearCookie === "function") {
    res.clearCookie("token");
  }

  return res.status(200).json({
    status: "success",
    message: "Logout berhasil. Sesi Anda telah diakhiri.",
  });
}

/**
 * 7. Ambil Data Profil Mahasiswa yang Sedang Login (Storyboard Halaman Profil)
 * GET /api/mahasiswa/profil
 */
async function getProfil(req, res) {
  try {
    const userId = req.user.id;

    const [users] = await db.query(
      "SELECT id, nama, nim, email, no_hp, role, is_verified, created_at FROM db_mtc_users WHERE id = ? LIMIT 1",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Data profil mahasiswa tidak ditemukan.",
      });
    }

    return res.status(200).json({
      status: "success",
      data: users[0],
    });
  } catch (error) {
    console.error("Error getProfil mahasiswa:", error);
    return res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server saat mengambil data profil.",
    });
  }
}

module.exports = {
  register,
  verifyEmail,
  login,
  forgotPassword,
  resetPassword,
  logout,
  getProfil,
};