import api from './api';
export const demandeService = {
  getAll: () => api.get('/demandes-partitions'),
  getOne: (id) => api.get(`/demandes-partitions/${id}`),
  create: (data) => api.post('/demandes-partitions', data),
  basculerChant: (id, chantId) => api.put(`/demandes-partitions/${id}/chants/${chantId}`),
  statut: (id, statut) => api.put(`/demandes-partitions/${id}/statut`, { statut }),
  repondre: (id, texte) => api.post(`/demandes-partitions/${id}/echanges`, { texte }),
  remove: (id) => api.delete(`/demandes-partitions/${id}`)
};
