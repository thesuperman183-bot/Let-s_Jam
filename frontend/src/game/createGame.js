import Phaser from 'phaser';
import { FightScene } from './FightScene.js';

export function createFightGame(parentId, level, callbacks) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: parentId,
    width: 390,
    height: 440,
    backgroundColor: '#F9F9F9',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [FightScene]
  });

  game.scene.start('FightScene', { level, callbacks });
  return game;
}
