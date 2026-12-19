import api from './api';
export const presenceService = {
  getAll: () => api.get('/presences'),
  getOne: (id) => api.get(`/presences/${id}`),
  create: (data) => api.post('/presences', data),
  update: (id, data) => api.put(`/presences/${id}`, data),
  remove: (id) => api.delete(`/presences/${id}`),
  stats: () => api.get('/presences/stats')
};