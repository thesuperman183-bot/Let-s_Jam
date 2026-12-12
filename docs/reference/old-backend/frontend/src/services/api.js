// API service — production API with mock fallback
const API_BASE = import.meta.env.VITE_API_URL || null;
const USE_MOCK = !API_BASE;

let MockApiClass = null;
async function loadMock() {
  if (!MockApiClass) {
    const module = await import('./mockApi.js');
    MockApiClass = module.MockApi;
  }
  return MockApiClass;
}

class Api {
  async #fetchWithMock(path, options = {}) {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    } catch (err) {
      console.warn(`API fetch failed for ${path}, falling back to mock:`, err.message);
      return null;
    }
  }

  async #getMock() {
    const Mock = await loadMock();
    return new Mock();
  }

  async createPlayer(data) {
    let result = await this.#fetchWithMock('/api/players', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (result) return result;
    const mock = await this.#getMock();
    return mock.createPlayer(data);
  }

  async submitResult(data) {
    let result = await this.#fetchWithMock('/api/results', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (result) return result;
    const mock = await this.#getMock();
    return mock.submitResult(data);
  }

  async getResult(id) {
    let result = await this.#fetchWithMock(`/api/results/${id}`);
    if (result) return result;
    const mock = await this.#getMock();
    return mock.getResult(id);
  }

  async createChallenge(data) {
    let result = await this.#fetchWithMock('/api/challenges', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (result) return result;
    const mock = await this.#getMock();
    return mock.createChallenge(data);
  }

  async getChallenge(id) {
    let result = await this.#fetchWithMock(`/api/challenges/${id}`);
    if (result) return result;
    const mock = await this.#getMock();
    return mock.getChallenge(id);
  }

  async submitWaitlist(data) {
    let result = await this.#fetchWithMock('/api/waitlist', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (result) return result;
    const mock = await this.#getMock();
    return mock.submitWaitlist(data);
  }

  async getLeaderboard(limit = 10) {
    let result = await this.#fetchWithMock(`/api/leaderboard?limit=${limit}`);
    if (result) return result;
    const mock = await this.#getMock();
    return mock.getLeaderboard(limit);
  }
}

export const api = new Api();
