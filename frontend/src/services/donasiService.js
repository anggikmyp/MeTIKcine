
import api from './api';

const donasiService = {
  // Mengambil daftar donasi dari database.
  getAll: (params = {}) =>
    api.get('/donations', { params })
      .then((res) => res.data),

  // Mengirim pengajuan donasi mahasiswa.
  create: (data) =>
    api.post('/donations', data)
      .then((res) => res.data),

  // Membatalkan pengajuan donasi mahasiswa.
  cancel: (id) =>
    api.patch(`/donations/${id}/cancel`)
      .then((res) => res.data),

  // Admin menerima donasi.
  verify: (
    id,
    medicine_id = 'baru',
    type_baru = 'sekali_pakai',
    admin_note = ''
  ) =>
    api.patch(`/donations/${id}/verify`, {
      action: 'terima',
      medicine_id,
      type_baru,
      admin_note,
    }).then((res) => res.data),

  // Admin menolak donasi.
  reject: (id, admin_note = '') =>
    api.patch(`/donations/${id}/verify`, {
      action: 'tolak',
      admin_note,
    }).then((res) => res.data),
};

export default donasiService;
