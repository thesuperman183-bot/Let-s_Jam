/**
 * GameScene — mobile-first portrait combat arena
 * Handles all gameplay: player vs villain combat, health bars,
 * attack system, enemy AI, score, transitions.
 */
import Phaser from 'phaser';
import { LEVELS, LEVEL_SCORES, GAME_TEXTS } from '../game/data.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');

    this.state = {
      currentLevel: 1,
      score: 0,
      playerHealth: 100,
      villainHealth: 100,
      levelScore: 0,
      villainsDefeated: 0,
      successfulHits: 0,
      gameActive: true,
      specialCooldown: 0,
    };

    this.player = null;
    this.villain = null;
    this.inputEnabled = true;
    this.buttons = {};
    this.healthFill = { player: null, villain: null };
  }

  init(data) {
    this.state.currentLevel = (data && data.startLevel) ? data.startLevel : 1;
    this.state.score = (data && typeof data.totalScore === 'number') ? data.totalScore : 0;
    this.state.successfulHits = (data && typeof data.successfulHits === 'number') ? data.successfulHits : 0;
    this.state.villainsDefeated = (data && typeof data.villainsDefeated === 'number') ? data.villainsDefeated : 0;
    this.state.playerHealth = 100;
    this.state.villainHealth = 100;
    this.state.levelScore = 0;
    this.state.gameActive = true;
    this.state.specialCooldown = 0;
    this.inputEnabled = true;
  }

  create() {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor('#000000');
    this.add.line(0, height * 0.85, 0, 0, width, 0, 0xffffff).setLineWidth(2).setAlpha(0.4);

    this.createHUD(width, height);
    this.player = this.createCharacter(width / 2 - 90, height * 0.78, 'player');
    this.villain = this.createCharacter(width / 2 + 90, height * 0.78, 'villain', true);

    this.createAttackButtons(width, height);
    this.bindKeys();

    // Enemy attacks on a timer (difficulty increases with level)
    this.time.addEvent({
      delay: this.getAttackInterval(),
      callback: () => this.villainAttack(),
      loop: true,
    });

    // Initial message
    this.showFloatingText(width / 2, height * 0.3, GAME_TEXTS.KEEP_JAMMING, '#ffffff');
  }

  getAttackInterval() {
    // Earlier, faster attacks; later, slower and stronger
    return Math.max(900, 1600 * Math.pow(0.9, this.state.currentLevel - 1));
  }

  getAttackPower() {
    return 10 + Math.floor(Math.random() * 8) + (this.state.currentLevel - 1) * 2;
  }

  createHUD(width, height) {
    // Health bars row at top
    const barY = 58;
    this.createHealthBar('YOU', 82, barY, 'player');
    this.createHealthBar('VILLAIN', width - 82, barY, 'villain');

    // Score (center top)
    this.scoreText = this.add.text(width / 2, 24, `SCORE: ${this.state.score}`, {
      fontSize: '16px', color: '#ffffff', fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Level
    this.levelText = this.add.text(width / 2, barY + 30, `LEVEL: ${this.state.currentLevel}`, {
      fontSize: '14px', color: '#ffffff', fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Level info text
    const levelInfo = LEVELS[this.state.currentLevel - 1];
    this.vsText = this.add.text(width / 2, height * 0.17, `${levelInfo.founder} vs ${levelInfo.villain}`, {
      fontSize: '11px', color: '#aaaaaa', fontFamily: 'monospace',
    }).setOrigin(0.5);
  }

  createHealthBar(label, x, y, type) {
    const container = this.add.container(x, y);
    const txt = this.add.text(0, -20, label, { fontSize: '12px', color: '#fff', fontFamily: 'monospace' }).setOrigin(0.5);
    const bg = this.add.rectangle(0, 0, 130, 14, 0x333333).setStrokeStyle(1, 0xffffff).setOrigin(0.5);
    const fill = this.add.rectangle(-65, 0, 130, 14, type === 'player' ? 0x00ff00 : 0xff0000).setOrigin(0, 0.5);
    this.healthFill[type] = fill;
    container.add([txt, bg, fill]);
    this.add.existing(container);
  }

  createCharacter(x, y, type, flipped = false) {
    const container = this.add.container(x, y);
    container.scaleX = flipped ? -1 : 1;

    const head = this.add.circle(0, -30, 18, 0xffffff);
    const body = this.add.rectangle(0, -5, 30, 40, 0xffffff);
    const leftArm = this.add.line(-25, -15, -25, -15, -15, 15, 0xffffff).setLineWidth(5).setOrigin(0);
    const rightArm = this.add.line(25, -15, 25, -15, 15, 15, 0xffffff).setLineWidth(5).setOrigin(0);
    const leftLeg = this.add.line(-12, 35, -12, 35, -22, 55, 0xffffff).setLineWidth(6).setOrigin(0);
    const rightLeg = this.add.line(12, 35, 12, 35, 22, 55, 0xffffff).setLineWidth(6).setOrigin(0);

    container.add([head, body, leftArm, rightArm, leftLeg, rightLeg]);

    container.type = type;
    container.isAttacking = false;
    container.isDefeated = false;
    container.maxHealth = 100;
    container.health = 100;
    container.defeatCallback = null;

    return container;
  }

  createAttackButtons(width, height) {
    const btnArea = this.add.container(width / 2, height * 0.93);

    const defs = [
      { action: 'punch', label: 'PUNCH', key: 'J', x: -118 },
      { action: 'kick', label: 'KICK', key: 'K', x: 0 },
      { action: 'special', label: 'SPECIAL', key: 'L', x: 118 },
    ];

    defs.forEach(cfg => {
      const bg = this.add.rectangle(cfg.x, 0, 104, 56, 0xffffff);
      const label = this.add.text(cfg.x, -4, cfg.label, {
        fontSize: '13px', color: '#000000', fontFamily: 'monospace', fontStyle: 'bold',
      }).setOrigin(0.5);
      const keyHint = this.add.text(cfg.x, 16, cfg.key, {
        fontSize: '9px', color: '#555555', fontFamily: 'monospace',
      }).setOrigin(0.5);
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerdown', () => this.handleAttack(cfg.action));
      this.buttons[cfg.action] = { bg };
      btnArea.add([bg, label, keyHint]);
    });

    // Special cooldown indicator (under special button)
    const cooldownBar = this.add.rectangle(68, 32, 100, 4, 0x666666).setOrigin(0, 0.5);
    const cooldownFill = this.add.rectangle(68, 32, 0, 4, 0x00ff00).setOrigin(0, 0.5);
    this.cooldownFill = cooldownFill;
    btnArea.add([cooldownBar, cooldownFill]);

    this.add.existing(btnArea);
  }

  bindKeys() {
    this.input.keyboard.on('keydown-J', () => this.handleAttack('punch'));
    this.input.keyboard.on('keydown-K', () => this.handleAttack('kick'));
    this.input.keyboard.on('keydown-L', () => this.handleAttack('special'));
  }

  handleAttack(action) {
    if (!this.state.gameActive || !this.inputEnabled) return;
    if (action === 'special' && this.state.specialCooldown > 0) return;
    this.performPlayerAttack(action);
  }

  performPlayerAttack(action) {
    const powerMap = { punch: 20, kick: 15, special: 50 };
    const power = powerMap[action];

    // Attack animation
    this.animateAttack(this.player, action);

    const damage = power + Math.floor(Math.random() * 10);
    this.villain.health = Math.max(0, this.villain.health - damage);
    this.updateHealthBar('villain');

    // Hit effect
    this.createHitEffect(this.villain.x, this.villain.y - 30, 0xffffff);
    this.showFloatingText(this.villain.x, this.villain.y - 60, GAME_TEXTS.NICE_JAM, '#ffffff');

    // Score
    const points = Math.round(damage * 5);
    this.addScore(points);
    this.state.successfulHits++;

    if (action === 'special') {
      this.state.specialCooldown = 3000;
      this.showFloatingText(this.scale.width / 2, this.scale.height * 0.3, GAME_TEXTS.JAM_OVERLOAD, '#00ff00');
    }

    // Check win
    if (this.villain.health <= 0 && this.state.gameActive) {
      this.villain.isDefeated = true;
      this.state.gameActive = false;
      this.inputEnabled = false;
      this.time.delayedCall(800, () => {
        this.villain.defeatCallback = () => this.handleLevelWin();
        this.events.emit('level-complete', { level: this.state.currentLevel, score: this.state.score, successfulHits: this.state.successfulHits });
      });
      return;
    }

    // Small chance to retaliate
    if (Math.random() < 0.4) {
      this.time.delayedCall(700, () => this.villainAttack());
    }
  }

  animateAttack(character, action) {
    if (character.isAttacking) return;
    character.isAttacking = true;

    const targets = [character.list[0], character.list[2], character.list[3]];
    const props = action === 'punch'
      ? { x: character.scaleX < 0 ? -20 : 20, y: -15 }
      : action === 'kick'
        ? { y: 10, angle: 20 }
        : { y: -25 };

    this.tweens.add({
      targets,
      ...props,
      duration: 200,
      yoyo: true,
      onComplete: () => { character.isAttacking = false; },
    });
  }

  createHitEffect(x, y, color) {
    for (let i = 0; i < 4; i++) {
      const dot = this.add.circle(x + Phaser.Math.Between(-20, 20), y + Phaser.Math.Between(-20, 20), 4, color);
      this.tweens.add({
        targets: dot, alpha: 0, duration: 300,
        x: dot.x + Phaser.Math.Between(-30, 30), y: dot.y - 20,
        onComplete: () => dot.destroy(),
      });
    }
  }

  showFloatingText(x, y, text, color) {
    const label = this.add.text(x, y, text, {
      fontSize: '16px', color, fontFamily: 'monospace', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.tweens.add({
      targets: label, y: y - 40, alpha: 0, duration: 900,
      onComplete: () => label.destroy(),
    });
  }

  updateHealthBar(type) {
    const pct = this[type].health / this[type].maxHealth;
    this.healthFill[type].width = Math.max(0, 130 * pct);
    this.healthFill[type].x = -65;
  }

  addScore(points) {
    const levelCap = LEVEL_SCORES[this.state.currentLevel - 1] || 1000;
    const remainingLevelCap = Math.max(0, levelCap - this.state.levelScore);
    const awarded = Math.min(points, remainingLevelCap);
    this.state.levelScore += awarded;
    this.state.score = Math.min(10000, this.state.score + awarded);
    this.scoreText.setText(`SCORE: ${this.state.score}`);
  }

  villainAttack() {
    if (!this.state.gameActive) return;

    this.animateAttack(this.villain, 'punch');

    const delay = Phaser.Math.Between(400, 800);
    this.time.delayedCall(delay, () => {
      if (!this.state.gameActive) return;

      const power = this.getAttackPower();
      this.player.health = Math.max(0, this.player.health - power);
      this.updateHealthBar('player');

      this.createHitEffect(this.player.x, this.player.y - 30, 0xff0000);
      this.showFloatingText(this.player.x, this.player.y - 60, 'OUCH', '#ff0000');

      if (this.player.health <= 0 && this.state.gameActive) {
        this.player.isDefeated = true;
        this.state.gameActive = false;
        this.inputEnabled = false;
        this.time.delayedCall(800, () => {
          this.events.emit('game-over', { won: false, level: this.state.currentLevel, score: this.state.score });
        });
      }
    });
  }

  handleLevelWin() {
    this.showFloatingText(this.scale.width / 2, this.scale.height * 0.3, GAME_TEXTS.THATS_A_JAM, '#00ff00');
    this.events.emit('level-complete', { level: this.state.currentLevel, score: this.state.score, successfulHits: this.state.successfulHits });
  }

  update(time, delta) {
    if (this.state.specialCooldown > 0) {
      this.state.specialCooldown = Math.max(0, this.state.specialCooldown - delta);
      const pct = 1 - this.state.specialCooldown / 3000;
      this.cooldownFill.width = 100 * pct;
    }
  }
}
