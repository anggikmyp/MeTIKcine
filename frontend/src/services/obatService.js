import api from './api';

const obatService = {
  getAll: (params = {}) =>
    api.get('/medicines', { params }).then((res) => res.data?.data || res.data),
  getById: (id) =>
    api.get(`/medicines/${id}`).then((res) => res.data?.data || res.data),
  create: (formData) =>
    api.post('/medicines', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((res) => res.data),
  update: (id, formData) =>
    api.put(`/medicines/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((res) => res.data),
  remove: (id) => api.delete(`/medicines/${id}`).then((res) => res.data),
};

export default obatService;