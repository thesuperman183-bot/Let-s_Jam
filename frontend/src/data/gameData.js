export const FOUNDERS = [
  {
    level: 1,
    name: 'Mark Zuckerberg',
    org: 'Meta',
    villain: 'Algorithm Swarm',
    specialName: 'VR Counter',
    skills: ['Grapple Lock', 'Hoodie Dash', 'VR Counter'],
    stats: { atk: 74, def: 70, spd: 82 },
    maxScore: 1000,
    photo:
      'https://lh3.googleusercontent.com/aida/ALJJyrBA68mmV5rCWIc1udKC2Pms6Ja9LT8IXdXuuZjA3r-nftZ0sueLM5sTG7E2rVGlkPZDzjYvt-kWXIU3HnuJ1E19PP_OQIq1NkOm0m2CrTVipFHUfZ7G32OOkVWjN7Zfwxbi3aC8EOK4RmE4uTaaRQw5LlSYyHKG-yp4WWX7FRxJz35aMskPBW6uXlVLELSGhvO5TXcLuXtWcSGApSNLvbKXPd35dXsTYmFchqLw5KSEnU9j',
    color: 0x111111,
    accent: '#1B1B1B'
  },
  {
    level: 2,
    name: 'Jeff Bezos',
    org: 'Amazon · Blue Origin',
    villain: 'Cartel Drone',
    specialName: 'Orbital Drop',
    skills: ['Prime Strike', 'Orbital Drop', 'Two-Day Rush'],
    stats: { atk: 80, def: 76, spd: 80 },
    maxScore: 1500,
    photo:
      'https://lh3.googleusercontent.com/aida/ALJJyrD__0az4GBpnlwmxhaVf2QXCu4yrzPIse89kNpxXP972NAkwAiD_EZdU7LMJ4oAcOGok5CSwrOYfrHZ5JvrziGRTBaVpb-zri7LbvrOqpf2A2dzEPurpckw0Olzh_q2de7yn5flieS98w2m4YJ7tSJXMNow3b0YRf31PFvXldtcYSNXPMEtYFbf3baD648X7anGGO7jtV-DuHmT4Dvubg9HdMxuM945zBiVqL31YC-7b-Hlcg',
    color: 0x222222,
    accent: '#2A2A2A'
  },
  {
    level: 3,
    name: 'Mukesh Ambani',
    org: 'Reliance Industries',
    villain: 'Bandwidth Baron',
    specialName: 'Telecom Surge',
    skills: ['Telecom Surge', 'Titan Guard', 'Grid Impact'],
    stats: { atk: 85, def: 88, spd: 78 },
    maxScore: 2000,
    photo:
      'https://lh3.googleusercontent.com/aida/ALJJyrBYuZb5RMPeRGYEf34ICegY4FYRY0jRry4o0AYwXp-HZ0Ty1-HdnBlH3qvTipGK56zoO7rKYtHh1_A9UGFfMpcRtO0oqzAs9n_pp6VQDUPcIELbUm_lm4czQMclrSZq2jK4OI8HcVynmeDfuRdhveq83FspTUkDBY1aCHJ9L92XAJdjPazZbKwsWJRcTgtjpuLBp4jg5KiOm10h5DYMHkGx6KJ15PMoJIo0CXEw5fA6q-a0pPc',
    color: 0x333333,
    accent: '#3B3B3B'
  },
  {
    level: 4,
    name: 'Jensen Huang',
    org: 'NVIDIA',
    villain: 'Latency Phantom',
    specialName: 'CUDA Overclock',
    skills: ['Tensor Slash', 'Leather Armor', 'CUDA Overclock'],
    stats: { atk: 93, def: 84, spd: 90 },
    maxScore: 2500,
    photo:
      'https://lh3.googleusercontent.com/aida/ALJJyrA0A4HbwTZqbEeRb095I0FD-B5KsmvdtEA0Xrqxx4offaPxtn7w4nmx19PArA8ftAs4A0X1Xk62RAXUBp2kHLA7aM9EFx67HBpQaqDAHOixyHPlItOlKla0My7jXMhW2PD6eHi9-1ExvsKQ2yvRl3D-2DalvyKBTd_WE1SrNGjDqsRnO56CkxNjFrxBhqRrI8ijJJHhmQ0443iIW1L6QhSZQsa4EHHGQiVfk1rKvakWr5NL',
    color: 0x444444,
    accent: '#474747'
  },
  {
    level: 5,
    name: 'Elon Musk',
    org: 'SpaceX · Tesla',
    villain: 'The Singularity',
    specialName: 'Orbital Strike',
    skills: ['First Principles', 'Orbital Strike', 'X-Counter'],
    stats: { atk: 98, def: 92, spd: 95 },
    maxScore: 3000,
    photo:
      'https://lh3.googleusercontent.com/aida/ALJJyrDenLdSp1uPxy7TWOvgYX54i8_otMhuaLWd2BmY5TxeFlVoGVymGV21DQokWCBsSDqpKEWy1KgH4QrBL33-5De_7FjjjINSs_a9FVAHT6-F0lubxTOn8JyzpmM38PqJAsrYu9Xzso3vwxv_9maJQ2cU4SgprW0K9Q3da3qpJvRJGIuLsnr_OnyQ1Ejzvzz8bKdcumgOMkkzNWNc-M2KdJu-7uI8DfexJDZVFTa9SsPgefpj',
    color: 0x000000,
    accent: '#8A6508'
  }
];

export const MAX_TOTAL_SCORE = 10000;

/**
 * Compute earned card tier from actual game result.
 * - Defeated at Level 1: null (no card)
 * - Defeated at Level 2: Common (Mark Zuckerberg)
 * - Defeated at Level 3: Normal (Jeff Bezos)
 * - Defeated at Level 4: Unique (Mukesh Ambani)
 * - Defeated at Level 5: Rare (Jensen Huang)
 * - Won Level 5: Legendary Gold (Elon Musk)
 */
export function getEarnedCard(levelReached, outcome) {
  if (outcome === 'won' && levelReached === 5) {
    return {
      rarity: 'Legendary Gold',
      badge: 'LEGENDARY',
      gold: true,
      founder: FOUNDERS[4],
      levelLabel: 'LEVEL 05 · FINAL ROUND WIN',
      outcomeLabel: 'VICTORY · LVL 05'
    };
  }
  if (levelReached <= 1) {
    return null;
  }
  const map = {
    2: { rarity: 'Common', badge: 'COMMON', founder: FOUNDERS[0] },
    3: { rarity: 'Normal', badge: 'NORMAL', founder: FOUNDERS[1] },
    4: { rarity: 'Unique', badge: 'UNIQUE', founder: FOUNDERS[2] },
    5: { rarity: 'Rare', badge: 'RARE', founder: FOUNDERS[3] }
  };
  const entry = map[levelReached];
  if (!entry) return null;
  return {
    rarity: entry.rarity,
    badge: entry.badge,
    gold: false,
    founder: entry.founder,
    levelLabel: `LEVEL 0${levelReached} · DEFEATED`,
    outcomeLabel: `LVL 0${levelReached} · ${entry.badge}`
  };
}
