import api from './api';
export const activiteService = {
  resume: (params) => api.get('/activite', { params })
};
