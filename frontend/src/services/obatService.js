import api from './api';

const obatService = {
  getAll: () => api.get('/medicines').then((res) => res.data),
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