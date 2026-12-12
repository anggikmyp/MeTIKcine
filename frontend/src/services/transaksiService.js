
import api from './api';

const transaksiService = {
  getStudentDashboard: () =>
    api.get('/transactions/dashboard').then((res) => res.data),

  getAll: () =>
    api.get('/transactions').then((res) => res.data),

  create: (data) => {
    const qty = Number(data.qty ?? data.quantity ?? 1);
    const reasonText = (data.reason ?? data.notes ?? '').toString().trim();

    const payload = {
      ...data,
      qty,
      quantity: qty,
      reason: reasonText,
      notes: reasonText,
    };

    return api.post('/transactions', payload).then((res) => res.data);
  },

  cancel: (id) =>
    api.patch(`/transactions/${id}/cancel`).then((res) => res.data),

  requestReturn: (id) =>
    api.patch(`/transactions/${id}/return`).then((res) => res.data),

  approve: (id) =>
    api.patch(`/transactions/${id}/approve`).then((res) => res.data),

  reject: (id) =>
    api.patch(`/transactions/${id}/reject`).then((res) => res.data),

  completeReturn: (id) =>
    api.patch(`/transactions/${id}/complete-return`).then((res) => res.data),
};

export default transaksiService;
