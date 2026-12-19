import api from './api';
export const programmeService = {
  getAll: () => api.get('/programmes'),
  getOne: (id) => api.get(`/programmes/${id}`),
  create: (data) => api.post('/programmes', data),
  update: (id, data) => api.put(`/programmes/${id}`, data),
  remove: (id) => api.delete(`/programmes/${id}`),
  pdfUrl: (id) => `/api/programmes/${id}/pdf`
};