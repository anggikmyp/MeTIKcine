const express = require("express");
const router = express.Router();

// 1. Import Middleware (naik 2 folder ke backend/, lalu masuk ke middleware/)
const authMiddleware = require("../../middleware/auth");
const { loginRateLimiter } = require("../../middleware/mahasiswa/rateLimiter");
const {
  validateRegister,
  validateLogin,
  validatePengambilan,
  validatePeminjaman,
  validateDonasi,
} = require("../../middleware/mahasiswa/validateMahasiswa");
const upload = require("../../lib/upload");

// 2. Import Controller Mahasiswa (naik 2 folder ke backend/, lalu masuk ke controllers/mahasiswa/)
const authController = require("../../controllers/mahasiswa/authMahasiswaController");
const katalogController = require("../../controllers/mahasiswa/katalogController");
const transaksiController = require("../../controllers/mahasiswa/transaksiMahasiswaController");
const donasiController = require("../../controllers/mahasiswa/donasiMahasiswaController");
const riwayatController = require("../../controllers/mahasiswa/riwayatMahasiswaController");

// ==========================================
// A. ROUTE AUTENTIKASI & PROFIL (Bagian 4.1)
// ==========================================
router.post("/auth/register", validateRegister, authController.register);
router.post("/auth/login", loginRateLimiter, validateLogin, authController.login);
router.get("/auth/verify/:token", authController.verifyEmail);
router.post("/auth/forgot-password", authController.forgotPassword);
router.post("/auth/reset-password", authController.resetPassword);
router.post("/auth/logout", authMiddleware, authController.logout);
router.get("/profil", authMiddleware, authController.getProfil);

// ==========================================
// B. ROUTE KATALOG OBAT (Bagian 4.2)
// ==========================================
router.get("/obat", authMiddleware, katalogController.getDaftarObat);
router.get("/obat/:id", authMiddleware, katalogController.getDetailObat);

// ==========================================
// C. ROUTE PENGAMBILAN & PEMINJAMAN (Bagian 4.3 & 4.4)
// ==========================================
router.post("/pengambilan", authMiddleware, validatePengambilan, transaksiController.ajukanPengambilan);
router.post("/peminjaman", authMiddleware, validatePeminjaman, transaksiController.ajukanPeminjaman);
router.patch("/transaksi/:id/cancel", authMiddleware, transaksiController.batalkanTransaksi);
router.patch("/peminjaman/:id/kembalikan", authMiddleware, transaksiController.ajukanPengembalian);

// ==========================================
// D. ROUTE DONASI OBAT (Bagian 4.5)
// ==========================================
router.post("/donasi", authMiddleware, upload.single("foto_obat"), validateDonasi, donasiController.ajukanDonasi);

// ==========================================
// E. ROUTE RIWAYAT TRANSAKSI (Bagian 4.7)
// ==========================================
router.get("/riwayat", authMiddleware, riwayatController.getRiwayatMahasiswa);
router.get("/riwayat/:id", authMiddleware, riwayatController.getDetailRiwayat);

module.exports = router;