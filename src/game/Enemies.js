/**
 * Ennemis : machine à états (idle → patrol → chase → telegraph → attack → recover)
 * + assist (les ennemis proches rejoignent le combat) + respawn.
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { makeRandom } from '../core/Noise.js';
import { buildWolgarm, buildRoyalGuard, buildBoss } from '../models/Enemies.js';

const rand = Math.random;

export class Enemy {
  constructor(type, x, z, world) {
    this.type = type;
    this.cfg = CONFIG.ENEMY[type];
    this.world = world;

    if (type === 'wolgram') this.model = buildWolgarm();
    else if (type === 'guard') this.model = buildRoyalGuard();
    else this.model = buildBoss();

    this.group = this.model.group;
    this.group.position.set(x, world.getHeight(x, z), z);
    this.group.scale.setScalar(this.cfg.scale);

    this.hp = this.cfg.hp;
    this.maxHp = this.cfg.hp;
    this.state = 'idle';
    this.stateTime = 0;
    this.attackCd = rand() * this.cfg.cooldown;
    this.slamCd = this.cfg.slamCooldown || 0;
    this.home = new THREE.Vector2(x, z);
    this.patrolTarget = new THREE.Vector2(x, z);
    this.patrolTimer = rand() * 4;
    this.hitDone = false;
    this.facing = rand() * Math.PI * 2;
    this.animPhase = rand() * 10;
    this.assistRadius = this.cfg.assist;
    this.isBoss = !!this.cfg.boss;
    this.ragePhase = false;
    this.walkPhase = 0;
    this.spawnTime = 0;
  }

  get pos() { return this.group.position; }

  distToPlayer(player) { return this.pos.distanceTo(player.pos); }

  takeDamage(amount, fromDir) {
    this.hp -= amount;
    // Interruption légère : recul
    if (fromDir && !this.isBoss) {
      this.pos.x += fromDir.x * 0.35;
      this.pos.z += fromDir.z * 0.35;
    } else if (fromDir && this.isBoss) {
      this.pos.x += fromDir.x * 0.1;
      this.pos.z += fromDir.z * 0.1;
    }
    if (this.hp <= 0) {
      this.state = 'dead';
      this.stateTime = 0;
      return true;
    }
    // Riposte : aggro immédiat
    if (this.state === 'idle' || this.state === 'patrol') this.state = 'chase';
    return false;
  }

  update(dt, player, ctx) {
    this.stateTime += dt;
    this.spawnTime += dt;
    const d = this.distToPlayer(player);
    const cfg = this.cfg;

    // Boss : phase de rage à 40%
    if (this.isBoss && !this.ragePhase && this.hp <= this.maxHp * 0.4) {
      this.ragePhase = true;
      ctx.onBossRage?.(this);
    }

    switch (this.state) {
      case 'idle': {
        this.patrolTimer -= dt;
        if (this.patrolTimer <= 0) {
          this.patrolTimer = 3 + rand() * 5;
          const a = rand() * Math.PI * 2;
          const r = 4 + rand() * 8;
          this.patrolTarget.set(this.home.x + Math.cos(a) * r, this.home.y + Math.sin(a) * r);
          this.state = 'patrol';
        }
        if (d < cfg.sight && this._canSee(player)) this._aggro(ctx);
        break;
      }

      case 'patrol': {
        const dx = this.patrolTarget.x - this.pos.x;
        const dz = this.patrolTarget.y - this.pos.z;
        const dd = Math.hypot(dx, dz);
        if (dd < 0.5) { this.state = 'idle'; break; }
        this._move(dx / dd * cfg.patrolSpeed, dz / dd * cfg.patrolSpeed, dt);
        this.facing = Math.atan2(dx, dz);
        if (d < cfg.sight && this._canSee(player)) this._aggro(ctx);
        break;
      }

      case 'chase': {
        this.attackCd -= dt;
        if (this.isBoss) this.slamCd -= dt;

        if (d > cfg.aggro * 2.2) {
          this.state = 'idle';
          break;
        }
        const dx = player.pos.x - this.pos.x;
        const dz = player.pos.z - this.pos.z;
        const dd = Math.hypot(dx, dz) || 1;
        this.facing = Math.atan2(dx, dz);

        if (this.isBoss && this.slamCd <= 0 && d < cfg.slamRadius && d > cfg.attackRange * 0.5) {
          this.state = 'slam';
          this.stateTime = 0;
          this.hitDone = false;
          break;
        }
        if (d <= cfg.attackRange && this.attackCd <= 0) {
          this.state = 'telegraph';
          this.stateTime = 0;
          this.hitDone = false;
          ctx.onTelegraph?.(this);
          break;
        }
        this._move(dx / dd * cfg.speed, dz / dd * cfg.speed, dt);
        break;
      }

      case 'telegraph': {
        // figé, lève l'arme (aura rouge via particules gérées par ctx)
        if (this.stateTime >= cfg.telegraph) {
          this.state = 'attack';
          this.stateTime = 0;
          this.hitDone = false;
          ctx.onAttackStart?.(this);
        }
        break;
      }

      case 'attack': {
        const dur = 0.32;
        if (!this.hitDone && this.stateTime >= dur * 0.45) {
          this.hitDone = true;
          ctx.applyHit?.(this);
        }
        if (this.stateTime >= dur) {
          this.state = 'chase';
          this.stateTime = 0;
          this.attackCd = cfg.cooldown * (this.ragePhase ? 0.55 : 1);
        }
        break;
      }

      case 'slam': {
        const dur = 1.0;
        if (!this.hitDone && this.stateTime >= 0.55) {
          this.hitDone = true;
          ctx.applySlam?.(this);
        }
        if (this.stateTime >= dur) {
          this.state = 'chase';
          this.slamCd = cfg.slamCooldown * (this.ragePhase ? 0.6 : 1);
        }
        break;
      }

      case 'dead': {
        // tombé — géré par le manager (fade out)
        break;
      }
    }

    // Orientation lissée
    this.group.rotation.y = this._lerpAngle(this.group.rotation.y, this.facing, Math.min(1, dt * 8));

    // Hauteur du terrain + animations
    const h = this.world.getHeight(this.pos.x, this.pos.z);
    if (this.state !== 'dead') {
      this.pos.y = h;
    } else {
      this.pos.y = Math.max(h - this.stateTime * 1.5, h - 1.2);
    }

    this._animate(dt);

    // Aura d'ombre (wolgram)
    if (this.model.aura) {
      const m = this.model.aura.material;
      m.opacity = 0.10 + Math.sin(performance.now() * 0.004 + this.animPhase) * 0.06;
    }
  }

  _aggro(ctx) {
    this.state = 'chase';
    ctx.onAggro?.(this);
    // Assist : les alliés proches s'aggro aussi
    ctx.assist?.(this);
  }

  _canSee(player) {
    // la nuit, les wolgram voient plus loin ; le jour, moins
    return true; // ligne de vue simplifiée
  }

  _move(vx, vz, dt) {
    this.pos.x += vx * dt;
    this.pos.z += vz * dt;
    this.walkPhase += dt * Math.hypot(vx, vz) * 0.5;
  }

  _lerpAngle(a, b, t) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  _animate(dt) {
    const m = this.model;
    const t = performance.now() * 0.001;

    if (this.type === 'wolgram') {
      const gallop = (this.state === 'chase') ? 14 : 6;
      if (this.state !== 'dead') this.animPhase += dt * gallop;
      const s = Math.sin(this.animPhase);
      m.legs.forEach((leg, i) => {
        const off = (i < 2 ? 0 : Math.PI) + (i % 2 ? Math.PI * 0.5 : 0);
        leg.rotation.x = Math.sin(this.animPhase + off) * ((this.state === 'chase') ? 0.7 : 0.35);
      });
      if (m.tail) m.tail.rotation.y = Math.sin(t * 2 + this.animPhase * 0.2) * 0.2;
      if (m.jaw && this.state === 'telegraph') m.jaw.rotation.x = 0.5 + Math.sin(t * 20) * 0.15;
      else if (m.jaw) m.jaw.rotation.x = Math.sin(this.animPhase * 0.5) * 0.06;
      if (m.head) m.head.rotation.x = this.state === 'telegraph' ? -0.25 : Math.sin(this.animPhase * 0.5) * 0.05;
    } else {
      // humanoïdes (garde / boss)
      const speed = (this.state === 'chase') ? 9 : 5;
      if (this.state !== 'dead') this.animPhase += dt * speed;
      const s = Math.sin(this.animPhase);
      m.legs.forEach((leg, i) => {
        leg.pivot.rotation.x = Math.sin(this.animPhase + (i ? Math.PI : 0)) * (this.state === 'chase' ? 0.7 : 0.35);
        leg.knee.rotation.x = Math.max(0, -Math.sin(this.animPhase + (i ? Math.PI : 0))) * 0.6;
      });

      if (this.state === 'telegraph') {
        m.arms[1].pivot.rotation.x = -2.4; // lève l'épée
        m.arms[1].elbow.rotation.x = -0.4;
        m.arms[0].pivot.rotation.x = -0.5;
      } else if (this.state === 'attack') {
        const p = Math.min(1, this.stateTime / 0.32);
        const swing = Math.sin(p * Math.PI);
        m.arms[1].pivot.rotation.x = -2.4 + swing * 3.2;
        m.arms[1].elbow.rotation.x = -0.4;
      } else if (this.state === 'slam') {
        const p = Math.min(1, this.stateTime / 1.0);
        if (p < 0.55) {
          m.arms[1].pivot.rotation.x = -2.6 + Math.sin(p * 9) * 0.15;
          m.arms[1].elbow.rotation.x = -0.6;
        } else {
          m.arms[1].pivot.rotation.x = 1.6 + (1 - p) * 0.8;
          m.arms[1].elbow.rotation.x = -0.2;
        }
      } else {
        m.arms[1].pivot.rotation.x = s * 0.4;
        m.arms[1].elbow.rotation.x = -0.35;
        m.arms[0].pivot.rotation.x = -s * 0.4 + -0.2;
        m.arms[0].elbow.rotation.x = -0.5;
      }

      if (m.cape) m.cape.rotation.x = 0.1 + Math.sin(t * 1.4) * 0.06 + (this.state === 'chase' ? 0.25 : 0);
      if (m.greatsword) {
        m.greatsword.rotation.z = this.state === 'slam' ? -0.2 : 0;
      }
    }

    if (this.state === 'dead') {
      // chute
      this.group.rotation.x = Math.min(1.5, this.group.rotation.x + dt * 2.2);
    }
  }
}

/** Manager : spawn, respawn, assist, nettoyage */
export class EnemyManager {
  constructor(world) {
    this.world = world;
    this.enemies = [];
    this.rng = makeRandom(CONFIG.WORLD.SEED + 777);
  }

