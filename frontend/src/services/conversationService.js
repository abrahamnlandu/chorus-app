import api from './api';
/** Messages privés */
export const conversationService = {
  liste: () => api.get('/conversations'),
  contacts: () => api.get('/conversations/contacts'),
  fil: (userId, params) => api.get(`/conversations/${userId}`, { params }),
  envoyer: (userId, data) => api.post(`/conversations/${userId}`, data),
  supprimer: (id) => api.delete(`/conversations/messages/${id}`)
};
