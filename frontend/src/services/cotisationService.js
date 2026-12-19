import api from './api';
export const cotisationService = {
  getAll: (params) => api.get('/cotisations', { params }),
  create: (data) => api.post('/cotisations', data),
  update: (id, data) => api.put(`/cotisations/${id}`, data),
  payer: (id, modePaiement) => api.put(`/cotisations/${id}/payer`, { modePaiement }),
  genererMois: (data) => api.post('/cotisations/generer-mois', data),
  stats: (params) => api.get('/cotisations/stats', { params }),
  remove: (id) => api.delete(`/cotisations/${id}`)
};