  spawnInitial() {
    const W = CONFIG.WORLD;
    const S = CONFIG.SPAWN;

    // Wolgarm en anneau autour de la ville
    for (let i = 0; i < S.WOLGRAM_COUNT; i++) {
      const a = (i / S.WOLGRAM_COUNT) * Math.PI * 2 + this.rng() * 0.3;
      const r = S.WOLGRAM_RING[0] + this.rng() * (S.WOLGRAM_RING[1] - S.WOLGRAM_RING[0]);
      this.spawn('wolgram', Math.cos(a) * r, Math.sin(a) * r);
    }

    // Gardes royaux près de la cathédrale (hostiles : soldats de Marcus)
    for (let i = 0; i < S.GUARD_COUNT; i++) {
      const a = (i / S.GUARD_COUNT) * Math.PI * 2;
      const r = 16 + this.rng() * 5;
      this.spawn('guard', Math.cos(a) * r, 30 + Math.sin(a) * r * 0.6);
    }

    // Boss sur la place (devant la cathédrale)
    this.spawn('captain', 0, 22);
  }

  spawn(type, x, z) {
    const e = new Enemy(type, x, z, this.world);
    this.world.scene.add(e.group);
    this.enemies.push(e);
    return e;
  }

  update(dt, player, hooks = {}) {
    const ctx = {
      onAggro: hooks.onAggro,
      onTelegraph: hooks.onTelegraph,
      onAttackStart: hooks.onAttackStart,
      applyHit: hooks.applyHit,
      applySlam: hooks.applySlam,
      onBossRage: hooks.onBossRage,
      assist: (src) => this._assist(src, player),
    };

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.state === 'dead') {
        e.stateTime += dt;
        if (e.stateTime > 3.2) {
          this.world.scene.remove(e.group);
          this.enemies.splice(i, 1);
          if (!e.isBoss && e.type !== 'guard') this._respawnLater(e.type, e.home.x, e.home.y);
        }
        continue;
      }
      // Culling : ne pas simuler trop loin
      if (e.pos.distanceTo(player.pos) > 150) continue;
      e.update(dt, player, ctx);
    }
  }

  _assist(src, player) {
    for (const e of this.enemies) {
      if (e === src || e.state === 'chase' || e.state === 'attack' || e.state === 'telegraph') continue;
      if (e.type === 'guard' || e.type === 'captain') continue; // pas d'assist entre gardes et wolgrams
      if (e.pos.distanceTo(src.pos) < src.assistRadius) {
        e.state = 'chase';
      }
      void player;
    }
  }

  _respawnLater(type, x, z) {
    setTimeout(() => {
      this.spawn(type, x, z);
    }, 25000);
  }

  get boss() { return this.enemies.find(e => e.isBoss); }
}
