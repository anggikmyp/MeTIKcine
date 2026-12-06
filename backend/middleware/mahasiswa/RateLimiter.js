const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 menit

// Menyimpan catatan percobaan login gagal di memori:
// Map<string, { count: number, firstAttempt: number, blockedUntil: number | null }>
const loginAttempts = new Map();

// Pembersihan otomatis setiap 5 menit agar data kedaluwarsa tidak menumpuk di memori
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of loginAttempts.entries()) {
    const isWindowExpired = now - record.firstAttempt > WINDOW_MS;
    const isBlockExpired = !record.blockedUntil || now > record.blockedUntil;

    if (isWindowExpired && isBlockExpired) {
      loginAttempts.delete(key);
    }
  }
}, 5 * 60 * 1000).unref();

/**
 * Membuat kunci unik dari kombinasi IP dan email/NIM mahasiswa.
 * Tujuannya agar jika banyak mahasiswa memakai Wi-Fi kampus (IP publik sama),
 * salah ketik password satu mahasiswa tidak memblokir mahasiswa lainnya.
 */
function getClientKey(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = forwarded
    ? forwarded.split(",")[0].trim()
    : req.socket?.remoteAddress || req.ip || "unknown-ip";

  const identifier = (req.body?.email || req.body?.nim || "")
    .toString()
    .trim()
    .toLowerCase();

  return identifier ? `${ip}:${identifier}` : ip;
}

/**
 * Middleware pembatas percobaan login gagal (maksimal 5x dalam 15 menit)
 */
function loginRateLimiter(req, res, next) {
  const key = getClientKey(req);
  const now = Date.now();
  let record = loginAttempts.get(key);

  // 1. Tolak permintaan jika akun/IP sedang dalam masa blokir 15 menit
  if (record && record.blockedUntil && now < record.blockedUntil) {
    const remainingSeconds = Math.ceil((record.blockedUntil - now) / 1000);
    const remainingMinutes = Math.ceil(remainingSeconds / 60);

    res.setHeader("Retry-After", remainingSeconds);
    return res.status(429).json({
      status: "error",
      message: `Terlalu banyak percobaan login yang gagal (maksimal ${MAX_ATTEMPTS} kali). Silakan coba lagi dalam ${remainingMinutes} menit atau gunakan fitur Lupa Kata Sandi.`,
      retry_after_seconds: remainingSeconds,
    });
  }

  // 2. Reset hitungan jika jendela waktu 15 menit sudah terlewati tanpa mencapai batas blokir
  if (record && now - record.firstAttempt > WINDOW_MS) {
    loginAttempts.delete(key);
    record = null;
  }

  // 3. Evaluasi hasil login setelah controller selesai mengirim status HTTP
  res.on("finish", () => {
    // Jika login sukses (2xx), hapus riwayat gagal
    if (res.statusCode >= 200 && res.statusCode < 300) {
      loginAttempts.delete(key);
      return;
    }

    // Hitung hanya jika login gagal karena kredensial/validasi (400, 401, 403)
    if (
      res.statusCode === 400 ||
      res.statusCode === 401 ||
      res.statusCode === 403
    ) {
      const current = loginAttempts.get(key) || {
        count: 0,
        firstAttempt: Date.now(),
        blockedUntil: null,
      };

      current.count += 1;

      if (current.count >= MAX_ATTEMPTS) {
        current.blockedUntil = Date.now() + WINDOW_MS;
      }

      loginAttempts.set(key, current);
    }
  });

  return next();
}

module.exports = {
  loginRateLimiter,
};