// Mock API adapter — replicates production API responses locally
function randomUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const db = {
  players: [],
  results: [],
  challenges: [],
  waitlist: [],
};

export class MockApi {
  async createPlayer(data) {
    const id = `player_${randomUUID()}`;
    const player = {
      id,
      ...data,
      createdAt: new Date().toISOString(),
    };
    db.players.push(player);
    return player;
  }

  async submitResult(data) {
    const id = `result_${randomUUID()}`;
    const result = {
      id,
      ...data,
      timestamp: new Date().toISOString(),
    };
    db.results.push(result);
    return result;
  }

  async getResult(id) {
    const result = db.results.find(r => r.id === id);
    if (!result) throw new Error('Result not found');
    const player = db.players.find(p => p.id === result.playerId);
    return {
      ...result,
      playerName: player ? player.name : null,
    };
  }

  async createChallenge(data) {
    const id = `challenge_${randomUUID()}`;
    const challenge = {
      id,
      ...data,
      url: `${location.origin}/play?c=${id}`,
      createdAt: new Date().toISOString(),
    };
    db.challenges.push(challenge);
    return challenge;
  }

  async getChallenge(id) {
    const challenge = db.challenges.find(c => c.id === id);
    if (!challenge) throw new Error('Challenge not found');
    return challenge;
  }

  async submitWaitlist(data) {
    db.waitlist.push({ ...data, submittedAt: new Date().toISOString() });
    return { success: true, message: 'Welcome to the Jammie waitlist!' };
  }

  async getLeaderboard(limit = 10) {
    const sorted = [...db.results].sort((a, b) => b.score - a.score).slice(0, limit);
    return sorted.map(r => {
      const player = db.players.find(p => p.id === r.playerId);
      return {
        id: r.id,
        playerId: r.playerId,
        playerName: player ? player.name : 'Unknown',
        score: r.score,
        levelReached: r.levelReached,
      };
    });
  }
}
