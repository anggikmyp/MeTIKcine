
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
  // DATA OBAT
  // =====================================

  getMedicines: (params = {}) =>
    api.get("/medicines", { params }).then((res) => res.data),

  updateMedicine: (id, data) =>
    api.put(`/medicines/${id}`, data).then((res) => res.data),

  deleteMedicine: (id) =>
    api.delete(`/medicines/${id}`).then((res) => res.data),

  // =====================================
  // TRANSAKSI
  // =====================================

  getTransactions: () =>
    api.get("/transactions").then((res) => res.data),

  approveTransaction: (id, admin_note = "") =>
    api
      .patch(`/transactions/${id}/approve`, { admin_note })
      .then((res) => res.data),

  rejectTransaction: (id, admin_note = "") =>
    api
      .patch(`/transactions/${id}/reject`, { admin_note })
      .then((res) => res.data),

  handoverTransaction: (id, admin_note = "") =>
    api
      .patch(`/transactions/${id}/status`, {
        action: "serahkan",
        admin_note,
      })
      .then((res) => res.data),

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
