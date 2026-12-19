import api from './api';
export const choristeService = {
  getAll: (params) => api.get('/choristes', { params }),
  getOne: (id) => api.get(`/choristes/${id}`),
  create: (data) => api.post('/choristes', data),
  update: (id, data) => api.put(`/choristes/${id}`, data),
  remove: (id) => api.delete(`/choristes/${id}`)
};