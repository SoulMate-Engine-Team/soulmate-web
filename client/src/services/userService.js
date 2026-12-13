import { request } from './api';

export const userService = {
  profile: (username) => request(`/users/${encodeURIComponent(username)}`),
  updateMe: (data) => request('/users/me', { method: 'PUT', body: data }),
  library: () => request('/users/me/library')
};
