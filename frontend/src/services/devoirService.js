import api from './api';
export const devoirService = {
  getAll: () => api.get('/devoirs'),
  getOne: (id) => api.get(`/devoirs/${id}`),
  destinataires: () => api.get('/devoirs/destinataires'),
  create: (data) => api.post('/devoirs', data),
  update: (id, data) => api.put(`/devoirs/${id}`, data),
  remove: (id) => api.delete(`/devoirs/${id}`),
  soumettre: (id, formData, onUploadProgress) => api.post(`/devoirs/${id}/soumissions`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress
  }),
  corriger: (id, sid, data) => api.put(`/devoirs/${id}/soumissions/${sid}/corriger`, data),
  supprimerSoumission: (id, sid) => api.delete(`/devoirs/${id}/soumissions/${sid}`)
};
