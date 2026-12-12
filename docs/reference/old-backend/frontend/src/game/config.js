// Global game configuration
export const CONFIG = {
  MAX_SCORE: 10000,
  LEVEL_SCORES: [1000, 1500, 2000, 2500, 3000],
  LEVELS: [
    { id: 1, founder: 'Mark Zuckerberg', villain: 'The Attention Thief' },
    { id: 2, founder: 'Jeff Bezos', villain: 'The Supply Chain Beast' },
    { id: 3, founder: 'Mukesh Ambani', villain: 'The Market Crusher' },
    { id: 4, founder: 'Jensen Huang', villain: 'The Glitch Overlord' },
    { id: 5, founder: 'Elon Musk', villain: 'The Doom Engine' },
  ],
  // Special attack descriptions (fictional, humorous)
  SPECIAL_ATTACKS: {
    'Mark Zuckerberg': { name: 'Meta-meme Burst', effect: 'spreads floating thought-bubbles' },
    'Jeff Bezos': { name: 'Prime Jetstream', effect: 'creates a cargo jet streak' },
    'Mukesh Ambani': { name: 'Jio Jam Wave', effect: 'creates concentric sound-wave rings' },
    'Jensen Huang': { name: 'GPU Grid Dash', effect: 'creates green glitch lines' },
    'Elon Musk': { name: 'Doom Engine Rush', effect: 'creates red engine fire streaks' },
  },
  HEALTH_BARS: {
    player: 100,
    villain: 100,
  },
  MAX_HEALTH: 100,
  SPECIAL_COOLDOWN: 3000, // ms
  BASE_ATTACK_INTERVAL: 1500, // ms between villain attacks
  BASE_ATTACK_POWER: 15,
  PUNCH_POWER: 20,
  KICK_POWER: 15,
  SPECIAL_POWER: 50,
  // Difficulty scaling: attack interval and power multiplier per level (1-based)
  DIFFICULTY: {
    attackIntervalMultiplier: [1.0, 0.9, 0.8, 0.7, 0.6],
    attackPowerMultiplier: [1.0, 1.1, 1.2, 1.3, 1.4],
  },
};
