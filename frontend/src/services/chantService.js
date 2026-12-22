import api from './api';
const multipart = (onUploadProgress) => ({ headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress });
export const chantService = {
  getAll: (params) => api.get('/chants', { params }),
  getOne: (id) => api.get(`/chants/${id}`),
  classement: (params) => api.get('/chants/classement', { params }),
  create: (data) => api.post('/chants', data),
  update: (id, data) => api.put(`/chants/${id}`, data),
  remove: (id) => api.delete(`/chants/${id}`),
  ajouterPartition: (id, formData, onUploadProgress) => api.post(`/chants/${id}/partitions`, formData, multipart(onUploadProgress)),
  modifierPartition: (id, pid, formData, onUploadProgress) => api.put(`/chants/${id}/partitions/${pid}`, formData, multipart(onUploadProgress)),
  supprimerPartition: (id, pid) => api.delete(`/chants/${id}/partitions/${pid}`)
};
