/**
 * Boucle principale du jeu : orchestration monde, joueur, ennemis, caméra,
 * combat, quêtes, HUD, Return by Death, minimap, dialogues.
 */

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Input } from './core/Input.js';
import { World } from './world/World.js';
import { Player } from './game/Player.js';
import { EnemyManager } from './game/Enemies.js';
import { QuestSystem } from './game/Quests.js';
import { ParticleSystem } from './effects/Particles.js';
import { AudioSystem } from './audio/AudioSystem.js';
import { UI } from './ui/UI.js';
import { PlayerState } from './world/PlayerState.js';

export class Game {
  constructor(canvas, hud) {
    this.canvas = canvas;
    this.hud = hud;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    // Scène
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xbfd6ea, 80, 300);

    // Caméra
    this.camera = new THREE.PerspectiveCamera(CONFIG.CAMERA.FOV, innerWidth / innerHeight, 0.1, 800);

    // Systèmes
    this.input = new Input();
    this.input.attach(canvas);
    this.particles = new ParticleSystem(this.scene, CONFIG.PARTICLES.MAX);
    this.audio = new AudioSystem();
    this.state = new PlayerState();

    this.ui = new UI({
      onStart: () => this.start(),
      onResume: () => this.resume(),
      onReturn: () => this.returnByDeath(),
      onContinue: () => this.resume(),
    });
    this.ui.bind();

    this.world = new World(this.scene);
    this.world.build();

    this.player = new Player(this.world);
    this.scene.add(this.player.group);

    this.enemyManager = new EnemyManager(this.world);
    this.enemyManager.spawnInitial();

    this.quests = new QuestSystem(this.ui, this.state);

    // Caméra orbitale
    this.camYaw = Math.PI;
    this.camPitch = 0.32;
    this.camDist = CONFIG.CAMERA.DISTANCE;
    this.camPos = new THREE.Vector3();

    // État de partie
    this.mode = 'title'; // title | playing | paused | dead | victory
    this.combo = 0;
    this.comboTimer = 0;
    this.dialogue = null;
    this.hitstop = 0;
    this.fountainTimer = 0;
    this.fireflyTimer = 0;

    // Resize
    this._onResize = () => {
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(innerWidth, innerHeight);
    };
    addEventListener('resize', this._onResize);

