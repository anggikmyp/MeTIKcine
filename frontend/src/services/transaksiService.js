import api from './api';

const transaksiService = {
  getStudentDashboard: () => api.get('/transactions/dashboard').then((res) => res.data),
  getAll: () => api.get('/transactions').then((res) => res.data),
  create: (data) => api.post('/transactions', data).then((res) => res.data),
  cancel: (id) => api.patch(`/transactions/${id}/cancel`).then((res) => res.data),
  requestReturn: (id) => api.patch(`/transactions/${id}/return`).then((res) => res.data),
  approve: (id) => api.patch(`/transactions/${id}/approve`).then((res) => res.data),
  reject: (id) => api.patch(`/transactions/${id}/reject`).then((res) => res.data),
  completeReturn: (id) => api.patch(`/transactions/${id}/complete-return`).then((res) => res.data),
};

export default transaksiService;