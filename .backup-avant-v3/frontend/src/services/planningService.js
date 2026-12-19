import api from './api';
export const planningService = {
  getAll: (params) => api.get('/planning', { params }),
  semaineType: () => api.get('/planning/semaine-type'),
  generer: (data) => api.post('/planning/generer', data),
  create: (data) => api.post('/planning', data),
  update: (id, data) => api.put(`/planning/${id}`, data),
  prendre: (id) => api.post(`/planning/${id}/prendre`),
  indisponible: (id, motif) => api.post(`/planning/${id}/indisponible`, { motif }),
  remove: (id) => api.delete(`/planning/${id}`)
};
