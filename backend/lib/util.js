/**
 * Mengembalikan tanggal hari ini dalam format YYYY-MM-DD (waktu lokal server)
 */
function today() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Menormalisasi input tanggal ke format YYYY-MM-DD
 */
function normalizeDate(value) {
  if (!value) return '';
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const str = String(value).trim();

  // Jika sudah diawali YYYY-MM-DD (termasuk ISO timestamp)
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }

  // Jika dikirim dalam format DD/MM/YYYY atau DD-MM-YYYY
  const dmy = str.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  }

  return str;
}

/**
 * Validasi tanggal YYYY-MM-DD berbasis UTC agar tidak tergeser zona waktu lokal
 */
function isDate(value) {
  const clean = normalizeDate(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return false;

  const date = new Date(`${clean}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === clean;
}

/**
 * Menambahkan sejumlah hari ke tanggal YYYY-MM-DD berbasis UTC
 */
function addDays(dateStr, days) {
  const clean = normalizeDate(dateStr);
  if (!isDate(clean)) return '';

  const result = new Date(`${clean}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + Number(days || 0));
  return result.toISOString().slice(0, 10);
}

/**
 * Pembungkus async route handler agar error otomatis diteruskan ke middleware error server.js
 */
function wrap(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Melempar error terstruktur yang ditangani oleh error handler di server.js
 */
function fail(message, status = 400, code = 'BAD_REQUEST', details = null) {
  const err = new Error(message);
  err.user = true;
  err.status = status;
  err.code = code;
  if (details) {
    err.details = details;
  }
  throw err;
}

module.exports = {
  today,
  normalizeDate,
  isDate,
  addDays,
  wrap,
  fail,
}; 