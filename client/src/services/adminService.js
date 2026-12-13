import { request } from './api';

export const adminService = {
  summary: () => request('/admin/summary'),
  games: (status) => request('/admin/games', { query: { status } }),
  setGameStatus: (id, status, reason) => request(`/admin/games/${id}/status`, { method: 'PATCH', body: { status, reason } }),
  users: () => request('/admin/users'),
  setRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } }),
  activity: () => request('/admin/activity')
};
