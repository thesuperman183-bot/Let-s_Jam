/**
 * Main application — orchestrates the complete game flow:
 * Start Screen → Game → Level Transitions → Game Over → Power Card → Post-Game
 */
import Phaser from 'phaser';
import html2canvas from 'html2canvas';
import GameScene from './scenes/GameScene.js';
import { api } from './services/api.js';
import { LEVELS } from './game/data.js';

// Game state managed outside Phaser for persistence across scenes
const gameState = {
  currentLevel: 1,
  totalScore: 0,
  villainsDefeated: 0,
  successfulHits: 0,
  playerName: null,
  playerAvatar: null,
  resultId: null,
  challengeId: null,
};

// DOM Elements
const screens = {
  start: document.getElementById('start-screen'),
  game: document.getElementById('game-screen'),
  transition: document.getElementById('transition-screen'),
  gameOver: document.getElementById('game-over-screen'),
  postGame: document.getElementById('post-game-screen'),
  loading: document.getElementById('loading-screen'),
};

// Phaser game instance
let phaserGame = null;
let gameScene = null;

function showScreen(screenId) {
  Object.values(screens).forEach(s => s && s.classList.remove('active'));
  const target = screens[screenId];
  if (target) target.classList.add('active');
}

function hideScreen(screenId) {
  const s = screens[screenId];
  if (s) s.classList.remove('active');
}

// ============================================
// START SCREEN
// ============================================
document.getElementById('start-btn').addEventListener('click', () => {
  startGame();
});

async function startGame() {
  showScreen('loading');

  if (phaserGame) {
    phaserGame.destroy(true, false);
    phaserGame = null;
  }

  const nameInput = document.getElementById('player-name-input');
  const enteredName = nameInput ? nameInput.value.trim() : '';
  if (enteredName) {
    localStorage.setItem('jammie_player_name', enteredName);
  }

  // Initialize game state
  gameState.currentLevel = 1;
  gameState.totalScore = 0;
  gameState.villainsDefeated = 0;
  gameState.successfulHits = 0;
  gameState.playerName = enteredName || localStorage.getItem('jammie_player_name') || null;
  gameState.playerAvatar = null;
  gameState.resultId = null;

  // Create Phaser game with deterministic 9:16 design size
  phaserGame = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: 'game-container',
    width: 390,
    height: 694,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [GameScene],
    physics: { default: 'arcade', arcade: { debug: false } },
    input: { touch: true, mouse: true },
  });

  phaserGame.events.once('ready', () => {
    gameScene = phaserGame.scene.getScene('GameScene');
    setupGameEvents();
    showScreen('game');
  });
}

function setupGameEvents() {
  gameScene.events.on('level-complete', handleLevelComplete);
  gameScene.events.on('game-over', handleGameOver);
}

// ============================================
// LEVEL TRANSITION
// ============================================
function handleLevelComplete(data) {
  gameState.currentLevel = data.level;
  gameState.totalScore = data.score;
  gameState.successfulHits = data.successfulHits;
  gameState.villainsDefeated += 1;

  gameScene.inputEnabled = false;

  showTransitionScreen(gameState.currentLevel);

  if (gameState.currentLevel >= 5) {
    setTimeout(() => {
      handleGameOver({ won: true, score: gameState.totalScore, level: 5 });
    }, 2500);
  } else {
    setTimeout(() => {
      startNextLevel();
    }, 2300);
  }
}

function showTransitionScreen(defeatedLevel) {
  const levelInfo = LEVELS[defeatedLevel - 1];
  const transitionText = document.getElementById('transition-text');
  transitionText.textContent = levelInfo
    ? `${levelInfo.villain} absorbed into the jam!`
    : 'Keep jamming!';

  showScreen('transition');

  const jarLid = document.querySelector('.jam-jar-open .jar-lid');
  const jamLiquid = document.querySelector('.jam-liquid');
  const villainText = document.querySelector('.defeated-villain');

  if (jarLid) {
    jarLid.style.transition = 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
    jarLid.style.transform = 'rotate(-60deg) translateY(-20px)';
  }
  if (jamLiquid) {
    jamLiquid.style.transition = 'opacity 0.4s ease 0.3s';
    jamLiquid.style.opacity = '1';
  }
  if (villainText) {
    villainText.textContent = levelInfo ? levelInfo.villain.toUpperCase() : 'VILLAIN';
    villainText.style.transition = 'transform 0.8s ease 0.5s, opacity 0.8s ease 0.5s';
    villainText.style.transform = 'translateY(-120px) scale(0.3)';
    villainText.style.opacity = '0';
  }
}

