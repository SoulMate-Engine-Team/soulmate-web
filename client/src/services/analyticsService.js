import { request } from './api';

export const analyticsService = {
  overview: (scope = 'community', days = 30) => request('/analytics', { query: { scope, days } })
};
