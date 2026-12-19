import api from './api';
export const planningService = {
  getAll: (params) => api.get('/planning', { params }),
  semaineType: () => api.get('/planning/semaine-type'),
  charge: (params) => api.get('/planning/charge', { params }),
  generer: (data) => api.post('/planning/generer', data),
  create: (data) => api.post('/planning', data),
  update: (id, data) => api.put(`/planning/${id}`, data),
  confirmer: (id) => api.post(`/planning/${id}/confirmer`),
  indisponible: (id, motif) => api.post(`/planning/${id}/indisponible`, { motif }),
  volontaire: (id) => api.post(`/planning/${id}/volontaire`),
  remove: (id) => api.delete(`/planning/${id}`),
  // Après la séance : cantiques chantés et dirigeant
  comptesRendus: (params) => api.get('/planning/comptes-rendus', { params }),
  publierCompteRendu: (id, data) => api.put(`/planning/${id}/compte-rendu`, data),
  retirerCompteRendu: (id) => api.delete(`/planning/${id}/compte-rendu`)
};
