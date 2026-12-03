import api from './api';

const authService = {
  login: (data) => {
    const payload = {
      identifier: data?.identifier ?? data?.email ?? '',
      password: data?.password ?? '',
    };
    return api.post('/auth/login', payload).then((res) => res.data);
  },
  register: (data) => api.post('/auth/register', data).then((res) => res.data),
  getMe: () => api.get('/auth/me').then((res) => res.data),
};

export default authService;
