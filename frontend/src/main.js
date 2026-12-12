import './styles/app.css';
import html2canvas from 'html2canvas';
import { FOUNDERS, MAX_TOTAL_SCORE, getEarnedCard } from './data/gameData.js';
import { createFightGame } from './game/createGame.js';
import { api } from './services/api.js';

const state = {
  playerId: null,
  playerName: 'Player',
  playerPhoto: null,
  currentLevel: 1,
  totalScore: 0,
  resultId: null,
  game: null
};

const screens = {
  landing: document.getElementById('screen-landing'),
  game: document.getElementById('screen-game'),
  transition: document.getElementById('screen-transition'),
  results: document.getElementById('screen-results')
};

function showScreen(name) {
  Object.values(screens).forEach((el) => el.classList.remove('active'));
  screens[name]?.classList.add('active');
}

function showFeedback(el, msg, isError = false) {
  el.textContent = msg;
  el.style.color = isError ? '#BA1A1A' : '#474747';
  el.hidden = false;
  setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

// ============================================
// INIT & URL PARAMS (?challenge= / ?result=)
// ============================================
async function init() {
  const params = new URLSearchParams(window.location.search);
  const challengeId = params.get('challenge');
  const resultId = params.get('result');

  if (challengeId) {
    try {
      const challenge = await api.getChallenge(challengeId);
      const banner = document.getElementById('challenge-banner');
      const text = document.getElementById('challenge-banner-text');
      text.textContent = `${challenge.player_name} scored ${challenge.score}. Can you beat it?`;
      banner.classList.remove('hidden');
    } catch {
      // Challenge not found or offline — allow normal play
    }
  }

  if (resultId) {
    try {
      const result = await api.getResult(resultId);
      state.playerName = result.player_name;
      state.totalScore = result.score;
      state.resultId = result.id;
      renderResults(result.level_reached, result.outcome);
      return;
    } catch {
      // Fall back to landing screen
    }
  }

  document.getElementById('btn-play-now').onclick = startNewGame;
  document.getElementById('btn-replay').onclick = () => showScreen('landing');
  document.getElementById('btn-replay-nocard').onclick = () => showScreen('landing');
  setupWaitlistForm();
}

// ============================================
// GAMEPLAY FLOW
// ============================================
async function startNewGame() {
  const input = document.getElementById('player-name-input');
  state.playerName = (input.value || '').trim().slice(0, 24) || 'Guest Jammer';
  state.currentLevel = 1;
  state.totalScore = 0;
  state.resultId = null;

  try {
    const player = await api.createPlayer({
      name: state.playerName,
      photo_url: state.playerPhoto || undefined
    });
    state.playerId = player.id;
  } catch {
    state.playerId = crypto.randomUUID();
  }

  launchLevel(1);
}

function launchLevel(level) {
  state.currentLevel = level;
  const founder = FOUNDERS[level - 1];

  document.getElementById('hud-level').textContent = `LVL 0${level}/05 · ${founder.name.toUpperCase()}`;
  document.getElementById('hud-enemy-name').textContent = founder.villain.toUpperCase();
  document.getElementById('hud-score').textContent = `SCORE: ${state.totalScore}`;

  showScreen('game');

  if (state.game) {
    state.game.destroy(true);
    state.game = null;
  }

  state.game = createFightGame('phaser-container', level, {
    onHudUpdate: ({ playerHp, enemyHp, levelScore, specialReady }) => {
      document.getElementById('hud-player-hp-bar').style.width = `${playerHp}%`;
      document.getElementById('hud-player-hp-text').textContent = `${playerHp}%`;
      document.getElementById('hud-enemy-hp-bar').style.width = `${enemyHp}%`;
      document.getElementById('hud-enemy-hp-text').textContent = `${enemyHp}%`;
      const displayScore = Math.min(MAX_TOTAL_SCORE, state.totalScore + levelScore);
      document.getElementById('hud-score').textContent = `SCORE: ${displayScore}`;

      const specialBtn = document.getElementById('btn-special');
      specialBtn.style.opacity = specialReady ? '1' : '0.55';
    },
    onLevelEnd: ({ won, level: lvl, levelScore }) => {
      state.totalScore = Math.min(MAX_TOTAL_SCORE, state.totalScore + levelScore);
      if (state.game) {
        state.game.destroy(true);
        state.game = null;
      }

      if (won && lvl < 5) {
        showTransition(lvl + 1);
      } else {
        finishGame(lvl, won ? 'won' : 'lost');
      }
    }
  });

  const scene = () => state.game?.scene?.getScene('FightScene');
  document.getElementById('btn-punch').onclick = () => scene()?.triggerPlayerAttack('punch');
  document.getElementById('btn-kick').onclick = () => scene()?.triggerPlayerAttack('kick');
  document.getElementById('btn-special').onclick = () => scene()?.triggerPlayerAttack('special');
}

function showTransition(nextLevel) {
  document.getElementById('transition-title').textContent = "IT'S A JAM!";
  document.getElementById('transition-subtitle').textContent = `KEEP JAMMING · LEVEL 0${nextLevel}`;
  showScreen('transition');
  setTimeout(() => launchLevel(nextLevel), 1600);
}

async function finishGame(levelReached, outcome) {
  const founder = FOUNDERS[levelReached - 1] || FOUNDERS[0];
  const villainsDefeated = outcome === 'won' ? 5 : Math.max(0, levelReached - 1);

  try {
    const saved = await api.saveResult({
      player_id: state.playerId || crypto.randomUUID(),
      player_name: state.playerName,
      level_reached: levelReached,
      founder_reached: founder.name,
      score: state.totalScore,
      villains_defeated: villainsDefeated,
      outcome
    });
    state.resultId = saved.id;
  } catch {
    // Offline / backend unavailable — still show earned Power Card
  }

  renderResults(levelReached, outcome);
}

// ============================================
// RESULTS & STITCH POWER CARD
// ============================================
function renderResults(levelReached, outcome) {
  showScreen('results');
  const cardData = getEarnedCard(levelReached, outcome);

  const noCardPanel = document.getElementById('no-card-panel');
  const cardMain = document.getElementById('power-card-main');
  const outcomeBadge = document.getElementById('outcome-badge');
  const outcomeBadgeText = document.getElementById('outcome-badge-text');

  if (!cardData) {
    noCardPanel.classList.remove('hidden');
    cardMain.classList.add('hidden');
    outcomeBadge.className = 'shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-surface-container-highest text-light-on-surface border border-light-primary rounded-sm';
    outcomeBadgeText.textContent = 'DEFEAT · LVL 01';
    document.getElementById('no-card-score').textContent = `SCORE: ${state.totalScore}`;
    return;
  }

  noCardPanel.classList.add('hidden');
  cardMain.classList.remove('hidden');

  const { founder, badge, gold, levelLabel, outcomeLabel } = cardData;
  const powerCard = document.getElementById('power-card');
  const cardLevelLabel = document.getElementById('card-level-label');
  const cardRarityBadge = document.getElementById('card-rarity-badge');
  const playerPhotoSlot = document.getElementById('player-photo-slot');
  const ceoPhotoFrame = document.getElementById('ceo-photo-frame');

  cardLevelLabel.textContent = levelLabel;
  document.getElementById('card-rarity-text').textContent = badge;
  outcomeBadgeText.textContent = outcomeLabel;
  document.getElementById('ceo-name').textContent = founder.name;
  document.getElementById('ceo-photo').src = founder.photo;
  document.getElementById('ceo-photo').alt = `${founder.name} portrait`;
  document.getElementById('card-score').textContent = String(state.totalScore);
  document.getElementById('ceo-org').textContent = founder.org;
  document.getElementById('stat-atk').textContent = String(founder.stats.atk);
  document.getElementById('stat-def').textContent = String(founder.stats.def);
  document.getElementById('stat-spd').textContent = String(founder.stats.spd);
  document.getElementById('card-player-name').textContent = state.playerName.toUpperCase();

  const skillsEl = document.getElementById('ceo-skills');
  skillsEl.innerHTML = '';
  founder.skills.forEach((skill) => {
    const span = document.createElement('span');
    span.className = 'px-gutter-sm py-gutter-xs bg-light-surface-container-lowest border border-light-outline-variant rounded-sm font-mono text-label-sm text-light-on-surface';
    span.textContent = skill;
    skillsEl.appendChild(span);
  });

  if (gold) {
    powerCard.className = 'bg-light-gold-surface text-light-on-gold-surface border-2 border-light-gold-accent rounded-md p-gutter-lg flex flex-col gap-gutter-md';
    cardLevelLabel.className = 'block font-mono text-label-sm text-light-gold-accent';
    cardRarityBadge.className = 'shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-gold-accent text-light-on-gold-accent rounded-sm';
    outcomeBadge.className = 'shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-gold-accent text-light-on-gold-accent rounded-sm';
    playerPhotoSlot.className = 'cursor-pointer relative aspect-square bg-light-surface-container-lowest border-2 border-dashed border-light-gold-accent rounded flex flex-col items-center justify-center gap-gutter-xs overflow-hidden text-center p-gutter-sm';
    ceoPhotoFrame.className = 'relative aspect-square bg-light-surface-container-lowest border-2 border-light-gold-accent rounded overflow-hidden';
  } else {
    powerCard.className = 'bg-light-surface-container-lowest text-light-on-surface border-2 border-light-primary rounded-md p-gutter-lg flex flex-col gap-gutter-md';
    cardLevelLabel.className = 'block font-mono text-label-sm text-light-on-surface-variant';
    cardRarityBadge.className = 'shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-primary text-light-on-primary rounded-sm';
    outcomeBadge.className = 'shrink-0 inline-flex items-center justify-center px-gutter-sm py-gutter-xs bg-light-surface-container-highest text-light-on-surface border border-light-primary rounded-sm';
    playerPhotoSlot.className = 'cursor-pointer relative aspect-square bg-light-surface-container-low border-2 border-dashed border-light-primary rounded flex flex-col items-center justify-center gap-gutter-xs overflow-hidden text-center p-gutter-sm';
    ceoPhotoFrame.className = 'relative aspect-square bg-light-surface-container-lowest border-2 border-light-primary rounded overflow-hidden';
  }

  setupPhotoUpload();
  document.getElementById('btn-share-card').onclick = sharePowerCard;
  document.getElementById('btn-challenge-friend').onclick = createChallengeLink;
}

function setupPhotoUpload() {
  const input = document.getElementById('player-photo-input');
  const preview = document.getElementById('player-photo-preview');
  const icon = document.getElementById('player-photo-icon');
  const label = document.getElementById('player-photo-label');
  const feedback = document.getElementById('action-feedback');

  input.onchange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showFeedback(feedback, 'Please select a valid image file.', true);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showFeedback(feedback, 'Image must be under 2MB.', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      state.playerPhoto = ev.target.result;
      preview.src = ev.target.result;
      preview.hidden = false;
      icon.hidden = true;
      label.hidden = true;
    };
    reader.readAsDataURL(file);
  };
}

