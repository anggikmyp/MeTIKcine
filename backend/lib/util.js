
// =====================================================
// TANGGAL HARI INI BERDASARKAN ZONA WAKTU JAKARTA
// Format: YYYY-MM-DD
// =====================================================

const today = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const get = (type) =>
    parts.find((part) => part.type === type)?.value;

  return `${get('year')}-${get('month')}-${get('day')}`;
};

// =====================================================
// MENAMBAHKAN HARI KE TANGGAL
// =====================================================

const addDays = (s, n) => {
  if (!isDate(s)) {
    throw new Error('Format tanggal tidak valid.');
  }

  const [year, month, day] = s.split('-').map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  date.setUTCDate(date.getUTCDate() + Number(n));

  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');

  return `${y}-${m}-${d}`;
};

// =====================================================
// MEMERIKSA FORMAT DAN VALIDITAS TANGGAL
// =====================================================

const isDate = (s) => {
  if (typeof s !== 'string') return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return false;
  }

  const [year, month, day] = s.split('-').map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

// =====================================================
// FLASH MESSAGE
// =====================================================

const flash = (req, type, text) => {
  req.session.flash = {
    type,
    text,
  };
};

// =====================================================
// ASYNC WRAPPER UNTUK EXPRESS 4
// =====================================================

const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// =====================================================
// ERROR YANG AMAN DITAMPILKAN KE PENGGUNA
// =====================================================

const fail = (
  msg,
  status = 400,
  code = 'BAD_REQUEST'
) => {
  const e = new Error(msg);

  e.user = true;
  e.status = status;
  e.code = code;

  throw e;
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  today,
  addDays,
  isDate,
  flash,
  wrap,
  fail,
};
