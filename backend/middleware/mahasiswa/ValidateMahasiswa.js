// Konstanta aturan bisnis (dapat disesuaikan dengan hasil final Lampiran C / TBD di SRS)
const ALLOWED_EMAIL_DOMAIN = "@mhsw.pnj.ac.id";
const MIN_PASSWORD_LENGTH = 8; // REQ 4.1.1
const MAX_DAILY_TAKE_QTY = 3; // TBD No. 2: Batas maksimal item pengambilan obat per hari
const MAX_LOAN_DAYS = 7; // TBD No. 4: Batas maksimal durasi peminjaman (hari)
const VALID_DONATION_CONDITIONS = ["baru", "sisa"]; // Bagian 4.5.2

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NIM_REGEX = /^\d{10}$/; // Format NIM 10 digit PNJ (contoh: 2507431049)
const PHONE_REGEX = /^(\+62|62|0)8[1-9][0-9]{6,10}$/;

/**
 * Helper standar untuk mengirim respons error validasi (HTTP 400)
 */
function sendValidationError(res, errors) {
  return res.status(400).json({
    status: "error",
    message: errors[0] || "Data yang dikirim tidak valid. Periksa kembali formulir Anda.",
    errors,
  });
}

/**
 * Helper pengecekan string tanggal valid & konversi ke awal hari (00:00:00)
 */
function parseDateOnly(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
}

function getTodayStart() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

/**
 * 1. Validasi Registrasi Mahasiswa (Bagian 2.5, 4.1.2, & REQ 4.1.1)
 */
function validateRegister(req, res, next) {
  const errors = [];
  const body = req.body || {};

  const nama = (body.nama || "").toString().trim();
  const email = (body.email || "").toString().trim().toLowerCase();
  const nim = (body.nim || "").toString().trim();
  const noHp = (body.no_hp || body.nomor_telepon || "").toString().trim();
  const password = (body.password || "").toString();

  if (!nama || nama.length < 3) {
    errors.push("Nama lengkap wajib diisi minimal 3 karakter.");
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push("Format email tidak valid.");
  } else if (!email.endsWith(ALLOWED_EMAIL_DOMAIN)) {
    errors.push(`Pendaftaran wajib menggunakan email mahasiswa PNJ (${ALLOWED_EMAIL_DOMAIN}).`);
  }

  if (!nim || !NIM_REGEX.test(nim)) {
    errors.push("NIM wajib diisi dengan 10 digit angka yang valid.");
  }

  if (!noHp || !PHONE_REGEX.test(noHp)) {
    errors.push("Nomor telepon wajib diisi dengan format nomor HP Indonesia yang valid (contoh: 0812xxxxxxxx).");
  }

  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    errors.push(`Kata sandi wajib diisi minimal ${MIN_PASSWORD_LENGTH} karakter.`);
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  // Simpan nilai yang sudah dirapikan kembali ke req.body untuk dipakai controller
  req.body.nama = nama;
  req.body.email = email;
  req.body.nim = nim;
  req.body.no_hp = noHp;

  return next();
}

/**
 * 2. Validasi Login Pengguna (Bagian 4.1.2)
 */
