import api from './api';
export const audioService = {
  getAll: (params) => api.get('/audio', { params }),
  upload: (formData) => api.post('/audio', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  remove: (id) => api.delete(`/audio/${id}`)
};