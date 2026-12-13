import { request } from './api';

export const tutorialService = {
  list: (filters) => request('/tutorials', { query: filters }),
  get: (id) => request(`/tutorials/${id}`),
  create: (data) => request('/tutorials', { method: 'POST', body: data }),
  update: (id, data) => request(`/tutorials/${id}`, { method: 'PUT', body: data }),
  remove: (id) => request(`/tutorials/${id}`, { method: 'DELETE' }),
  setBookmark: (id, on) => request(`/tutorials/${id}/bookmark`, { method: on ? 'PUT' : 'DELETE' }),
  setCompleted: (id, on) => request(`/tutorials/${id}/complete`, { method: on ? 'PUT' : 'DELETE' }),
  comments: (id) => request(`/tutorials/${id}/comments`),
  addComment: (id, body) => request(`/tutorials/${id}/comments`, { method: 'POST', body: { body } }),
  editComment: (commentId, body) => request(`/comments/${commentId}`, { method: 'PUT', body: { body } }),
  deleteComment: (commentId) => request(`/comments/${commentId}`, { method: 'DELETE' })
};