async function sharePowerCard() {
  const card = document.getElementById('power-card');
  const feedback = document.getElementById('action-feedback');
  try {
    const canvas = await html2canvas(card, { scale: 2, useCORS: true, backgroundColor: null });
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const file = new File([blob], 'jammie-power-card.png', { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: "Let's Jam — Power Card",
        text: `I scored ${state.totalScore} in Let's Jam!`,
        files: [file]
      });
      showFeedback(feedback, 'Power Card shared!');
      return;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jammie-power-card-${Date.now()}.png`;
    a.click();
    URL.revokeObjectURL(url);
    showFeedback(feedback, 'Power Card PNG downloaded!');
  } catch {
    showFeedback(feedback, 'Could not export Power Card image.', true);
  }
}

async function createChallengeLink() {
  const feedback = document.getElementById('action-feedback');
  try {
    const challenge = await api.createChallenge({
      player_name: state.playerName,
      score: state.totalScore,
      result_id: state.resultId || undefined
    });
    const url = `${window.location.origin}/?challenge=${encodeURIComponent(challenge.id)}`;
    if (navigator.share) {
      await navigator.share({
        title: "Beat my Let's Jam score!",
        text: `${state.playerName} scored ${state.totalScore}. Can you beat it?`,
        url
      }).catch(() => {});
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
    }
    showFeedback(feedback, `Challenge link ready: ${url}`);
  } catch (err) {
    showFeedback(feedback, err.message || 'Failed to create challenge link.', true);
  }
}

function setupWaitlistForm() {
  const form = document.getElementById('waitlist-form');
  const feedback = document.getElementById('waitlist-feedback');

  form.onsubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById('waitlist-name').value.trim();
    const email = document.getElementById('waitlist-email').value.trim();
    try {
      await api.joinWaitlist({ name, email });
      showFeedback(feedback, 'Added to the Jammie waitlist!');
      form.reset();
    } catch (err) {
      showFeedback(feedback, err.message || 'Could not join waitlist.', true);
    }
  };
}

init();
