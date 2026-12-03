// Helper khusus API JSON: pembuat error, validasi ringan, mapper response, dan potongan SQL.
// Tujuan file ini: semua route memakai bentuk response yang SAMA persis dengan docs.api.md.

const MED_TYPES = ['sekali_pakai', 'pinjam'];
const TX_TYPES = ['ambil', 'pinjam'];
const TX_STATUS = ['menunggu', 'disetujui', 'ditolak', 'diserahkan', 'dikembalikan', 'dibatalkan'];
const DN_STATUS = ['menunggu', 'diterima', 'ditolak', 'dibatalkan'];

// ---------- Error ----------
// Membuat error yang pesannya aman ditampilkan ke pengguna.
// Ditangkap oleh error handler di server.js dan diubah jadi { error: { code, message, details } }.
const apiError = (message, status = 400, code = 'BAD_REQUEST', details) => {
  const e = new Error(message);
  e.user = true;
  e.status = status;
  e.code = code;
  if (details) e.details = details;
  return e;
};
const invalid = (errors) => { throw apiError(errors[0], 400, 'VALIDATION_ERROR', errors); };
const notFound = (what = 'Data') => { throw apiError(`${what} tidak ditemukan.`, 404, 'NOT_FOUND'); };
const conflict = (message, code = 'INVALID_STATE') => { throw apiError(message, 409, code); };

// ---------- Input ----------
const str = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());
const toId = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
const idParam = (req) => { const id = toId(req.params.id); if (!id) notFound(); return id; };

// "menunggu,disetujui" -> ['menunggu','disetujui'] (divalidasi terhadap daftar yang diizinkan)
const parseList = (v, allowed, label) => {
  const raw = str(v);
  if (!raw) return [];
  const list = raw.split(',').map((s) => s.trim()).filter(Boolean);
  const bad = list.filter((x) => !allowed.includes(x));
  if (bad.length) invalid([`Parameter ${label} tidak valid: ${bad.join(', ')}.`]);
  return list;
};

// ---------- Mapper: baris database -> objek response ----------
const lowStock = () => parseInt(process.env.LOW_STOCK, 10) || 5;

const medicine = (m) => ({
  id: m.id,
  name: m.name,
  category: m.category,
  type: m.type,
  description: m.description,
  usage_info: m.usage_info,
  image_url: m.image_url,
  stock: m.stock,
  available: m.stock > 0,
  low_stock: m.stock <= lowStock(),
  created_at: m.created_at,
});

const person = (r) => ({ id: r.user_id, name: r.user_name, nim: r.nim, phone: r.phone ?? null });

const transaction = (t) => ({
  id: t.id,
  type: t.type,
  status: t.status,
  qty: t.qty,
  reason: t.reason,
  pickup_date: t.pickup_date,
  due_date: t.due_date,
  return_requested: !!t.return_requested,
  return_condition: t.return_condition,
  admin_note: t.admin_note,
  created_at: t.created_at,
  updated_at: t.updated_at,
  medicine: {
    id: t.medicine_id,
    name: t.medicine_name,
    image_url: t.medicine_image_url ?? null,
    ...(t.medicine_stock !== undefined && { stock: t.medicine_stock }),
  },
  can_cancel: t.status === 'menunggu',
  can_request_return: t.type === 'pinjam' && t.status === 'diserahkan' && !t.return_requested,
  ...(t.user_name !== undefined && { user: person(t) }),
});

const donation = (d) => ({
  id: d.id,
  medicine_name: d.medicine_name,
  qty: d.qty,
  expiry_date: d.expiry_date,
  condition_type: d.condition_type,
  condition_desc: d.condition_desc,
  status: d.status,
  admin_note: d.admin_note,
  medicine_id: d.medicine_id,
  created_at: d.created_at,
  updated_at: d.updated_at,
  can_cancel: d.status === 'menunggu',
  ...(d.user_name !== undefined && { user: person(d) }),
});

// ---------- Potongan SQL yang dipakai berulang ----------
const TX_COLS = 't.*, m.name AS medicine_name, m.image_url AS medicine_image_url';
const TX_FROM = 'FROM db_mtc_transaction t JOIN db_mtc_medicine m ON m.id = t.medicine_id';
const TX_ADMIN_COLS = `${TX_COLS}, m.stock AS medicine_stock, u.name AS user_name, u.nim, u.phone`;
const TX_ADMIN_FROM = `${TX_FROM} JOIN db_mtc_users u ON u.id = t.user_id`;
const DN_ADMIN_COLS = 'd.*, u.name AS user_name, u.nim, u.phone';
const DN_ADMIN_FROM = 'FROM db_mtc_donation d JOIN db_mtc_users u ON u.id = d.user_id';

module.exports = {
  MED_TYPES, TX_TYPES, TX_STATUS, DN_STATUS,
  apiError, invalid, notFound, conflict,
  str, toId, idParam, parseList,
  lowStock, medicine, transaction, donation,
  TX_COLS, TX_FROM, TX_ADMIN_COLS, TX_ADMIN_FROM, DN_ADMIN_COLS, DN_ADMIN_FROM,
};