function validateLogin(req, res, next) {
  const errors = [];
  const body = req.body || {};

  const identifier = (body.email || body.nim || "").toString().trim();
  const password = (body.password || "").toString();

  if (!identifier) {
    errors.push("Email PNJ atau NIM wajib diisi untuk masuk.");
  }

  if (!password) {
    errors.push("Kata sandi wajib diisi.");
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  return next();
}

/**
 * 3. Validasi Pengajuan Pengambilan Obat Sekali Pakai (Bagian 4.3 & REQ 4.3.4)
 */
function validatePengambilan(req, res, next) {
  const errors = [];
  const body = req.body || {};

  const obatId = Number(body.obat_id);
  const jumlah = Number(body.jumlah);
  const waktuPengambilan = parseDateOnly(body.waktu_pengambilan);
  const alasan = (body.alasan || "").toString().trim();

  if (!Number.isInteger(obatId) || obatId <= 0) {
    errors.push("Pilih obat yang valid dari katalog sebelum mengajukan pengambilan.");
  }

  if (!Number.isInteger(jumlah) || jumlah < 1) {
    errors.push("Jumlah obat yang diambil minimal 1.");
  } else if (jumlah > MAX_DAILY_TAKE_QTY) {
    errors.push(`Jumlah pengambilan melebihi batas kuota harian (maksimal ${MAX_DAILY_TAKE_QTY} item per hari).`);
  }

  if (!waktuPengambilan) {
    errors.push("Tanggal/waktu pengambilan obat wajib diisi dengan format yang valid.");
  } else if (waktuPengambilan < getTodayStart()) {
    errors.push("Tanggal pengambilan tidak boleh mundur sebelum hari ini.");
  }

  if (!alasan || alasan.length < 5) {
    errors.push("Alasan atau keluhan pengambilan obat wajib diisi minimal 5 karakter.");
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  req.body.obat_id = obatId;
  req.body.jumlah = jumlah;
  req.body.alasan = alasan;

  return next();
}

/**
 * 4. Validasi Pengajuan Peminjaman Obat Non-Sekali Pakai (Bagian 4.4 & REQ 4.4.3)
 */
function validatePeminjaman(req, res, next) {
  const errors = [];
  const body = req.body || {};

  const obatId = Number(body.obat_id);
  const jumlah = Number(body.jumlah || 1);
  const waktuPeminjaman = parseDateOnly(body.waktu_peminjaman);
  const waktuPengembalian = parseDateOnly(body.waktu_pengembalian);
  const alasan = (body.alasan || "").toString().trim();

  if (!Number.isInteger(obatId) || obatId <= 0) {
    errors.push("Pilih obat atau perlengkapan medis yang valid untuk dipinjam.");
  }

  if (!Number.isInteger(jumlah) || jumlah < 1) {
    errors.push("Jumlah item yang dipinjam minimal 1.");
  }

  if (!waktuPeminjaman) {
    errors.push("Tanggal mulai peminjaman wajib diisi.");
  } else if (waktuPeminjaman < getTodayStart()) {
    errors.push("Tanggal peminjaman tidak boleh sebelum hari ini.");
  }

  if (!waktuPengembalian) {
    errors.push("Tanggal rencana pengembalian wajib diisi.");
  } else if (waktuPeminjaman && waktuPengembalian <= waktuPeminjaman) {
    errors.push("Tanggal pengembalian harus setelah tanggal peminjaman.");
  } else if (waktuPeminjaman) {
    const diffDays = Math.ceil(
      (waktuPengembalian - waktuPeminjaman) / (1000 * 60 * 60 * 24)
    );
    if (diffDays > MAX_LOAN_DAYS) {
      errors.push(`Durasi peminjaman maksimal adalah ${MAX_LOAN_DAYS} hari.`);
    }
  }

  if (!alasan || alasan.length < 5) {
    errors.push("Alasan peminjaman wajib diisi minimal 5 karakter.");
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  req.body.obat_id = obatId;
  req.body.jumlah = jumlah;
  req.body.alasan = alasan;

  return next();
}

/**
 * 5. Validasi Pengajuan Donasi Obat (Bagian 4.5, 5.1.2, & Storyboard Donasi)
 */
function validateDonasi(req, res, next) {
  const errors = [];
  const body = req.body || {};

  const namaObat = (body.nama_obat || "").toString().trim();
  const jumlah = Number(body.jumlah);
  const kondisi = (body.kondisi || "").toString().trim().toLowerCase();
  const tglKadaluwarsa = parseDateOnly(
    body.tanggal_kadaluwarsa || body.expired_date
  );
  const keterangan = (body.keterangan || body.deskripsi || "").toString().trim();

  if (!namaObat || namaObat.length < 2) {
    errors.push("Nama obat yang didonasikan wajib diisi.");
  }

  if (!Number.isInteger(jumlah) || jumlah < 1) {
    errors.push("Jumlah obat donasi minimal 1.");
  }

  if (!VALID_DONATION_CONDITIONS.includes(kondisi)) {
    errors.push("Kondisi obat wajib dipilih antara 'baru' atau 'sisa'.");
  }

  // Syarat keselamatan (Bagian 5.1.2 & Storyboard): obat donasi tidak boleh kedaluwarsa
  if (!tglKadaluwarsa) {
    errors.push("Tanggal kedaluwarsa obat wajib diisi dengan format tanggal yang valid.");
  } else if (tglKadaluwarsa <= getTodayStart()) {
    errors.push("Obat yang sudah kedaluwarsa tidak dapat didonasikan.");
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  req.body.nama_obat = namaObat;
  req.body.jumlah = jumlah;
  req.body.kondisi = kondisi;
  req.body.keterangan = keterangan;

  return next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validatePengambilan,
  validatePeminjaman,
  validateDonasi,
};