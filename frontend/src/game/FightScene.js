import Phaser from 'phaser';
import { FOUNDERS } from '../data/gameData.js';

export class FightScene extends Phaser.Scene {
  constructor() {
    super('FightScene');
  }

  init(data) {
    this.level = data.level || 1;
    this.founder = FOUNDERS[this.level - 1] || FOUNDERS[0];
    this.callbacks = data.callbacks || {};

    this.playerMaxHp = 100;
    this.playerHp = 100;
    this.enemyMaxHp = 80 + (this.level - 1) * 25;
    this.enemyHp = this.enemyMaxHp;

    this.levelScore = 0;
    this.isOver = false;
    this.lastAttackAt = 0;
    this.lastSpecialAt = 0;
    this.attackCooldownMs = 320;
    this.specialCooldownMs = 2600;
  }

  create() {
    const { width, height } = this.scale;

    // Monochrome Tech Brawler Arena
    this.cameras.main.setBackgroundColor('#F9F9F9');

    // Subtle grid lines
    const grid = this.add.graphics();
    grid.lineStyle(1, 0xe2e2e2, 1);
    for (let x = 0; x < width; x += 32) {
      grid.lineBetween(x, 0, x, height);
    }
    for (let y = 0; y < height; y += 32) {
      grid.lineBetween(0, y, width, y);
    }

    // Arena floor
    const floorY = height - 64;
    grid.lineStyle(3, 0x000000, 1);
    grid.lineBetween(16, floorY, width - 16, floorY);

    // Founder (Player)
    this.playerBaseX = width * 0.26;
    this.enemyBaseX = width * 0.74;
    this.fighterY = floorY - 52;

    this.playerContainer = this.createFighter(
      this.playerBaseX,
      this.fighterY,
      0x000000,
      0xffffff,
      this.founder.name.split(' ')[0].toUpperCase(),
      true
    );

    this.enemyContainer = this.createFighter(
      this.enemyBaseX,
      this.fighterY,
      0x3b3b3b,
      0xe2e2e2,
      this.founder.villain.split(' ')[0].toUpperCase(),
      false
    );

    // Idle bounce
    this.tweens.add({
      targets: [this.playerContainer, this.enemyContainer],
      y: this.fighterY - 5,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Enemy AI loop (faster & stronger on higher levels)
    const aiInterval = Math.max(850, 1650 - (this.level - 1) * 180);
    this.aiTimer = this.time.addEvent({
      delay: aiInterval,
      loop: true,
      callback: () => this.performEnemyAttack()
    });

    // Optional keyboard controls
    this.input.keyboard?.on('keydown-J', () => this.triggerPlayerAttack('punch'));
    this.input.keyboard?.on('keydown-K', () => this.triggerPlayerAttack('kick'));
    this.input.keyboard?.on('keydown-L', () => this.triggerPlayerAttack('special'));

    this.emitHud();
  }

  createFighter(x, y, fill, stroke, tag, isPlayer) {
    const container = this.add.container(x, y);
    const body = this.add.rectangle(0, 0, 56, 92, fill).setStrokeStyle(3, 0x000000);
    const head = this.add.rectangle(0, -60, 36, 36, isPlayer ? 0xffffff : 0x1b1b1b).setStrokeStyle(3, 0x000000);
    const headband = this.add.rectangle(0, -68, 36, 8, isPlayer ? 0x000000 : 0x8a6508);
    const label = this.add
      .text(0, 58, tag, {
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#1B1B1B',
        backgroundColor: '#EEEEEE',
        padding: { x: 6, y: 2 }
      })
      .setOrigin(0.5);

    container.add([body, head, headband, label]);
    container.bodyRect = body;
    return container;
  }

  triggerPlayerAttack(type) {
    if (this.isOver) return;
    const now = this.time.now;

    if (type === 'special') {
      if (now - this.lastSpecialAt < this.specialCooldownMs) return;
      this.lastSpecialAt = now;
    } else {
      if (now - this.lastAttackAt < this.attackCooldownMs) return;
      this.lastAttackAt = now;
    }

    const damageMap = {
      punch: 10 + Math.floor(Math.random() * 5),
      kick: 15 + Math.floor(Math.random() * 6),
      special: 26 + Math.floor(Math.random() * 8)
    };
    const damage = damageMap[type] || 10;

    // Lunge animation
    this.tweens.add({
      targets: this.playerContainer,
      x: this.enemyBaseX - 54,
      duration: 95,
      yoyo: true,
      ease: 'Power2'
    });

    // Special flash
    if (type === 'special') {
      const flash = this.add.rectangle(
        this.scale.width / 2,
        this.scale.height / 2,
        this.scale.width,
        this.scale.height,
        0x000000,
        0.12
      );
      this.tweens.add({
        targets: flash,
        alpha: 0,
        duration: 200,
        onComplete: () => flash.destroy()
      });
    }

    this.applyDamageToEnemy(damage, type === 'special' ? this.founder.specialName : type.toUpperCase());
  }

  applyDamageToEnemy(damage, label) {
    this.enemyHp = Math.max(0, this.enemyHp - damage);

    // Award score proportionally, capped at founder.maxScore
    const hitPoints = Math.round((damage / this.enemyMaxHp) * this.founder.maxScore * 0.75);
    this.levelScore = Math.min(this.founder.maxScore, this.levelScore + hitPoints);

    this.showFloatingText(this.enemyBaseX, this.fighterY - 70, `-${damage} ${label}`, '#000000');
    this.cameras.main.shake(80, 0.006);

    if (this.enemyHp <= 0) {
      // Completion bonus up to maxScore
      const hpBonus = Math.round((this.playerHp / this.playerMaxHp) * this.founder.maxScore * 0.25);
      this.levelScore = Math.min(this.founder.maxScore, this.levelScore + hpBonus);
      this.finishLevel(true);
    } else {
      this.emitHud();
    }
  }

  performEnemyAttack() {
    if (this.isOver) return;
    const damage = 7 + this.level * 2 + Math.floor(Math.random() * 4);

    this.tweens.add({
      targets: this.enemyContainer,
      x: this.playerBaseX + 54,
      duration: 110,
      yoyo: true,
      ease: 'Power2'
    });

    this.playerHp = Math.max(0, this.playerHp - damage);
    this.showFloatingText(this.playerBaseX, this.fighterY - 70, `-${damage}`, '#BA1A1A');

    if (this.playerHp <= 0) {
      this.finishLevel(false);
    } else {
      this.emitHud();
    }
  }

  showFloatingText(x, y, text, color) {
    const txt = this.add
      .text(x, y, text, {
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: txt,
      y: y - 36,
      alpha: 0,
      duration: 550,
      onComplete: () => txt.destroy()
    });
  }

  emitHud() {
    const now = this.time.now;
    const specialReady = now - this.lastSpecialAt >= this.specialCooldownMs;
    this.callbacks.onHudUpdate?.({
      playerHp: Math.max(0, Math.round((this.playerHp / this.playerMaxHp) * 100)),
      enemyHp: Math.max(0, Math.round((this.enemyHp / this.enemyMaxHp) * 100)),
      levelScore: this.levelScore,
      specialReady
    });
  }

  finishLevel(won) {
    if (this.isOver) return;
    this.isOver = true;
    this.aiTimer?.remove();
    this.emitHud();
    this.time.delayedCall(450, () => {
      this.callbacks.onLevelEnd?.({
        won,
        level: this.level,
        levelScore: this.levelScore
      });
    });
  }
}
