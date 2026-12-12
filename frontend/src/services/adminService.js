import api from "./api";

const adminService = {
  // DASHBOARD
  getDashboard: () => api.get("/admin/dashboard").then((res) => res.data),

  // DATA MAHASISWA
  getUsers: () => api.get("/admin/users").then((res) => res.data),

  resetPassword: (id, data) =>
    api
      .patch(`/admin/users/${id}/reset-password`, data)
      .then((res) => res.data),

  // =====================================
  // TRANSAKSI
  // =====================================

  // Ambil seluruh transaksi.
  // Backend mengizinkan admin melihat seluruh transaksi melalui endpoint ini.
  getTransactions: () => api.get("/transactions").then((res) => res.data),

  // ADMIN MENYETUJUI PENGAJUAN
  approveTransaction: (id, admin_note = "") =>
    api
      .patch(`/transactions/${id}/approve`, {
        admin_note,
      })
      .then((res) => res.data),

  // ADMIN MENOLAK PENGAJUAN
  rejectTransaction: (id, admin_note = "") =>
    api
      .patch(`/transactions/${id}/reject`, {
        admin_note,
      })
      .then((res) => res.data),

  // ADMIN MENYERAHKAN OBAT / ALAT
  handoverTransaction: (id, admin_note = "") =>
    api
      .patch(`/transactions/${id}/status`, {
        action: "serahkan",
        admin_note,
      })
      .then((res) => res.data),

  // ADMIN MENGKONFIRMASI PENGEMBALIAN
  completeReturn: (id, return_condition = "baik", admin_note = "") =>
    api
      .patch(`/transactions/${id}/complete-return`, {
        return_condition,
        admin_note,
      })
      .then((res) => res.data),

  // ALIAS UNTUK KOMPATIBILITAS
  updateTransaction: (id, data) =>
    api.patch(`/transactions/${id}/status`, data).then((res) => res.data),

  updateReturn: (id, data) =>
    api
      .patch(`/transactions/${id}/complete-return`, data)
      .then((res) => res.data),
};

export default adminService;