function startNextLevel() {
  hideScreen('transition');

  const jarLid = document.querySelector('.jam-jar-open .jar-lid');
  const jamLiquid = document.querySelector('.jam-liquid');
  const villainText = document.querySelector('.defeated-villain');
  if (jarLid) { jarLid.style.transform = ''; jarLid.style.transition = ''; }
  if (jamLiquid) { jamLiquid.style.opacity = ''; jamLiquid.style.transition = ''; }
  if (villainText) { villainText.style.transform = ''; villainText.style.opacity = ''; villainText.style.transition = ''; }

  if (phaserGame) {
    phaserGame.destroy(true, false);
    phaserGame = null;
  }

  const nextLevel = gameState.currentLevel + 1;
  gameState.currentLevel = nextLevel;

  phaserGame = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: 'game-container',
    width: 390,
    height: 694,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [],
    physics: { default: 'arcade', arcade: { debug: false } },
    input: { touch: true, mouse: true },
  });

  phaserGame.events.once('ready', () => {
    gameScene = phaserGame.scene.add('GameScene', GameScene, true, {
      startLevel: nextLevel,
      totalScore: gameState.totalScore,
      successfulHits: gameState.successfulHits,
      villainsDefeated: gameState.villainsDefeated,
    });
    setupGameEvents();
    showScreen('game');
  });
}

// ============================================
// GAME OVER
// ============================================
async function handleGameOver(data) {
  if (phaserGame) {
    phaserGame.destroy(true, false);
    phaserGame = null;
  }

  gameState.totalScore = data.score;
  gameState.currentLevel = data.level;

  if (data.won) {
    showWinScreen();
  } else {
    showLossScreen(data);
  }

  showScreen('gameOver');

  const continueBtn = document.getElementById('continue-to-post-btn');
  if (continueBtn) {
    continueBtn.onclick = () => showPostGameScreen();
  }

  // Persist player and result to API (with automatic mock fallback)
  try {
    const rarityMap = { 2: 'COMMON', 3: 'NORMAL', 4: 'UNIQUE', 5: 'RARE' };
    const rarity = data.won ? 'LEGENDARY' : (rarityMap[data.level] || 'NONE');
    const player = await api.createPlayer({
      name: gameState.playerName || 'Anonymous Jammer',
    });
    const result = await api.submitResult({
      playerId: player.id,
      score: gameState.totalScore,
      levelReached: gameState.currentLevel,
      maxLevel: 5,
      rarity,
    });
    gameState.resultId = result.id;
  } catch (err) {
    console.warn('Could not save result:', err);
  }
}

function showWinScreen() {
  document.getElementById('game-over-loss').classList.add('hidden');
  document.getElementById('game-over-win').classList.remove('hidden');
  document.getElementById('power-card-container').classList.remove('hidden');
  showGoldenCard();
}

function showLossScreen(data) {
  document.getElementById('game-over-loss').classList.remove('hidden');
  document.getElementById('game-over-win').classList.add('hidden');

  const finalScoreEl = document.getElementById('final-score-loss');
  finalScoreEl.textContent = data.score;

  // Level 1 loss: no card, just replay
  if (data.level <= 1) {
    document.getElementById('power-card-container').classList.add('hidden');
    document.getElementById('replay-btn').onclick = () => startGame();
  } else {
    showPowerCard(data);
  }
}

