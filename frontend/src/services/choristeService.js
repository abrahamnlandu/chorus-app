import api from './api';
export const choristeService = {
  getAll: (params) => api.get('/choristes', { params }),
  getOne: (id) => api.get(`/choristes/${id}`),
  /** Liste d'appel pour la liste de présence (aussi pour le pointeur désigné d'une séance) */
  appel: (params) => api.get('/choristes/appel', { params }),
  create: (data) => api.post('/choristes', data),
  update: (id, data) => api.put(`/choristes/${id}`, data),
  remove: (id) => api.delete(`/choristes/${id}`)
};