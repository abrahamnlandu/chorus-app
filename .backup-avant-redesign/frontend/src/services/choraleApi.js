const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    // Réponse vide ou non-JSON
  }

  if (!response.ok) {
    throw new Error(payload?.message || `Erreur HTTP ${response.status}`);
  }

  return payload;
}

export const choraleApi = {
  getDashboard: () => request('/api/dashboard'),
  getMembers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/members${qs ? `?${qs}` : ''}`);
  },
  createMember: (body) =>
    request('/api/members', { method: 'POST', body: JSON.stringify(body) }),
  getScores: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/scores${qs ? `?${qs}` : ''}`);
  },
  createScore: (body) =>
    request('/api/scores', { method: 'POST', body: JSON.stringify(body) }),
  getSessions: () => request('/api/sessions'),
  createSession: (body) =>
    request('/api/sessions', { method: 'POST', body: JSON.stringify(body) }),
  saveAttendance: (sessionId, records) =>
    request(`/api/sessions/${sessionId}/attendance`, {
      method: 'PUT',
      body: JSON.stringify({ records }),
    }),
  getServices: () => request('/api/services'),
  addServiceItem: (serviceId, body) =>
    request(`/api/services/${serviceId}/items`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};