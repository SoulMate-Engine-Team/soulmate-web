import { request } from './api';

export const changelogService = {
  list: (all = false) => request('/changelog', { query: { all: all ? 'true' : undefined } }),
  create: (data) => request('/changelog', { method: 'POST', body: data }),
  update: (id, data) => request(`/changelog/${id}`, { method: 'PUT', body: data }),
  remove: (id) => request(`/changelog/${id}`, { method: 'DELETE' }),
  sync: () => request('/changelog/sync', { method: 'POST' }),
  syncStatus: () => request('/changelog/sync/status')
};
