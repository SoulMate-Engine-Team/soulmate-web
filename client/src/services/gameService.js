import { request } from './api';

export const gameService = {
  list: (filters) => request('/games', { query: filters }),
  get: (id) => request(`/games/${id}`),
  create: (data) => request('/games', { method: 'POST', body: data }),
  update: (id, data) => request(`/games/${id}`, { method: 'PUT', body: data }),
  remove: (id) => request(`/games/${id}`, { method: 'DELETE' }),
  setFavorite: (id, on) => request(`/games/${id}/favorite`, { method: on ? 'PUT' : 'DELETE' }),
  reviews: (id) => request(`/games/${id}/reviews`),
  saveReview: (id, data) => request(`/games/${id}/reviews`, { method: 'POST', body: data }),
  deleteReview: (reviewId) => request(`/reviews/${reviewId}`, { method: 'DELETE' }),
  uploadImage: (file) => {
    const form = new FormData();
    form.append('image', file);
    return request('/uploads/images', { method: 'POST', form });
  },
  modules: () => request('/modules')
};
