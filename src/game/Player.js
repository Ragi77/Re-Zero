/**
 * Joueur : contrôleur de personnage 3e personne.
 * Déplacement, saut, gravité, sprint, esquive, combo d'attaque,
 * animations procédurales (marche, course, attaque, esquive, idle).
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { lerpAngle } from '../config.js';
import { buildSubaru } from '../models/Characters.js';

const P = CONFIG.PLAYER;
const C = CONFIG.COMBAT;

export class Player {
  constructor(world) {
    this.world = world;
    this.model = buildSubaru();
    this.group = this.model.group;
    this.group.position.set(0, 0, -40);
    this.velocity = new THREE.Vector3();
    this.onGround = true;

    this.hp = P.MAX_HP;
    this.stamina = P.MAX_STAMINA;

    this.facing = 0;            // angle Y du corps
    this.targetFacing = 0;

    // États d'action
    this.state = 'idle';        // idle | run | attack | dodge | hurt | dead
    this.stateTime = 0;

    this.comboIndex = 0;
    this.comboTimer = 0;
    this.attackDone = false;    // hitbox déjà appliquée pour le combo en cours

    this.invuln = 0;
    this.hitstop = 0;

    this.anim = { phase: 0, bob: 0, attackT: 0, dodgeT: 0, hurtT: 0 };
    this.stepTimer = 0;
    this.lastDamageSource = null;
  }

  get pos() { return this.group.position; }

  takeDamage(amount, source, dir) {
    if (this.invuln > 0 || this.state === 'dead' || this.state === 'dodge') return false;
    this.hp -= amount;
    this.invuln = P.INVULN_TIME;
    this.state = 'hurt';
    this.stateTime = 0;
    this.lastDamageSource = source;
    if (dir) {
      this.velocity.x += dir.x * C.KNOCKBACK * 0.6;
      this.velocity.z += dir.z * C.KNOCKBACK * 0.6;
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.state = 'dead';
    }
    return true;
  }

  heal(amount) {
    this.hp = Math.min(P.MAX_HP + (this.bonusHp || 0), this.hp + amount);
  }

  startAttack() {
    if (this.state === 'dead' || this.state === 'dodge') return false;
    if (this.stamina < P.ATTACK_STAMINA) return false;
    this.stamina -= P.ATTACK_STAMINA;
    this.state = 'attack';
    this.stateTime = 0;
    this.attackDone = false;
    this.model.sword.visible = true;
    return true;
  }

  startDodge() {
    if (this.state === 'dead' || this.state === 'dodge') return false;
    if (this.stamina < P.DODGE_COST) return false;
    this.stamina -= P.DODGE_COST;
    this.state = 'dodge';
    this.stateTime = 0;
    this.dodgeDir = null; // capturé à la première frame avec la direction courante
    this.invuln = Math.max(this.invuln, P.DODGE_TIME + 0.1);
    return true;
  }

  respawn(savePoint) {
    this.hp = P.MAX_HP + (this.bonusHp || 0);
    this.stamina = P.MAX_STAMINA;
    this.state = 'idle';
    this.stateTime = 0;
    this.velocity.set(0, 0, 0);
    this.pos.set(savePoint.x, this.world.getHeight(savePoint.x, savePoint.z), savePoint.z);
    this.invuln = 1.2;
    this.model.sword.visible = false;
  }

  update(dt, input, cameraYaw) {
    const vel = this.velocity;
    const pos = this.pos;

    // ---- Timers ----
    this.invuln = Math.max(0, this.invuln - dt);
    if (this.comboTimer > 0) this.comboTimer -= dt; else this.comboIndex = 0;
    this.stamina = Math.min(P.MAX_STAMINA, this.stamina + P.STAMINA_REGEN * dt);

    const axis = input.axis();
    const moving = axis.x !== 0 || axis.z !== 0;
    const running = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
    const inAttack = this.state === 'attack';
    const inDodge = this.state === 'dodge';
    const inHurt = this.state === 'hurt';

    // ---- Entrées d'action ----
    if (this.state === 'idle' || this.state === 'run') {
      if (input.attackQueued) this.startAttack();
      else if (input.dodgeQueued) this.startDodge();
    }
    if (inAttack && input.attackQueued && this.stateTime > 0.12) {
      // buffer le prochain coup du combo
      this.queuedNext = true;
    }

    // ---- Direction désirée (relative caméra) ----
    let wishX = 0, wishZ = 0;
    if (moving && !inHurt) {
      // Avant (axis.z = -1) = direction caméra→joueur : (-sin(yaw), -cos(yaw))
      // Droite (axis.x = +1) = (cos(yaw), -sin(yaw))
      wishX = axis.x * Math.cos(cameraYaw) + axis.z * Math.sin(cameraYaw);
      wishZ = -axis.x * Math.sin(cameraYaw) + axis.z * Math.cos(cameraYaw);
      const len = Math.hypot(wishX, wishZ);
      wishX /= len; wishZ /= len;
    }

    // ---- Machine à états de mouvement ----
    if (inDodge) {
      this.stateTime += dt;
      if (!this.dodgeDir) {
        // Direction d'esquive = direction de déplacement courante (sinon dos au regard)
        this.dodgeDir = new THREE.Vector3(
          wishX || Math.sin(this.targetFacing), 0, wishZ || Math.cos(this.targetFacing)
        ).normalize();
      }
      const t = this.stateTime / P.DODGE_TIME;
      if (this.stateTime >= P.DODGE_TIME) {
        this.state = 'idle';
        this.dodgeDir = null;
      } else {
        const dir = this.dodgeDir;
        vel.x = dir.x * P.DODGE_SPEED * (1 - t * t);
        vel.z = dir.z * P.DODGE_SPEED * (1 - t * t);
      }
    } else if (inAttack) {
      this.stateTime += dt;
      vel.x *= 0.86;
      vel.z *= 0.86;
      if (this.stateTime >= this._attackDuration()) {
        if (this.queuedNext && this.comboIndex < 2 && this.stamina >= P.ATTACK_STAMINA) {
          this.comboIndex++;
          this.stateTime = 0;
          this.attackDone = false;
          this.queuedNext = false;
          this.stamina -= P.ATTACK_STAMINA;
        } else {
          this.state = 'idle';
          this.comboTimer = C.COMBO_WINDOW;
          this.queuedNext = false;
          this.model.sword.visible = false;
        }
      }
    } else if (inHurt) {
      this.stateTime += dt;
      vel.x *= 0.9;
      vel.z *= 0.9;
      if (this.stateTime > 0.32) this.state = 'idle';
    } else {
      // idle / run — contrôle normal
      const speed = running ? P.RUN_SPEED : P.WALK_SPEED;
      const targetVX = wishX * speed;
      const targetVZ = wishZ * speed;
      vel.x += (targetVX - vel.x) * Math.min(1, P.ACCEL * dt / (speed || 1));
      vel.z += (targetVZ - vel.z) * Math.min(1, P.ACCEL * dt / (speed || 1));
      if (!moving) {
        const damp = Math.exp(-P.FRICTION * dt);
        vel.x *= damp;
        vel.z *= damp;
      }
      this.state = moving ? (running ? 'run' : 'walk') : 'idle';

      if (running && moving) this.stamina = Math.max(0, this.stamina - P.SPRINT_DRAIN * dt);

      // Saut
      if (input.wasPressed('Space') && this.onGround) {
        vel.y = P.JUMP_VELOCITY;
        this.onGround = false;
      }

      // Direction de l'esquive = direction courante
      if (this.state === 'dodge') { /* unreachable */ }
    }

    // ---- Gravité & sol ----
    vel.y -= P.GRAVITY * dt;
    pos.x += vel.x * dt;
    pos.y += vel.y * dt;
    pos.z += vel.z * dt;

    const groundH = this.world.getHeight(pos.x, pos.z);
    // Surface de l'eau = sol gelé
    const onWater = this.world.isInLake(pos.x, pos.z);
    const floor = Math.max(groundH, onWater ? CONFIG.WORLD.WATER_LEVEL - 0.6 : -Infinity);
    if (pos.y <= floor) {
      pos.y = floor;
      vel.y = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Collisions avec bâtiments
    this.world.resolveCollisions(pos, P.RADIUS);

    // ---- Orientation ----
    if (moving && !inAttack && !inDodge) {
      this.targetFacing = Math.atan2(wishX, wishZ);
    } else if (inAttack && this.attackTarget) {
      const d = this.attackTarget;
      this.targetFacing = Math.atan2(d.x - pos.x, d.z - pos.z);
    }
    this.facing = lerpAngle(this.facing, this.targetFacing, Math.min(1, dt * 12));
    this.group.rotation.y = this.facing;

    // ---- Animation procédurale ----
    this._animate(dt, running && moving);

    // ---- Bruits de pas ----
    const hSpeed = Math.hypot(vel.x, vel.z);
    if (this.onGround && hSpeed > 1.5) {
      this.stepTimer -= dt * hSpeed;
      if (this.stepTimer <= 0) {
        this.stepTimer = 2.6;
        this.onStep?.();
      }
    }
  }

  _attackDuration() {
    // combo 3 plus long
    return [0.38, 0.4, 0.55][this.comboIndex];
  }

  /** Fenêtre de hitbox : renvoie true une fois par coup */
  consumeHitFrame() {
    if (this.state !== 'attack' || this.attackDone) return false;
    if (this.stateTime >= [0.14, 0.15, 0.24][this.comboIndex]) {
      this.attackDone = true;
      return true;
    }
    return false;
  }

  _animate(dt, running) {
    const m = this.model;
    const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const t = performance.now() * 0.001;

    if (this.state === 'attack') {
      const dur = this._attackDuration();
      const p = Math.min(1, this.stateTime / dur);
      // courbe d'attaque : anticipation -> frappe -> récupération
      const swing = p < 0.35
        ? -(1 - p / 0.35) * 0.9          // lève le bras
        : Math.sin((p - 0.35) / 0.65 * Math.PI) * (this.comboIndex === 2 ? 2.4 : 1.9);

      if (this.comboIndex === 2) {
        // coup circulaire
        m.armR.pivot.rotation.x = -1.2 + swing * 0.5;
        m.armR.pivot.rotation.z = -swing * 0.6;
        m.group.rotation.y = this.facing + (p - 0.5) * 3;
      } else {
        m.armR.pivot.rotation.x = -0.6 + swing;
        m.armR.pivot.rotation.z = (this.comboIndex === 1 ? -0.3 : 0.15);
      }
      m.armR.elbow.rotation.x = -0.4 - swing * 0.3;
      m.armL.pivot.rotation.x = swing * 0.35;
      m.legL.pivot.rotation.x = 0.15;
      m.legR.pivot.rotation.x = -0.15;
      return;
    }

    if (this.state === 'dodge') {
      const p = this.stateTime / P.DODGE_TIME;
      const crouch = Math.sin(p * Math.PI);
      m.group.scale.y = 1 - crouch * 0.28;
      m.legL.pivot.rotation.x = -crouch * 1.2;
      m.legR.pivot.rotation.x = -crouch * 1.2;
      m.armL.pivot.rotation.x = crouch * 1.4;
      m.armR.pivot.rotation.x = crouch * 1.4;
      return;
    }
    m.group.scale.y = 1;

    if (this.state === 'hurt') {
      const p = this.stateTime / 0.32;
      const shake = Math.sin(p * Math.PI * 5) * 0.12;
      m.head.rotation.z = shake;
      m.armL.pivot.rotation.x = -0.5;
      m.armR.pivot.rotation.x = 0.5;
      return;
    }
    m.head.rotation.z = 0;

    // Marche / course
    if (hSpeed > 0.8) {
      this.anim.phase += dt * (running ? 11 : 7);
      const s = Math.sin(this.anim.phase);
      const s2 = Math.sin(this.anim.phase + Math.PI);
      const amp = running ? 0.85 : 0.5;
      m.legL.pivot.rotation.x = s * amp;
      m.legR.pivot.rotation.x = s2 * amp;
      m.legL.knee.rotation.x = Math.max(0, -s) * amp * 1.4;
      m.legR.knee.rotation.x = Math.max(0, -s2) * amp * 1.4;
      m.armL.pivot.rotation.x = s2 * amp * 0.7;
      m.armR.pivot.rotation.x = s * amp * 0.7;
      m.armL.pivot.rotation.z = 0.06;
      m.armR.pivot.rotation.z = -0.06;
      this.group.position.y += Math.abs(Math.sin(this.anim.phase)) * (running ? 0.06 : 0.03);
      // léger lean avant
      m.group.rotation.x = running ? 0.08 : 0.03;
    } else {
      // Respiration idle
      const b = Math.sin(t * 2.2) * 0.04;
      m.legL.pivot.rotation.x = lerpAngle(m.legL.pivot.rotation.x, 0, dt * 8);
      m.legR.pivot.rotation.x = lerpAngle(m.legR.pivot.rotation.x, 0, dt * 8);
      m.armL.pivot.rotation.x = b;
      m.armR.pivot.rotation.x = b;
      m.armL.pivot.rotation.z = 0.08;
      m.armR.pivot.rotation.z = -0.08;
      m.group.rotation.x = 0;
      m.head.rotation.y = Math.sin(t * 0.6) * 0.12;
    }
    m.armR.elbow.rotation.x = -0.25;
  }
}
