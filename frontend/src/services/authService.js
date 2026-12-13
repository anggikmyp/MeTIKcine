
import api from './api';

const authService = {
  // LOGIN EMAIL / NIM DAN PASSWORD
  login: async (credentials) => {
    const payload = {
      identifier:
        credentials.identifier ||
        credentials.email ||
        credentials.nim,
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

  // LOGIN GOOGLE
  googleLogin: async (credential) => {
    const res = await api.post('/auth/google-login', {
      credential,
    });

    const body = res.data?.data || res.data;

    if (body?.token) {
      localStorage.setItem('token', body.token);
    }

    if (body?.user) {
      localStorage.setItem('user', JSON.stringify(body.user));
    }

    return body;
  },

  // REGISTRASI MANUAL
  register: (data) =>
    api.post('/auth/register', data).then((res) => res.data),

  // REGISTRASI GOOGLE
  googleRegister: async (credential, data) => {
    const res = await api.post('/auth/google-register', {
      credential,
      nim: data.nim,
      phone: data.phone,
    });

    const body = res.data?.data || res.data;

    if (body?.token) {
      localStorage.setItem('token', body.token);
    }

    if (body?.user) {
      localStorage.setItem('user', JSON.stringify(body.user));
    }

    return body;
  },

  // AMBIL DATA USER LOGIN
  getMe: () =>
    api.get('/auth/me').then((res) => res.data?.data || res.data),

  // UPDATE PROFIL
  updateProfile: (data) =>
    api.put('/auth/profile', data).then((res) => res.data),

  // LOGOUT
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};

export default authService;
