import api from './api';
/** Discussions des membres : canal « general » (les deux chorales), « voix » ou « instrumentale » */
export const choraleService = {
  getAll: (canal, params = {}) => api.get('/chorale/messages', { params: { ...params, canal } }),
  create: (canal, data) => api.post('/chorale/messages', { ...data, canal }, { params: { canal } }),
  remove: (canal, id) => api.delete(`/chorale/messages/${id}`, { params: { canal } })
};
