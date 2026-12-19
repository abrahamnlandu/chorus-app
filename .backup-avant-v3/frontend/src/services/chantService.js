import api from './api';
export const chantService = {
  getAll: (params) => api.get('/chants', { params }),
  getOne: (id) => api.get(`/chants/${id}`),
  create: (data) => api.post('/chants', data),
  update: (id, data) => api.put(`/chants/${id}`, data),
  remove: (id) => api.delete(`/chants/${id}`),
  ajouterPartition: (id, formData, onUploadProgress) => api.post(`/chants/${id}/partitions`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress
  }),
  supprimerPartition: (id, pid) => api.delete(`/chants/${id}/partitions/${pid}`)
};
