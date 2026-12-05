import axios from 'axios';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    'https://maintainx-nodejs.onrender.com/api/super-admin',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('maintainx_super_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('maintainx_super_admin_token');
      localStorage.removeItem('maintainx_super_admin_user');
      window.dispatchEvent(new Event('maintainx-super-admin-unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