const STITCH_TIERS = {
  common: {
    levelLabel: 'LEVEL 01 · DEFEATED / CLEAR',
    outcome: 'LVL 01 · COMMON',
    rarity: 'COMMON',
    name: 'Mark Zuckerberg',
    photo: 'https://lh3.googleusercontent.com/aida/ALJJyrBA68mmV5rCWIc1udKC2Pms6Ja9LT8IXdXuuZjA3r-nftZ0sueLM5sTG7E2rVGlkPZDzjYvt-kWXIU3HnuJ1E19PP_OQIq1NkOm0m2CrTVipFHUfZ7G32OOkVWjN7Zfwxbi3aC8EOK4RmE4uTaaRQw5LlSYyHKG-yp4WWX7FRxJz35aMskPBW6uXlVLELSGhvO5TXcLuXtWcSGApSNLvbKXPd35dXsTYmFchqLw5KSEnU9j',
    networth: '$178B',
    org: 'Meta',
    skills: ['Grapple Lock', 'Hoodie Dash', 'VR Counter'],
    atk: 74,
    def: 70,
    spd: 82,
    gold: false
  },
  normal: {
    levelLabel: 'LEVEL 02 · DUEL CARD',
    outcome: 'LVL 02 · NORMAL',
    rarity: 'NORMAL',
    name: 'Jeff Bezos',
    photo: 'https://lh3.googleusercontent.com/aida/ALJJyrD__0az4GBpnlwmxhaVf2QXCu4yrzPIse89kNpxXP972NAkwAiD_EZdU7LMJ4oAcOGok5CSwrOYfrHZ5JvrziGRTBaVpb-zri7LbvrOqpf2A2dzEPurpckw0Olzh_q2de7yn5flieS98w2m4YJ7tSJXMNow3b0YRf31PFvXldtcYSNXPMEtYFbf3baD648X7anGGO7jtV-DuHmT4Dvubg9HdMxuM945zBiVqL31YC-7b-Hlcg',
    networth: '$196B',
    org: 'Amazon · Blue Origin',
    skills: ['Prime Strike', 'Orbital Drop', 'Two-Day Rush'],
    atk: 80,
    def: 76,
    spd: 80,
    gold: false
  },
  unique: {
    levelLabel: 'LEVEL 03 · DUEL CARD',
    outcome: 'LVL 03 · UNIQUE',
    rarity: 'UNIQUE',
    name: 'Mukesh Ambani',
    photo: 'https://lh3.googleusercontent.com/aida/ALJJyrBYuZb5RMPeRGYEf34ICegY4FYRY0jRry4o0AYwXp-HZ0Ty1-HdnBlH3qvTipGK56zoO7rKYtHh1_A9UGFfMpcRtO0oqzAs9n_pp6VQDUPcIELbUm_lm4czQMclrSZq2jK4OI8HcVynmeDfuRdhveq83FspTUkDBY1aCHJ9L92XAJdjPazZbKwsWJRcTgtjpuLBp4jg5KiOm10h5DYMHkGx6KJ15PMoJIo0CXEw5fA6q-a0pPc',
    networth: '$116B',
    org: 'Reliance Industries',
    skills: ['Telecom Surge', 'Titan Guard', 'Grid Impact'],
    atk: 85,
    def: 88,
    spd: 78,
    gold: false
  },
  rare: {
    levelLabel: 'LEVEL 04 · DUEL CARD',
    outcome: 'LVL 04 · RARE',
    rarity: 'RARE',
    name: 'Jensen Huang',
    photo: 'https://lh3.googleusercontent.com/aida/ALJJyrA0A4HbwTZqbEeRb095I0FD-B5KsmvdtEA0Xrqxx4offaPxtn7w4nmx19PArA8ftAs4A0X1Xk62RAXUBp2kHLA7aM9EFx67HBpQaqDAHOixyHPlItOlKla0My7jXMhW2PD6eHi9-1ExvsKQ2yvRl3D-2DalvyKBTd_WE1SrNGjDqsRnO56CkxNjFrxBhqRrI8ijJJHhmQ0443iIW1L6QhSZQsa4EHHGQiVfk1rKvakWr5NL',
    networth: '$108B',
    org: 'NVIDIA',
    skills: ['Tensor Slash', 'Leather Armor', 'CUDA Overclock'],
    atk: 93,
    def: 84,
    spd: 90,
    gold: false
  },
  legendary: {
    levelLabel: 'LEVEL 05 · FINAL ROUND WIN',
    outcome: 'VICTORY · LVL 05',
    rarity: 'LEGENDARY',
    name: 'Elon Musk',
    photo: 'https://lh3.googleusercontent.com/aida/ALJJyrDenLdSp1uPxy7TWOvgYX54i8_otMhuaLWd2BmY5TxeFlVoGVymGV21DQokWCBsSDqpKEWy1KgH4QrBL33-5De_7FjjjINSs_a9FVAHT6-F0lubxTOn8JyzpmM38PqJAsrYu9Xzso3vwxv_9maJQ2cU4SgprW0K9Q3da3qpJvRJGIuLsnr_OnyQ1Ejzvzz8bKdcumgOMkkzNWNc-M2KdJu-7uI8DfexJDZVFTa9SsPgefpj',
    networth: '$242B',
    org: 'SpaceX · Tesla',
    skills: ['First Principles', 'Orbital Strike', 'X-Counter'],
    atk: 98,
    def: 92,
    spd: 95,
    gold: true
  }
};

