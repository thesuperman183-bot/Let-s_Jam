// Game data: levels, characters, attacks
export const LEVELS = [
  { id: 1, founder: 'Mark Zuckerberg', villain: 'The Attention Thief' },
  { id: 2, founder: 'Jeff Bezos', villain: 'The Supply Chain Beast' },
  { id: 3, founder: 'Mukesh Ambani', villain: 'The Market Crusher' },
  { id: 4, founder: 'Jensen Huang', villain: 'The Glitch Overlord' },
  { id: 5, founder: 'Elon Musk', villain: 'The Doom Engine' },
];

export const LEVEL_SCORES = [1000, 1500, 2000, 2500, 3000];

// Character visual definitions (simple SVG-based placeholders drawn procedurally)
export const CHARACTERS = {
  founder: {
    punch: { w: 70, h: 100, arm: 40, leg: 40 },
    kick: { w: 70, h: 100, arm: 45, leg: 45 },
    special: { w: 70, h: 100, arm: 55, leg: 50 },
  },
  villain: {
    punch: { w: 70, h: 100, arm: 40, leg: 40 },
    kick: { w: 70, h: 100, arm: 45, leg: 45 },
    special: { w: 70, h: 100, arm: 55, leg: 50 },
  },
};

// Text effects for various game events
export const GAME_TEXTS = {
  KEEP_JAMMING: 'KEEP JAMMING!',
  NICE_JAM: 'NICE JAM!',
  THATS_A_JAM: "THAT'S A JAM!",
  JAM_OVERLOAD: 'JAM OVERLOAD!',
  ONE_LAST_JAM: 'ONE LAST JAM!',
};
