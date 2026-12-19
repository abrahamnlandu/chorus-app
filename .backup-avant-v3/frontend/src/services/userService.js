import api from './api';
export const userService = {
  getAll: () => api.get('/users'),
  equipe: () => api.get('/users/equipe'),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  remove: (id) => api.delete(`/users/${id}`)
};