function applyStitchTier(tierKey) {
  const t = STITCH_TIERS[tierKey] || STITCH_TIERS.legendary;
  const powerCard = document.getElementById('power-card');
  const cardLevelLabel = document.getElementById('card-level-label');
  const cardRarityBadge = document.getElementById('card-rarity-badge');
  const cardRarityText = document.getElementById('card-rarity-text');
  const outcomeBadge = document.getElementById('outcome-badge');
  const outcomeBadgeText = document.getElementById('outcome-badge-text');
  const ceoName = document.getElementById('ceo-name');
  const ceoPhoto = document.getElementById('ceo-photo');
  const ceoNetworth = document.getElementById('ceo-networth');
  const ceoOrg = document.getElementById('ceo-org');
  const ceoSkills = document.getElementById('ceo-skills');
  const statAtk = document.getElementById('stat-atk');
  const statDef = document.getElementById('stat-def');
  const statSpd = document.getElementById('stat-spd');
  const playerPhotoSlot = document.getElementById('player-photo-slot');

  cardLevelLabel.textContent = t.levelLabel;
  cardRarityText.textContent = t.rarity;
  outcomeBadgeText.textContent = t.outcome;
  ceoName.textContent = t.name;
  ceoPhoto.src = t.photo;
  ceoPhoto.alt = `${t.name} monochrome portrait`;
  ceoNetworth.textContent = t.networth;
  ceoOrg.textContent = t.org;
  statAtk.textContent = String(t.atk);
  statDef.textContent = String(t.def);
  statSpd.textContent = String(t.spd);

  ceoSkills.innerHTML = '';
  t.skills.forEach((skill) => {
    const span = document.createElement('span');
    span.className = 'px-gutter-sm py-gutter-xs bg-light-surface-container-lowest border border-light-outline-variant rounded-sm font-mono text-label-sm text-light-on-surface';
    span.textContent = skill;
    ceoSkills.appendChild(span);
  });

  if (t.gold) {
    powerCard.className = 'power-card bg-light-gold-surface text-light-on-gold-surface border-2 border-light-gold-accent rounded-md p-gutter-lg flex flex-col gap-gutter-md';
    cardLevelLabel.className = 'block font-mono text-label-sm text-light-gold-accent';
    cardRarityBadge.className = 'shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-gold-accent text-light-on-gold-accent rounded-sm';
    outcomeBadge.className = 'shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-gold-accent text-light-on-gold-accent rounded-sm';
    playerPhotoSlot.className = 'cursor-pointer relative aspect-square bg-light-surface-container-lowest border-2 border-dashed border-light-gold-accent rounded flex flex-col items-center justify-center gap-gutter-xs overflow-hidden text-center p-gutter-sm hover:bg-light-surface-container-low';
    ceoPhoto.parentElement.className = 'relative aspect-square bg-light-surface-container-lowest border-2 border-light-gold-accent rounded overflow-hidden';
  } else {
    powerCard.className = 'power-card bg-light-surface-container-lowest text-light-on-surface border-2 border-light-primary rounded-md p-gutter-lg flex flex-col gap-gutter-md';
    cardLevelLabel.className = 'block font-mono text-label-sm text-light-on-surface-variant';
    cardRarityBadge.className = 'shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-primary text-light-on-primary rounded-sm';
    outcomeBadge.className = 'shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-surface-container-highest text-light-on-surface border border-light-primary rounded-sm';
    playerPhotoSlot.className = 'cursor-pointer relative aspect-square bg-light-surface-container-low border-2 border-dashed border-light-primary rounded flex flex-col items-center justify-center gap-gutter-xs overflow-hidden text-center p-gutter-sm hover:bg-light-surface-container';
    ceoPhoto.parentElement.className = 'relative aspect-square bg-light-surface-container-lowest border-2 border-light-primary rounded overflow-hidden';
  }

  document.querySelectorAll('.tier-tab').forEach((btn) => {
    const active = btn.dataset.tier === tierKey;
    if (active && t.gold) {
      btn.className = 'tier-tab bg-light-gold-accent text-light-on-gold-accent rounded-sm py-gutter-xs text-center font-mono text-label-sm';
    } else if (active) {
      btn.className = 'tier-tab bg-light-primary text-light-on-primary rounded-sm py-gutter-xs text-center font-mono text-label-sm';
    } else {
      btn.className = 'tier-tab bg-light-surface-container text-light-on-surface-variant rounded-sm py-gutter-xs text-center font-mono text-label-sm';
    }
  });
}

