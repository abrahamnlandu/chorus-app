import api from './api';
export const evenementService = {
  getAll: () => api.get('/evenements'),
  getOne: (id) => api.get(`/evenements/${id}`),
  create: (data) => api.post('/evenements', data),
  update: (id, data) => api.put(`/evenements/${id}`, data),
  remove: (id) => api.delete(`/evenements/${id}`)
};