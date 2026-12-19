import api from './api';
export const messageService = {
  getAll: (params) => api.get('/messages', { params }),
  create: (data) => api.post('/messages', data),
  remove: (id) => api.delete(`/messages/${id}`)
};
