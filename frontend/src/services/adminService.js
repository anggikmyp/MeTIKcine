import api from './api';

const adminService = {
  getDashboard: () => api.get('/admin/dashboard').then((res) => res.data),
  getUsers: () => api.get('/admin/users').then((res) => res.data),
  resetPassword: (id, data) => api.patch(`/admin/users/${id}/reset-password`, data).then((res) => res.data),
};

export default adminService;