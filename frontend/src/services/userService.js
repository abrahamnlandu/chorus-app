import api from './api';
export const userService = {
  getAll: () => api.get('/users'),
  equipe: () => api.get('/users/equipe'),
  membres: () => api.get('/users/membres'),
  designables: (section) => api.get('/users/designables', { params: { section } }),
  delegations: (id, delegations) => api.put(`/users/${id}/delegations`, { delegations }),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  remove: (id) => api.delete(`/users/${id}`)
};
