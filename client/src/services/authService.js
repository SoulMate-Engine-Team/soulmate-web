import { request } from './api';

export const authService = {
  login: (login, password) => request('/auth/login', { method: 'POST', body: { login, password } }),
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  me: () => request('/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/password', { method: 'PUT', body: { currentPassword, newPassword } })
};
