import api from './api';

const donasiService = {
  getAll: () => api.get('/donations').then((res) => res.data),
  create: (data) => api.post('/donations', data).then((res) => res.data),
  cancel: (id) => api.patch(`/donations/${id}/cancel`).then((res) => res.data),
  verify: (id) => api.patch(`/donations/${id}/verify`).then((res) => res.data),
  reject: (id) => api.patch(`/donations/${id}/reject`).then((res) => res.data),
};

export default donasiService;