    this.clock = new THREE.Clock();
    this._raf = () => this._frame();
    requestAnimationFrame(this._raf);
  }

  // ------------------------------------------------------------------
  start() {
    this.mode = 'playing';
    this.ui.showHud(true);
    this.ui.showScreen(null);
    this.ui.showScreen('hide');
    this.input.lock();
    this.audio.init();
    this.audio.resume();
    this.quests.start();
    this.ui.notify('Bienvenue dans la capitale de Lugunica', 3200);
    this.ui.setDeaths(this.state.deaths);
  }

  pause() {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.ui.showScreen('pause');
    this.input.unlock();
  }

  resume() {
    if (this.mode !== 'paused' && this.mode !== 'victory') return;
    this.mode = 'playing';
    this.ui.showScreen('hide');
    this.ui.showHud(true);
    this.input.lock();
  }

  // ------------------------------------------------------------------
  _frame() {
    requestAnimationFrame(this._raf);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed = (this.elapsed || 0) + dt;

    if (this.mode === 'playing') {
      this._update(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.input.endFrame();
  }

  _update(dt) {
    const player = this.player;
    const input = this.input;

    // ---- Pause / mort / R (Return by Death) ----
    if (input.wasPressed('Escape')) { this.pause(); return; }

    // ---- Hitstop ----
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      dt *= 0.12; // ralenti dramatique
    }

    // ---- Souris : caméra ----
    const sens = 0.0023;
    this.camYaw -= input.mouseDX * sens;
    this.camPitch += input.mouseDY * sens;
    this.camPitch = Math.max(CONFIG.CAMERA.PITCH_MIN, Math.min(CONFIG.CAMERA.PITCH_MAX, this.camPitch));

    // ---- Joueur ----
    player.update(dt, input, this.camYaw);
    player.onStep = () => this.audio.play('step');

    // Interactions
    this._updateInteractions();

    // ---- Ennemis ----
    this.enemyManager.update(dt, player, {
      onAggro: (e) => {
        if (e.isBoss) this.audio.play('boss');
        else this.audio.play('growl', { volume: 0.7 });
      },
      onTelegraph: (e) => {
        this.particles.burst('telegraph', e.pos.clone().setY(e.pos.y + 0.4), e.isBoss ? 2 : 1);
      },
      onAttackStart: (e) => this.audio.play('swing', { volume: 0.8 }),
      applyHit: (e) => this._enemyHitPlayer(e),
      applySlam: (e) => this._bossSlam(e),
      onBossRage: (e) => {
        this.ui.notify('⚔ Marcus entre en rage !');
        this.audio.play('boss');
        this.particles.burst('deathGlow', e.pos.clone().setY(e.pos.y + 1), 2.5);
      },
    });

    // ---- Combat du joueur ----
    this._playerCombat(dt);

    // ---- Monde : jour/nuit, PNJ, particules ----
    const hhmm = this.world.updateTime(dt);
    this.ui.setClock(hhmm);
    this.world.updateNPCs(dt, this.elapsed);

    // Feux follets nocturnes
    this.fireflyTimer += dt;
    if (this.fireflyTimer > 0.5) {
      this.fireflyTimer = 0;
      if (this.world._isNight(this.world.dayTime)) {
        for (const f of this.world.fireflies) {
          if (Math.random() < 0.3) {
            this.particles.spawn({
              pos: [f.x + (Math.random() - 0.5) * 4, f.yBase + Math.sin(this.elapsed + f.phase) * 0.5, f.z + (Math.random() - 0.5) * 4],
              vel: [(Math.random() - 0.5) * 0.4, 0.2, (Math.random() - 0.5) * 0.4],
              life: 3, size: 0.14, color: [0.9, 0.95, 0.4], gravity: 0, drag: 0.1,
            });
          }
        }
      }
    }

    // Fontaine
    this.fountainTimer += dt;
    if (this.fountainTimer > 0.16) {
      this.fountainTimer = 0;
      this.particles.burst('fountain', new THREE.Vector3(0, 6.2, 0));
    }

    this.particles.update(dt);

    // ---- Combo counter ----
    if (this.comboTimer > 0) this.comboTimer -= dt;
    else this.combo = 0;
    this.ui.setCombo(this.combo);

    // ---- HUD ----
    this.ui.setStats({
      hp: player.hp, maxHp: player.maxHpLevel || this.state.maxHp,
      stamina: player.stamina, maxStamina: this.state.maxStamina,
      level: this.state.level, xpPct: this.state.xpPct,
    });

    // Boss bar
    const boss = this.enemyManager.boss;
    if (boss && boss.state !== 'dead' && boss.pos.distanceTo(player.pos) < 40) {
      this.ui.setBoss(boss.cfg.name, boss.hp / boss.maxHp);
    } else {
      this.ui.setBoss(null, null);
    }

    // ---- Minimap ----
    this._drawMinimap();

    // ---- Caméra 3e personne ----
    this._updateCamera(dt);

    // ---- Dialogue actif ----
    if (this.dialogue) this._updateDialogue();
  }

  // ------------------------------------------------------------------
  _updateInteractions() {
    const player = this.player;
    let nearest = null;
    let nearestD = CONFIG.PLAYER.INTERACT_RANGE;

    for (const npc of this.world.npcs) {
      const d = npc.model.position.distanceTo(player.pos);
      if (d < nearestD) { nearestD = d; nearest = { kind: 'npc', npc }; }
    }

    // Point de sauvegarde
    if (this.world.saveStone) {
      const d = this.world.saveStone.position.distanceTo(player.pos);
      if (d < nearestD) { nearestD = d; nearest = { kind: 'save', pos: this.world.saveStone.position }; }
    }

    if (this.dialogue) {
      this.ui.setInteract(null);
      return;
    }

    this.ui.setInteract(nearest ? (nearest.kind === 'npc' ? nearest.npc.interact : 'Activer le point de sauvegarde') : null);

    if (this.input.interactQueued && nearest) {
      if (nearest.kind === 'npc') {
        this._startDialogue(nearest.npc);
      } else {
        this.state.savePoint = { x: nearest.pos.x, z: nearest.pos.z };
        this.ui.notify('✦ Point de sauvegarde activé');
        this.audio.play('pickup');
        this.particles.burst('magic', nearest.pos.clone().setY(nearest.pos.y + 1.4));
      }
    }
  }

  _startDialogue(npc) {
    const res = this.quests.talkTo(npc.name);
    const lines = res.lines.length ? res.lines : npc.dialogue.map(t => ({ who: npc.name, text: t }));
    this.dialogue = { npc, lines, idx: 0 };
    this.ui.setInteract(`Parler — ${npc.name}`);
    this._showDialogueLine();
    if (npc.name === 'Emilia' && this.state.questState === 'report') {
      this.quests.completeReport();
    }
  }

  _showDialogueLine() {
    const { npc, lines, idx } = this.dialogue;
    if (idx >= lines.length) {
      this._endDialogue();
      return;
    }
    const line = lines[idx];
    this.ui.notify(`💬 ${line.who} : « ${line.text} »`, 4200);
  }

  _updateDialogue() {
    if (this.input.interactQueued || this.input.attackQueued) {
      this.dialogue.idx++;
      this._showDialogueLine();
    }
  }

  _endDialogue() {
    this.dialogue = null;
    this.ui.setInteract(null);
  }

  // ------------------------------------------------------------------
  _playerCombat(dt) {
    const player = this.player;
    if (!player.consumeHitFrame()) return;

    const C = CONFIG.COMBAT;
    const reach = C.RANGE + 0.6;
    const fwd = new THREE.Vector3(Math.sin(player.facing), 0, Math.cos(player.facing));
    const hitPos = player.pos.clone().add(fwd.clone().multiplyScalar(1.2)).setY(player.pos.y + 1.0);

    let hitSomething = false;
    let bestD = reach + 1.5; // range de ciblage assisté

    for (const e of this.enemyManager.enemies) {
      if (e.state === 'dead') continue;
      const toEnemy = e.pos.clone().sub(player.pos);
      const d = toEnemy.length();
      if (d > reach + 1.2) continue;
      toEnemy.y = 0;
      toEnemy.normalize();
      const dot = toEnemy.dot(fwd);
      if (dot < Math.cos(C.ARC)) continue;
      hitSomething = true;

      // Dégâts
      const isCrit = Math.random() < C.CRIT_CHANCE;
      let dmg = C.DAMAGES[Math.min(player.comboIndex, 2)] * (isCrit ? C.CRIT_MULT : 1);
      dmg = Math.round(dmg * (1 + (this.state.level - 1) * 0.08));

      const dir = e.pos.clone().sub(player.pos).setY(0).normalize();
      const died = e.takeDamage(dmg, dir);

      this.particles.burst(isCrit ? 'hit' : 'blood', e.pos.clone().setY(e.pos.y + e.cfg.height * 0.6), isCrit ? 1.6 : 1);
      this.audio.play(isCrit ? 'crit' : 'hit');
      this.hitstop = C.HITSTOP + (isCrit ? 0.05 : 0);

      // Recul
      e.pos.x += dir.x * C.KNOCKBACK * 0.25;
      e.pos.z += dir.z * C.KNOCKBACK * 0.25;

      this.combo++;
      this.comboTimer = 2.4;

      if (died) {
        this._onEnemyKilled(e);
      }
      void bestD;
    }

    if (!hitSomething) {
      this.audio.play('swing');
    }
  }

  _onEnemyKilled(e) {
    this.state.kills++;
    this.ui.notify(`${e.cfg.name} vaincu ! +${e.cfg.xp} XP`);
    this.particles.burst('death', e.pos.clone().setY(e.pos.y + 0.8), 1.4);
    this.particles.burst('deathGlow', e.pos.clone().setY(e.pos.y + 0.8), 1);
    this.audio.play('death');

    const leveled = this.state.addXp(e.cfg.xp);
    if (leveled) {
      this.audio.play('levelup');
      this.ui.notify(`⬆ Niveau ${this.state.level} ! Santé et stamina augmentées.`);
      this.particles.burst('levelup', this.player.pos.clone().setY(this.player.pos.y + 1), 1.5);
      this.player.maxHpLevel = this.state.maxHp;
      this.player.bonusHp = this.state.maxHp - CONFIG.PLAYER.MAX_HP;
    }

    if (e.isBoss) {
      this.quests.onBossDefeated();
      this._victory();
    } else if (e.type === 'guard') {
      this.quests.onGuardKill();
    } else {
      this.quests.onKill(e.type);
    }
  }

  _enemyHitPlayer(e) {
    const player = this.player;
    const cfg = e.cfg;
    const dir = player.pos.clone().sub(e.pos).setY(0).normalize();
    const dmg = cfg.damage * (e.ragePhase ? 1.3 : 1);

    const dodged = player.takeDamage(dmg, e, dir);
    if (dodged) {
      this.particles.burst('blood', player.pos.clone().setY(player.pos.y + 1.2), 1);
      this.audio.play('hurt');
      this.hitstop = 0.06;

      if (player.hp <= 0) this._die(e.cfg.name);
    }
  }

  _bossSlam(e) {
    const cfg = e.cfg;
    const player = this.player;
    const d = player.pos.distanceTo(e.pos);
    this.particles.burst('slam', e.pos.clone().setY(e.pos.y + 0.3), 2.2);
    this.audio.play('slam');
    this.hitstop = 0.1;

    if (d < cfg.slamRadius) {
      const dir = player.pos.clone().sub(e.pos).setY(0).normalize();
      const fallOff = 1 - d / cfg.slamRadius;
      if (player.takeDamage(cfg.slamDamage * (0.6 + fallOff * 0.4), e, dir)) {
        this.audio.play('hurt');
        if (player.hp <= 0) this._die(cfg.name);
      }
    }
  }

  _die(reason) {
    this.mode = 'dead';
    this.state.deaths++;
    this.ui.setDeathReason(`Vaincu par ${reason} — « Retour par la Mort » #${this.state.deaths}`);
    this.ui.showScreen('death');
    this.audio.play('death');
    this.particles.burst('deathGlow', this.player.pos.clone().setY(1), 3);
    this.input.unlock();
  }

  returnByDeath() {
    // Reset : joueur au checkpoint, ennemis régénérés, HP restaurés
    this.audio.init();
    this.audio.play('return');
    this.particles.burst('return', this.player.pos.clone().setY(1), 3);

    this.state.returnCount++;
    this.player.respawn(this.state.savePoint);
    this.player.maxHpLevel = this.state.maxHp;
    this.player.bonusHp = this.state.maxHp - CONFIG.PLAYER.MAX_HP;

    // Les ennemis restent blessés — mais le boss se soigne partiellement
    const boss = this.enemyManager.boss;
    if (boss) {
      boss.hp = Math.max(boss.hp, boss.maxHp * 0.55);
      boss.state = 'idle';
      boss.pos.set(0, this.world.getHeight(0, 22), 22);
    }

    // Wolgarm autour du boss re-téléportent
    for (const e of this.enemyManager.enemies) {
      if (e.state !== 'dead' && !e.isBoss) {
        e.pos.set(e.home.x, this.world.getHeight(e.home.x, e.home.y), e.home.y);
        e.state = 'idle';
      }
    }

    this.mode = 'playing';
    this.ui.showScreen('hide');
    this.ui.showHud(true);
    this.ui.setDeaths(this.state.deaths);
    this.ui.notify('⟲ Le temps remonte… « Je meurs, et je recommence. »', 3800);
    this.input.lock();
  }

  _victory() {
    this.mode = 'victory';
    this.ui.setVictoryStats(`Niveau ${this.state.level} · ${this.state.kills} ennemis vaincus · ${this.state.deaths} retours par la Mort`);
    this.ui.showScreen('victory');
    this.audio.play('levelup');
    this.input.unlock();
  }

  // ------------------------------------------------------------------
  _updateCamera(dt) {
    const p = this.player.pos;
    const target = new THREE.Vector3(p.x, p.y + CONFIG.PLAYER.EYE_HEIGHT, p.z);

    const dist = this.camDist;
    const cx = target.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist;
    const cz = target.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist;
    const cy = target.y + Math.sin(this.camPitch) * dist;

    // Anti-clipping grossier : garder au-dessus du sol
    const groundH = this.world.getHeight(cx, cz) + 0.5;
    const desired = new THREE.Vector3(cx, Math.max(cy, groundH), cz);

    this.camPos.lerp(desired, Math.min(1, dt * CONFIG.CAMERA.SMOOTH));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(target);
  }

  // ------------------------------------------------------------------
  _drawMinimap() {
    const canvas = this.ui.el.minimap;
    const ctx2 = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const scale = W / 150; // portée de vue : 75 unités de rayon
    const px = this.player.pos.x;
    const pz = this.player.pos.z;

    ctx2.clearRect(0, 0, W, H);
    ctx2.fillStyle = 'rgba(18, 22, 30, 0.82)';
    ctx2.beginPath();
    ctx2.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2);
    ctx2.fill();

    ctx2.save();
    ctx2.beginPath();
    ctx2.arc(W / 2, H / 2, W / 2 - 4, 0, Math.PI * 2);
    ctx2.clip();

    const toMap = (x, z) => [W / 2 + (x - px) * scale, H / 2 + (z - pz) * scale];

    // Remparts (cercle)
    ctx2.strokeStyle = 'rgba(200, 190, 160, 0.8)';
    ctx2.lineWidth = 2.5;
    const [cwx, cwz] = toMap(0, 0);
    ctx2.beginPath();
    ctx2.arc(cwx, cwz, CONFIG.WORLD.CITY.radius * scale, 0, Math.PI * 2);
    ctx2.stroke();

    // Lac
    const [lx, lz] = toMap(CONFIG.WORLD.LAKE.x, CONFIG.WORLD.LAKE.z);
    ctx2.fillStyle = 'rgba(80, 140, 200, 0.7)';
    ctx2.beginPath();
    ctx2.arc(lx, lz, CONFIG.WORLD.LAKE.r * scale, 0, Math.PI * 2);
    ctx2.fill();

    // PNJ (points verts)
    ctx2.fillStyle = '#7dd87d';
    for (const npc of this.world.npcs) {
      const [nx, nz] = toMap(npc.model.position.x, npc.model.position.z);
      ctx2.fillRect(nx - 1.5, nz - 1.5, 3, 3);
    }

    // Ennemis (points rouges)
    for (const e of this.enemyManager.enemies) {
      if (e.state === 'dead') continue;
      const [ex, ez] = toMap(e.pos.x, e.pos.z);
      ctx2.fillStyle = e.isBoss ? '#ff5533' : '#e04040';
      ctx2.beginPath();
      ctx2.arc(ex, ez, e.isBoss ? 4 : 2.5, 0, Math.PI * 2);
      ctx2.fill();
    }

    // Point de sauvegarde
    const sp = this.state.savePoint;
    const [sx, sz] = toMap(sp.x, sp.z);
    ctx2.fillStyle = '#a583ff';
    ctx2.beginPath();
    ctx2.arc(sx, sz, 3, 0, Math.PI * 2);
    ctx2.fill();

    // Joueur (flèche orientée)
    const [jx, jz] = toMap(px, pz);
    ctx2.save();
    ctx2.translate(jx, jz);
    ctx2.rotate(-this.player.facing + Math.PI);
    ctx2.fillStyle = '#fff';
    ctx2.beginPath();
    ctx2.moveTo(0, -6);
    ctx2.lineTo(4, 5);
    ctx2.lineTo(0, 2.5);
    ctx2.lineTo(-4, 5);
    ctx2.closePath();
    ctx2.fill();
    ctx2.restore();

    ctx2.restore();

    // Bordure
    ctx2.strokeStyle = 'rgba(220, 200, 150, 0.9)';
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    ctx2.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2);
    ctx2.stroke();

    // Boussole : nord relatif
    const north = ((-this.player.facing * 180 / Math.PI) % 360 + 360) % 360;
    this.ui.el.compass.textContent = `N ${Math.round(north)}° ▲`;
  }
}
