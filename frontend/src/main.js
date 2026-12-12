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

function showPowerCard(data) {
  const container = document.getElementById('power-card-container');
  container.classList.remove('hidden');

  const rarityMap = { 2: 'COMMON', 3: 'NORMAL', 4: 'UNIQUE', 5: 'RARE' };
  const rarity = rarityMap[data.level] || 'COMMON';
  const levelInfo = LEVELS[data.level - 1];

  // Populate card
  const rarityEl = document.getElementById('card-rarity');
  rarityEl.textContent = rarity;
  rarityEl.className = `rarity-label ${rarity.toLowerCase()}`;
  document.getElementById('founder-name').textContent = levelInfo.founder;
  document.getElementById('founder-title').textContent = `Defeated by ${levelInfo.villain}`;
  document.getElementById('card-score').textContent = data.score;
  document.getElementById('card-level').textContent = data.level;
  document.getElementById('card-rarity-text').textContent = rarity;

  // Attribute bars
  const bars = document.querySelectorAll('.attribute .bar-fill-short');
  bars.forEach((bar) => {
    const val = Math.floor(60 + Math.random() * 40);
    bar.style.width = `${val}%`;
  });

  // Tagline
  const taglines = {
    'Mark Zuckerberg': 'The attention economy just met its match.',
    'Jeff Bezos': 'One-click domination, delivered.',
    'Mukesh Ambani': 'Data is the new oil — and I own the refinery.',
    'Jensen Huang': 'The more you compute, the more you win.',
    'Elon Musk': 'Mars is a fixer-upper. Let me build the rocket.',
  };
  document.getElementById('card-tagline').textContent = taglines[levelInfo.founder] || 'Keep jamming!';

  const card = container.querySelector('.power-card');
  card.className = 'power-card';
  card.classList.add(`rarity-${rarity.toLowerCase()}`);

  setupAvatarUpload();

  document.getElementById('download-card-btn').onclick = downloadPowerCard;
  document.getElementById('share-card-btn').onclick = sharePowerCard;

  document.getElementById('replay-btn').onclick = () => {
    container.classList.add('hidden');
    startGame();
  };
}

function setupAvatarUpload() {
  const input = document.getElementById('avatar-input');
  const preview = document.getElementById('player-photo-preview');
  const btn = document.getElementById('upload-avatar-btn');

  btn.onclick = () => input.click();
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      preview.style.backgroundImage = `url(${ev.target.result})`;
      preview.style.backgroundSize = 'cover';
      preview.style.backgroundPosition = 'center';
      preview.textContent = '';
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
  // Build golden legendary card data for level 5 victory
  const cardContainer = document.getElementById('power-card-container');
  cardContainer.classList.remove('hidden');

  const rarityEl = document.getElementById('card-rarity');
  rarityEl.textContent = 'LEGENDARY';
  rarityEl.className = 'rarity-label legendary';

  const levelInfo = LEVELS[4]; // level 5 founder
  document.getElementById('founder-name').textContent = 'YOU (Ultimate Jammer)';
  document.getElementById('founder-title').textContent = 'All villains defeated!';
  document.getElementById('card-score').textContent = gameState.totalScore;
  document.getElementById('card-level').textContent = 5;
  document.getElementById('card-rarity-text').textContent = 'LEGENDARY';

  const bars = document.querySelectorAll('.attribute .bar-fill-short');
  bars.forEach((bar) => {
    bar.style.width = '95%';
  });

  document.getElementById('card-tagline').textContent = 'I AM THE ULTIMATE JAM!';
  cardContainer.querySelector('.card-footer p').textContent = 'I GOT MY JAM. CAN YOU BEAT ME?';

  const card = cardContainer.querySelector('.power-card');
  card.className = 'power-card';
  card.classList.add('rarity-legendary');

  setupAvatarUpload();
  document.getElementById('download-card-btn').onclick = downloadPowerCard;
  document.getElementById('share-card-btn').onclick = sharePowerCard;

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
