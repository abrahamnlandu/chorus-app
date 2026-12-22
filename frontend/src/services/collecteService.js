import api from './api';

/** Collectes d'entraide : ouvertes à la demande des dirigeants, pas de cotisation régulière */
export const collecteService = {
  getAll: () => api.get('/collectes'),
  getOne: (id) => api.get(`/collectes/${id}`),
  create: (data) => api.post('/collectes', data),
  update: (id, data) => api.put(`/collectes/${id}`, data),
  remove: (id) => api.delete(`/collectes/${id}`),
  ajouterDon: (id, data) => api.post(`/collectes/${id}/dons`, data),
  retirerDon: (id, donId) => api.delete(`/collectes/${id}/dons/${donId}`)
};
