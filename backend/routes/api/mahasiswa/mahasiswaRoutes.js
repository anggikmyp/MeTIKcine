const express = require("express");
const router = express.Router();
const { loginRateLimiter } = require("../middleware/rateLimiter");
const authController = require("../controllers/authMahasiswaController");

// Rate limiter hanya dipasang di endpoint login
router.post("/auth/login", loginRateLimiter, authController.login);

module.exports = router;