/**
 * État du joueur : stats, niveaux, inventaire simplifié, quêtes.
 */

import { CONFIG } from '../config.js';

const XP_BASE = CONFIG.XP.BASE;
const XP_GROWTH = CONFIG.XP.GROWTH;

export class PlayerState {
  constructor() {
    this.reset();
  }

  reset() {
    this.level = 1;
    this.xp = 0;
    this.hp = CONFIG.PLAYER.MAX_HP;
    this.maxHp = CONFIG.PLAYER.MAX_HP;
    this.stamina = CONFIG.PLAYER.MAX_STAMINA;
    this.maxStamina = CONFIG.PLAYER.MAX_STAMINA;
    this.deaths = 0;
    this.kills = 0;
    this.bossDefeated = false;
    this.savePoint = { x: 0, z: -40 };
    this.questFlags = new Set();
    this.questState = 'intro';
    this.returnCount = 0;
    this.mementos = 0;
  }

  xpForLevel(lv) { return Math.floor(XP_BASE * Math.pow(XP_GROWTH, lv - 1)); }

  addXp(amount) {
    this.xp += amount;
    let leveled = false;
    while (this.xp >= this.xpForLevel(this.level)) {
      this.xp -= this.xpForLevel(this.level);
      this.level++;
      this.maxHp += 12;
      this.maxStamina += 6;
      this.hp = this.maxHp;
      this.stamina = this.maxStamina;
      leveled = true;
    }
    return leveled;
  }

  get xpPct() { return this.xp / this.xpForLevel(this.level); }
}
