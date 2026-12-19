import api from './api';
/** Discussion publique de la chorale */
export const choraleService = {
  getAll: (params) => api.get('/chorale/messages', { params }),
  create: (data) => api.post('/chorale/messages', data),
  remove: (id) => api.delete(`/chorale/messages/${id}`)
};
