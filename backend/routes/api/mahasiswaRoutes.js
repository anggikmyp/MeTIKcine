const express = require("express");
const router = express.Router();

const { requireLogin: authMiddleware } = require("../../middleware/auth");
const { loginRateLimiter } = require("../../middleware/mahasiswa/rateLimiter");
const {
  validateRegister,
  validateLogin,
  validatePengambilan,
  validatePeminjaman,
  validateDonasi,
} = require("../../middleware/mahasiswa/validateMahasiswa");
const { uploadImage } = require("../../lib/upload");

const authController = require("../../controllers/mahasiswa/authMahasiswaController");
const katalogController = require("../../controllers/mahasiswa/katalogController");
const transaksiController = require("../../controllers/mahasiswa/transaksiMahasiswaController");
const donasiController = require("../../controllers/mahasiswa/donasiMahasiswaController");
const riwayatController = require("../../controllers/mahasiswa/riwayatMahasiswaController");

router.post("/auth/register", validateRegister, authController.register);
router.post("/auth/login", loginRateLimiter, validateLogin, authController.login);
router.get("/auth/verify/:token", authController.verifyEmail);
router.post("/auth/forgot-password", authController.forgotPassword);
router.post("/auth/reset-password", authController.resetPassword);
router.post("/auth/logout", authMiddleware, authController.logout);
router.get("/profil", authMiddleware, authController.getProfil);

router.get("/obat", authMiddleware, katalogController.getDaftarObat);
router.get("/obat/:id", authMiddleware, katalogController.getDetailObat);

router.post("/pengambilan", authMiddleware, validatePengambilan, transaksiController.ajukanPengambilan);
router.post("/peminjaman", authMiddleware, validatePeminjaman, transaksiController.ajukanPeminjaman);
router.patch("/transaksi/:id/cancel", authMiddleware, transaksiController.batalkanTransaksi);
router.patch("/peminjaman/:id/kembalikan", authMiddleware, transaksiController.ajukanPengembalian);

router.post("/donasi", authMiddleware, uploadImage, validateDonasi, donasiController.ajukanDonasi);

router.get("/riwayat", authMiddleware, riwayatController.getRiwayatMahasiswa);
router.get("/riwayat/:id", authMiddleware, riwayatController.getDetailRiwayat);

module.exports = router;