import api from './api';

const authService = {
  login: async (credentials) => {
    const payload = {
      identifier: credentials.identifier || credentials.email || credentials.nim,
      password: credentials.password,
    };
    const res = await api.post('/auth/login', payload);
    const body = res.data?.data || res.data;
    if (body?.token) {
      localStorage.setItem('token', body.token);
    }
    if (body?.user) {
      localStorage.setItem('user', JSON.stringify(body.user));
    }
    return body;
  },
  register: (data) => api.post('/auth/register', data).then((res) => res.data),
  getMe: () => api.get('/auth/me').then((res) => res.data?.data || res.data),
  updateProfile: (data) => api.put('/auth/profile', data).then((res) => res.data),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};

export default authService;