function bindPowerCardActions(container) {
  document.querySelectorAll('.tier-tab').forEach((btn) => {
    btn.onclick = () => applyStitchTier(btn.dataset.tier);
  });

  setupAvatarUpload();

  document.getElementById('btn-share-card').onclick = sharePowerCard;
  document.getElementById('btn-share-game').onclick = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    const fb = document.getElementById('action-feedback');
    fb.textContent = 'Game link copied to clipboard';
    fb.hidden = false;
    setTimeout(() => { fb.hidden = true; }, 2400);
  };
  document.getElementById('btn-replay').onclick = () => {
    container.classList.add('hidden');
    startGame();
  };
}

function showPowerCard(data) {
  const container = document.getElementById('power-card-container');
  container.classList.remove('hidden');

  const tierMap = { 2: 'common', 3: 'normal', 4: 'unique', 5: 'rare' };
  const tierKey = tierMap[data.level] || 'common';
  applyStitchTier(tierKey);
  bindPowerCardActions(container);
}

function setupAvatarUpload() {
  const input = document.getElementById('player-photo-input');
  const preview = document.getElementById('player-photo-preview');
  const icon = document.getElementById('player-photo-icon');
  const label = document.getElementById('player-photo-label');
  if (!input) return;

  input.onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      preview.src = ev.target.result;
      preview.hidden = false;
      if (icon) icon.hidden = true;
      if (label) label.hidden = true;
      gameState.playerAvatar = ev.target.result;
    };
    reader.readAsDataURL(file);
  };
}

