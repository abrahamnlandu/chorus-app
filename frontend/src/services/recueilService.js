import api from './api';
export const recueilService = {
  getAll: () => api.get('/recueils'),
  create: (data) => api.post('/recueils', data),
  update: (id, data) => api.put(`/recueils/${id}`, data),
  remove: (id) => api.delete(`/recueils/${id}`)
};
