const jwt = require("jsonwebtoken");

function requireLogin(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Silakan login terlebih dahulu.",
      },
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Token tidak valid atau sudah kedaluwarsa.",
      },
    });
  }
}

// Otomatis memastikan login dulu (isi req.user dari token), baru cek role.
// Sebelumnya requireRole berdiri sendiri sehingga req.user selalu kosong -> 401 terus.
function requireRole(...allowedRoles) {
  const checkRole = (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: { code: "FORBIDDEN", message: "Akses ditolak." },
      });
    }
    next();
  };
  return [requireLogin, checkRole];
}

module.exports = {
  requireLogin,
  requireRole
};