// ============================================
// POWER CARD GENERATION
// ============================================
async function downloadPowerCard() {
  const card = document.querySelector('.power-card');
  if (!card) return;
  try {
    const canvas = await html2canvas(card, { scale: 2, backgroundColor: '#000000', useCORS: true });
    const link = document.createElement('a');
    link.download = `jammie-power-card-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Card downloaded!');
  } catch (err) {
    console.error('Download failed:', err);
    showToast('Download failed.');
  }
}

async function sharePowerCard() {
  const card = document.querySelector('.power-card');
  if (!card) return;
  try {
    const canvas = await html2canvas(card, { scale: 2, backgroundColor: '#000000', useCORS: true });
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const file = new File([blob], 'jammie-power-card.png', { type: 'image/png' });

    if (navigator.share && navigator.canShare({ files: [file] })) {
      await navigator.share({ title: 'My Jammie Power Card', files: [file] });
      showToast('Shared!');
    } else {
      const link = document.createElement('a');
      link.download = 'jammie-power-card.png';
      link.href = URL.createObjectURL(blob);
      link.click();
      showToast('Saved. Share from your gallery!');
    }
  } catch (err) {
    console.error('Share failed:', err);
    showToast('Share failed. Card downloaded instead.');
    downloadPowerCard();
  }
}

// ============================================
// POST-GAME SCREEN
// ============================================
async function showPostGameScreen() {
  hideScreen('gameOver');
  showScreen('postGame');

  const challengeText = document.getElementById('challenge-text');
  challengeText.textContent = `Can you beat ${gameState.playerName || 'this jammer'}'s score of ${gameState.totalScore}?`;

  // Share power card button (uses power card if present, else golden card)
  document.getElementById('share-power-card-btn').onclick = () => sharePowerCard();

  // "Challenge a Friend" action toggles the challenge section
  const challengeToggle = document.getElementById('copy-challenge-btn');
  const challengeSection = document.getElementById('challenge-section');
  challengeToggle.onclick = () => {
    challengeSection.classList.toggle('hidden');
    if (challengeSection.classList.contains('hidden')) {
      challengeToggle.textContent = 'Challenge a Friend';
    } else {
      challengeToggle.textContent = 'Close Challenge';
    }
  };

  // Copy challenge link (inside challenge section)
  const copyChallengeLinkBtn = document.getElementById('copy-challenge-link-btn');
  copyChallengeLinkBtn.onclick = async () => {
    try {
      const challengeData = {
        originatorId: gameState.resultId || `local_${Date.now()}`,
        originatorName: gameState.playerName || 'A Jammer',
        originatorScore: gameState.totalScore,
        message: `Can you beat ${gameState.playerName || 'my'}'s score of ${gameState.totalScore}?`,
      };
      const challenge = await api.createChallenge(challengeData);
      gameState.challengeId = challenge.id;
      await navigator.clipboard.writeText(challenge.url);
      showToast('Challenge link copied!');
    } catch (err) {
      console.error('Challenge failed:', err);
      const localUrl = `${location.origin}${location.pathname}?c=local_${Date.now()}&s=${gameState.totalScore}&n=${encodeURIComponent(gameState.playerName || 'Jammer')}`;
      await navigator.clipboard.writeText(localUrl);
      showToast('Local challenge link copied!');
    }
  };

  // Waitlist form
  const waitlistForm = document.getElementById('waitlist-form');
  waitlistForm.onsubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById('waitlist-name').value.trim();
    const email = document.getElementById('waitlist-email').value.trim();
    try {
      await api.submitWaitlist({ name, email });
      const msg = document.getElementById('waitlist-message');
      msg.textContent = 'Welcome to the Jammie waitlist!';
      msg.classList.remove('hidden');
      waitlistForm.reset();
    } catch (err) {
      const msg = document.getElementById('waitlist-message');
      msg.textContent = 'Something went wrong. Try again.';
      msg.classList.remove('hidden');
      msg.style.color = '#ff4444';
    }
  };

  document.getElementById('play-again-btn').onclick = () => startGame();
}

// ============================================
// GOLDEN CARD (win flow)
// ============================================
function showGoldenCard() {
  const cardContainer = document.getElementById('power-card-container');
  cardContainer.classList.remove('hidden');

  applyStitchTier('legendary');
  bindPowerCardActions(cardContainer);

  document.getElementById('view-golden-card-btn').onclick = () => {
    cardContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
}

// ============================================
// UTILITIES
// ============================================
function showToast(message) {
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%);
    background: #000; color: #fff; padding: 12px 24px; border-radius: 8px;
    border: 1px solid #fff; z-index: 1000; font-family: monospace; font-size: 14px;
    animation: toast-in 0.3s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toast-out 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

const style = document.createElement('style');
style.textContent = `
  @keyframes toast-in { from { opacity: 0; transform: translateX(-50%) translateY(20px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
  @keyframes toast-out { from { opacity: 1; } to { opacity: 0; transform: translateX(-50%) translateY(-20px); } }
`;
document.head.appendChild(style);

// ============================================
// URL CHALLENGE PARAMETERS
// ============================================
async function checkForChallenge() {
  const params = new URLSearchParams(window.location.search);
  const challengeId = params.get('c');
  const banner = document.getElementById('challenge-banner');
  if (challengeId) {
    gameState.challengeId = challengeId;
    try {
      const challenge = await api.getChallenge(challengeId);
      if (banner && challenge && challenge.message) {
        banner.textContent = challenge.message;
        return;
      }
    } catch {
      // Fallback to URL params if challenge not in mock/backend
    }
    const name = params.get('n');
    const score = params.get('s');
    if (banner && (name || score)) {
      banner.textContent = `Can you beat ${name || 'this jammer'}'s score of ${score || 0}?`;
    }
  }
}

// ============================================
// INIT
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  const savedName = localStorage.getItem('jammie_player_name');
  const nameInput = document.getElementById('player-name-input');
  if (savedName && nameInput) nameInput.value = savedName;
  checkForChallenge();
  showScreen('start');
});

document.addEventListener('touchmove', (e) => {
  if (e.target.closest('#game-container')) e.preventDefault();
}, { passive: false });

document.getElementById('game-container')?.addEventListener('contextmenu', e => e.preventDefault());
