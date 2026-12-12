const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      signal: controller.signal,
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.details = data.details;
      throw err;
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  health: () => request('/api/health'),

  createPlayer: (payload) =>
    request('/api/players', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  saveResult: (payload) =>
    request('/api/results', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  getResult: (id) => request(`/api/results/${encodeURIComponent(id)}`),

  createChallenge: (payload) =>
    request('/api/challenges', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  getChallenge: (id) => request(`/api/challenges/${encodeURIComponent(id)}`),

  joinWaitlist: (payload) =>
    request('/api/waitlist', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  getLeaderboard: (limit = 10) => request(`/api/leaderboard?limit=${limit}`)
};
