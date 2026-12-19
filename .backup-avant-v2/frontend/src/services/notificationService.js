import api from './api';
export const notificationService = {
  getAll: () => api.get('/notifications'),
  create: (data) => api.post('/notifications', data),
  send: (id) => api.post(`/notifications/${id}/send`),
  convoquer: (data) => api.post('/notifications/convoquer', data),
  remove: (id) => api.delete(`/notifications/${id}`)
};