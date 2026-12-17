/**
 * Assemblage du monde : terrain, capitale (remparts, tours, porte, cathédrale,
 * maisons, fontaine, lampadaires, charrettes), lac, forêt, rochers,
 * PNJ, point de sauvegarde, cycle jour/nuit.
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { makeRandom } from '../core/Noise.js';
import { createTerrain, createLake } from './Terrain.js';
import {
  buildHouse, buildTower, buildWallSegment, buildGate, buildCathedral,
  buildFountain, buildLampPost, buildTree, buildRock, buildCart,
} from '../models/Architecture.js';
import { buildEmilia, buildPuck, buildOldRom, buildReinhard, buildVillager } from '../models/NPCs.js';

export class World {
  constructor(scene) {
    this.scene = scene;
    this.rng = makeRandom(CONFIG.WORLD.SEED);

    this.colliders = [];      // cylindres { x, z, r }
    this.interactables = [];  // { type, pos, data }
    this.npcs = [];
    this.dayTime = CONFIG.TIME.START_HOUR; // 0..1
    this.updateables = [];
  }

  build() {
    const W = CONFIG.WORLD;

    // ---- Terrain & lac ----
    const terrain = createTerrain();
    this.terrain = terrain;
    this.scene.add(terrain.mesh);

    const lake = createLake();
    this.lake = lake;
    this.scene.add(lake.mesh);

    // ---- Ciel & éclairage ----
    this._buildSky();

    // ---- Capitale ----
    this._buildCity();

    // ---- Nature : forêt & rochers ----
    this._buildNature();

    // ---- PNJ ----
    this._buildNPCs();

    // ---- Point de sauvegarde ----
    this._buildSavePoint();

    return this;
  }

  getHeight(x, z) {
    return this.terrain.sample(x, z);
  }

  // ------------------------------------------------------------------
  _buildSky() {
    // Dôme dégradé mis à jour par cycle jour/nuit
    const skyGeo = new THREE.SphereGeometry(CONFIG.WORLD.SIZE * 0.9, 24, 16);
    this.skyColors = {
      top: new THREE.Color(0x2a4a8a),
      bottom: new THREE.Color(0xbfd6ea),
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: this.skyColors.top },
        bottomColor: { value: this.skyColors.bottom },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vPos;
        void main() {
          float h = normalize(vPos).y * 0.5 + 0.5;
          gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.8)), 1.0);
        }`,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Soleil / lune
    this.sun = new THREE.DirectionalLight(0xfff2d8, 2.0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -70;
    this.sun.shadow.camera.right = 70;
    this.sun.shadow.camera.top = 70;
    this.sun.shadow.camera.bottom = -70;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.bias = -0.0004;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.hemi = new THREE.HemisphereLight(0xbfd6ea, 0x4a5a3a, 0.75);
    this.scene.add(this.hemi);

    this.moon = new THREE.DirectionalLight(0x8899cc, 0.0);
    this.scene.add(this.moon);

    // Étoiles
    const starGeo = new THREE.BufferGeometry();
    const starCount = 900;
    const sp = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = this.rng() * Math.PI * 2;
      const phi = Math.acos(this.rng() * 0.95);
      const r = CONFIG.WORLD.SIZE * 0.85;
      sp[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      sp[i * 3 + 1] = Math.cos(phi) * r;
      sp[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: true, transparent: true, opacity: 0.9 }));
    this.scene.add(this.stars);
  }

  _addCollider(x, z, r) { this.colliders.push({ x, z, r }); }

  _place(obj, x, z, y = null) {
    const h = this.getHeight(x, z);
    obj.position.set(x, y !== null ? y : h, z);
    this.scene.add(obj);
    return obj;
  }

  // ------------------------------------------------------------------
  _buildCity() {
    const C = CONFIG.WORLD.CITY;

    // --- Enceinte : remparts octogonaux interrompus par la porte ---
    const wallR = C.radius;
    const nSides = 8;
    for (let i = 0; i < nSides; i++) {
      const a0 = (i / nSides) * Math.PI * 2;
      const a1 = ((i + 1) / nSides) * Math.PI * 2;
      const skipGate = i === Math.floor(nSides * 0.75); // face nord
      if (skipGate) continue;

      const x0 = Math.cos(a0) * wallR, z0 = Math.sin(a0) * wallR;
      const x1 = Math.cos(a1) * wallR, z1 = Math.sin(a1) * wallR;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const len = Math.hypot(x1 - x0, z1 - z0);
      const seg = buildWallSegment({ length: len * 0.96, height: 7, thickness: 2.4 });
      seg.position.set(cx, this.getHeight(cx, cz), cz);
      seg.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      this.scene.add(seg);
      this._addCollider(cx, cz, 2.4);

      // Tour à chaque angle
      const tower = buildTower({ radius: 3, height: 11 + (i % 2) * 2 });
      tower.position.set(x0, this.getHeight(x0, z0), z0);
      this.scene.add(tower);
      this._addCollider(x0, z0, 3.2);
    }

    // --- Grande porte (nord) ---
    const gate = buildGate({ width: 10, height: 8 });
    this._place(gate, 0, -wallR);
    this.interactables.push({ type: 'gate', pos: new THREE.Vector3(0, 0, -wallR), data: {} });
    this._addCollider(-wallR + 0, -wallR, 8); // côtés de la porte
    this.gatePos = new THREE.Vector3(0, 0, -wallR);

    // --- Cathédrale au fond sud ---
    const cathedral = buildCathedral();
    this._place(cathedral, 0, 34, this.getHeight(0, 34));
    cathedral.rotation.y = Math.PI; // face à la place
    this._addCollider(0, 30, 12);
    this._addCollider(-7, 44, 5);
    this._addCollider(7, 44, 5);

    // --- Place centrale : fontaine + pavage ---
    const fountain = buildFountain();
    this._place(fountain, 0, 0, 0.05);
    this._addCollider(0, 0, 5.6);
    this.fountain = fountain;

    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(CONFIG.WORLD.PLAZA_RADIUS + 4, 36),
      new THREE.MeshStandardMaterial({ color: 0xa9a294, roughness: 0.92 })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.08;
    this.scene.add(plaza);

    // Pavé décoratif autour de la fontaine
    const cobble = new THREE.Mesh(
      new THREE.RingGeometry(5.6, CONFIG.WORLD.PLAZA_RADIUS + 4, 36, 2),
      new THREE.MeshStandardMaterial({ color: 0x968f82, roughness: 0.95 })
    );
    cobble.rotation.x = -Math.PI / 2;
    cobble.position.y = 0.1;
    this.scene.add(cobble);

    // --- Maisons en cercles concentriques ---
    const rings = [
      { r: 26, count: 10, scale: 1 },
      { r: 36, count: 13, scale: 1.1 },
      { r: 47, count: 16, scale: 0.95 },
    ];
    rings.forEach(({ r, count, scale }, ringIdx) => {
      for (let i = 0; i < count; i++) {
        // Ouvrir l'axe nord (entrée de la ville) et l'axe cathédrale
        const a = (i / count) * Math.PI * 2 + 0.18;
        const dx = Math.cos(a) * r, dz = Math.sin(a) * r;
        if (Math.abs(dx) < 7 && dz < -r * 0.5) continue;
        if (Math.abs(dx) < 9 && dz > r * 0.72) continue;

        const house = buildHouse({
          width: (5.2 + this.rng() * 2.2) * scale,
          depth: (4.4 + this.rng() * 1.6) * scale,
          height: (3.4 + this.rng() * 1.4) * scale,
          floors: 2,
          plasterColor: [0xe8e0cc, 0xd8ceb2, 0xe2d5c0, 0xd0c8b0][Math.floor(this.rng() * 4)],
          roofColor: [0xa8543c, 0x8a4438, 0xb06448, 0x96543a][Math.floor(this.rng() * 4)],
        });
        this._place(house, dx, dz);
        house.rotation.y = -a + Math.PI / 2 + (this.rng() - 0.5) * 0.2;
        this._addCollider(dx, dz, Math.max(house.userData.w || 4, 4) * 0.55 + 1.2);
      }
    });

    // --- Lampadaires ---
    const lampPositions = [
      [8, -4], [-8, -4], [8, 6], [-8, 6], [0, -14], [0, 16],
      [12, -30], [-12, -30], [14, 26], [-14, 26], [0, -52],
    ];
    lampPositions.forEach(([x, z], i) => {
      const lamp = buildLampPost({ intensity: i < 8 ? 14 : 0 });
      this._place(lamp, x, z);
      if (lamp.userData.light) this.updateables.push((dt, hour) => {
        lamp.userData.light.intensity = this._isNight(hour) ? 14 : 0;
      });
      this._addCollider(x, z, 0.35);
    });

    // --- Charrettes de marché ---
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.6;
      const cart = buildCart();
      this._place(cart, Math.cos(a) * 10, Math.sin(a) * 10);
      cart.rotation.y = a + Math.PI;
    }

    // --- Feux follets nocturnes (particules gérées par Game via fireflies[]) ---
    this.fireflies = [];
    for (let i = 0; i < 14; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = 12 + this.rng() * 40;
      this.fireflies.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        phase: this.rng() * 10,
        yBase: 1.2 + this.rng() * 2,
      });
    }
  }

  // ------------------------------------------------------------------
  _buildNature() {
    const W = CONFIG.WORLD;
    const cityR = W.CITY.radius + 12;

    // Forêt
    for (let i = 0; i < W.TREE_COUNT; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = cityR + this.rng() * (W.SIZE * 0.42 - cityR);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.hypot(x - W.LAKE.x, z - W.LAKE.z) < W.LAKE.r + 4) continue;
      const h = this.getHeight(x, z);
      if (h < 0.4 || h > 20) continue;
      const tree = buildTree({ height: 5 + this.rng() * 4, leafColor: [0x3f7d3a, 0x4f8a3a, 0x356a3a, 0x5a8a44][Math.floor(this.rng() * 4)], rng: this.rng });
      tree.position.set(x, h, z);
      tree.rotation.y = this.rng() * Math.PI * 2;
      this.scene.add(tree);
      this._addCollider(x, z, 0.6);
    }

    // Rochers
    for (let i = 0; i < W.ROCK_COUNT; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = cityR * 0.6 + this.rng() * (W.SIZE * 0.44);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.hypot(x - W.LAKE.x, z - W.LAKE.z) < W.LAKE.r + 2) continue;
      const rock = buildRock({ scale: 0.8 + this.rng() * 2.4, rng: this.rng });
      rock.position.set(x, this.getHeight(x, z) + 0.1, z);
      rock.rotation.y = this.rng() * Math.PI * 2;
      this.scene.add(rock);
      this._addCollider(x, z, rock.scale.x * 0.8);
    }
  }

  // ------------------------------------------------------------------
  _buildNPCs() {
    // Emilia près de la fontaine
    const emilia = buildEmilia();
    this._place(emilia.group, 3.2, 5.5);
    emilia.group.rotation.y = Math.PI * 0.85;
    this.npcs.push({
      name: 'Emilia',
      model: emilia.group,
      interact: 'Parler à Emilia',
      dialogue: [
        "Subaru… tu es vraiment là. Cette ville est en danger, je le sens.",
        "Le Capitaine Marcus a perdu la raison. Il garde la place du marché et attaque quiconque s'approche.",
        "Si quelqu'un peut l'arrêter sans le tuer… c'est toi. Je crois en toi.",
      ],
    });
    this._addCollider(3.2, 5.5, 0.5);

    // Puck flottant près d'Emilia
    const puck = buildPuck();
    this._place(puck.group, 4.4, 6.8, 1.9);
    this.npcs.push({
      name: 'Puck',
      model: puck.group,
      floaty: true,
      interact: 'Parler à Puck',
      dialogue: [
        "Oh ? Un humain qui sent la mort de loin. Intéressant…",
        "Écoute-moi bien : les Wolgarm rôdent hors les murs la nuit. Ne sors pas sans avoir compris leur rythme.",
      ],
    });
    this.puck = puck;

    // Old Rom près d'une maison
    const rom = buildOldRom();
    this._place(rom.group, -13, 14);
    rom.group.rotation.y = Math.PI * 0.4;
    this.npcs.push({
      name: 'Old Rom',
      model: rom.group,
      interact: 'Parler à Old Rom',
      dialogue: [
        "Tiens tiens, un gamin de l'autre monde ! Je peux le sentir, moi.",
        "Besoin d'infos ? Les Wolgarm craignent la lumière. Attends l'aube pour chasser.",
      ],
    });
    this._addCollider(-13, 14, 0.8);

    // Reinhard à l'entrée nord
    const reinhard = buildReinhard();
    this._place(reinhard.group, 3, -48);
    reinhard.group.rotation.y = 0;
    this.npcs.push({
      name: 'Reinhard',
      model: reinhard.group,
      interact: 'Parler à Reinhard',
      dialogue: [
        "Je suis Reinhard van Astrea, chevalier du royaume.",
        "Marcus est mon ancien capitaine. Sa lame ne connaît plus la mesure… Mais peut-être qu'une volonté plus forte que la sienne le ramènera.",
        "Prends : le peuple compte sur toi, Subarou.",
      ],
    });
    this._addCollider(3, -48, 0.5);

    // Villageois
    const villagerDefs = [
      [ -6, 10, 'Kini', 0x6a4a30, 0x7a6a52, 'short' ],
      [ 7, 12, 'Malon', 0x8a5a28, 0x9a8a6a, 'ponytail' ],
      [ -9, -8, 'Toto', 0x3a3a3a, 0x5a6a7a, 'short' ],
      [ 11, -14, 'Sera', 0xb06a38, 0x8a5a6a, 'long' ],
      [ -16, -20, 'Boso', 0x2a2a30, 0x6a7a5a, 'short' ],
    ];
    villagerDefs.forEach(([x, z, name, hair, cloth, hairStyle]) => {
      const v = buildVillager(name, { hairColor: hair, clothColor: cloth, hairStyle });
      this._place(v.group, x, z);
      v.group.rotation.y = this.rng() * Math.PI * 2;
      this.npcs.push({
        name,
        model: v.group,
        interact: `Parler à ${name}`,
        dialogue: [
          "La place du marché est fermée… le Capitaine a tout bloqué.",
          "On raconte que des bêtes noires attaquent les fermes après le coucher du soleil.",
          "Fais attention à toi, voyageur.",
        ].slice(0, 1 + Math.floor(this.rng() * 3)),
      });
    });
  }

  _buildSavePoint() {
    // Pierre de checkpoint — un menhir runique près de la place
    const g = new THREE.Group();
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.7, 2.6, 6),
      new THREE.MeshStandardMaterial({ color: 0x6a6a7a, roughness: 0.6, metalness: 0.3 })
    );
    stone.position.y = 1.3;
    g.add(stone);
    const rune = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.05, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x6644cc, emissive: 0x8855ff, emissiveIntensity: 2.2, roughness: 0.3 })
    );
    rune.position.y = 1.7;
    g.add(rune);
    const glow = new THREE.PointLight(0x8855ff, 6, 10, 2);
    glow.position.y = 1.8;
    g.add(glow);

    this._place(g, -4, -20);
    this._addCollider(-4, -20, 0.8);
    this.savePointPos = new THREE.Vector3(-4, 0, -20);
    this.saveStone = g;

    // Pulsation de la rune
    const runeMat = rune.material;
    this.updateables.push((dt) => {
      runeMat.emissiveIntensity = 1.6 + Math.sin(performance.now() * 0.003) * 0.8;
      rune.rotation.y += dt * 0.5;
    });
  }

  // ------------------------------------------------------------------
  _isNight(hour) { return hour < 0.23 || hour > 0.77; }

  /** Cycle jour/nuit — retourne l'heure affichée */
  updateTime(dt) {
    this.dayTime = (this.dayTime + dt / CONFIG.TIME.DAY_LENGTH) % 1;
    const hour = this.dayTime;

    const sunAngle = (hour - 0.25) * Math.PI * 2; // 0.25 = lever du soleil à l'est
    const sunH = Math.sin(sunAngle);
    const sunDir = new THREE.Vector3(Math.cos(sunAngle) * 0.6, sunH, 0.35).normalize();

    this.sun.position.copy(sunDir).multiplyScalar(140);
    this.sun.target.position.set(0, 0, 0);
    const dayStrength = Math.max(0, sunH);

    // Intensités
    this.sun.intensity = dayStrength * 2.0;
    this.moon.position.copy(sunDir).multiplyScalar(-140);
    this.moon.intensity = Math.max(0, -sunH) * 0.35;
    this.hemi.intensity = 0.2 + dayStrength * 0.65;

    // Couleurs du ciel
    const dawnDusk = Math.exp(-Math.pow(Math.abs(sunH) * 6, 2)); // proche de l'horizon
    const dayTop = new THREE.Color(0x2a63c4);
    const dayBottom = new THREE.Color(0xbfd6ea);
    const nightTop = new THREE.Color(0x060a1e);
    const nightBottom = new THREE.Color(0x141a33);
    const duskBottom = new THREE.Color(0xe8845a);

    this.skyColors.top.copy(nightTop).lerp(dayTop, dayStrength);
    this.skyColors.bottom.copy(nightBottom).lerp(dayBottom, dayStrength);
    this.skyColors.bottom.lerp(duskBottom, dawnDusk * 0.65);

    // Brouillard assorti
    const fogColor = this.skyColors.bottom.clone();
    this.scene.fog.color.copy(fogColor);
    this.scene.fog.near = 60 + dayStrength * 40;
    this.scene.fog.far = 240 + dayStrength * 100;

    // Étoiles
    this.stars.material.opacity = 1 - dayStrength;

    // Couleur du soleil au couchant
    this.sun.color.setHex(0xfff2d8).lerp(new THREE.Color(0xff9a52), dawnDusk);

    // Lampadaires & updateables dépendant de l'heure
    for (const fn of this.updateables) fn(dt, hour);

    // Eau : ondulation
    if (this.lake) {
      this.lake.material.emissiveIntensity = 0.25 + Math.sin(performance.now() * 0.0012) * 0.1;
    }

    const hh = Math.floor(hour * 24);
    const mm = Math.floor((hour * 24 - hh) * 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  /** Animation d'oscillation des PNJ flottants (Puck) */
  updateNPCs(dt, t) {
    for (const npc of this.npcs) {
      if (npc.floaty) {
        npc.model.position.y = 1.9 + Math.sin(t * 1.6) * 0.18;
        npc.model.rotation.y += dt * 0.6;
      } else {
        npc.model.position.y = this.getHeight(npc.model.position.x, npc.model.position.z);
      }
    }
    if (this.puck) {
      this.puck.halo.material.opacity = 0.25 + Math.sin(t * 3) * 0.12;
    }
  }

  /** Résolution de collision cylindrique — renvoie la position corrigée */
  resolveCollisions(pos, radius) {
    for (const c of this.colliders) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const minDist = c.r + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < minDist * minDist && d2 > 0.00001) {
        const d = Math.sqrt(d2);
        const push = (minDist - d) / d;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }
    // Limites du monde
    const lim = CONFIG.WORLD.SIZE * 0.46;
    pos.x = Math.max(-lim, Math.min(lim, pos.x));
    pos.z = Math.max(-lim, Math.min(lim, pos.z));
    return pos;
  }

  /** Le point est-il dans le lac ? */
  isInLake(x, z) {
    return Math.hypot(x - CONFIG.WORLD.LAKE.x, z - CONFIG.WORLD.LAKE.z) < CONFIG.WORLD.LAKE.r * 0.92;
  }
}
