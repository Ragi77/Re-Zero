/**
 * Système de particules GPU-friendly (THREE.Points + shader custom).
 * Un pool de particules simulées en JS, rendues en un seul draw call.
 */

import * as THREE from 'three';

const VERT = `
attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;
varying vec4 vColor;
void main() {
  vColor = vec4(aColor, aAlpha);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (300.0 / max(0.001, -mv.z));
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = `
varying vec4 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float glow = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor.rgb, vColor.a * glow);
}`;

const PRESETS = {
  hit:        { count: 14, color: [1.0, 0.72, 0.25], size: 0.35, speed: 6, life: 0.5, gravity: -4, drag: 2.5, spread: 1.0 },
  blood:      { count: 10, color: [0.55, 0.05, 0.05], size: 0.28, speed: 4, life: 0.6, gravity: -9, drag: 1.5, spread: 0.9 },
  dust:       { count: 8,  color: [0.55, 0.48, 0.38], size: 0.5,  speed: 2.2, life: 0.8, gravity: -1, drag: 3, spread: 1.2 },
  heal:       { count: 12, color: [0.35, 0.9, 0.45],  size: 0.3,  speed: 1.4, life: 1.2, gravity: 2.5, drag: 1.5, spread: 1.6 },
  magic:      { count: 16, color: [0.65, 0.4, 1.0],   size: 0.32, speed: 3.5, life: 0.9, gravity: 1.5, drag: 2, spread: 1.0 },
  ice:        { count: 14, color: [0.6, 0.85, 1.0],   size: 0.3,  speed: 3, life: 1.0, gravity: -2, drag: 2, spread: 1.2 },
  death:      { count: 26, color: [0.15, 0.1, 0.2],   size: 0.7,  speed: 3.5, life: 1.4, gravity: 1.2, drag: 2, spread: 1.4 },
  deathGlow:  { count: 12, color: [1.0, 0.25, 0.15],  size: 0.35, speed: 5, life: 0.8, gravity: -2, drag: 2, spread: 1.2 },
  telegraph:  { count: 18, color: [1.0, 0.15, 0.1],   size: 0.4,  speed: 2.6, life: 0.6, gravity: 0, drag: 4, spread: 1.0 },
  slam:       { count: 40, color: [1.0, 0.55, 0.2],   size: 0.55, speed: 9, life: 0.7, gravity: -5, drag: 2, spread: 1.0 },
  return:     { count: 36, color: [0.55, 0.4, 1.0],   size: 0.45, speed: 6, life: 1.1, gravity: 2, drag: 2, spread: 1.6 },
  levelup:    { count: 30, color: [1.0, 0.85, 0.3],   size: 0.4,  speed: 4, life: 1.2, gravity: 3.5, drag: 2, spread: 1.8 },
  fountain:   { count: 3,  color: [0.75, 0.9, 1.0],   size: 0.22, speed: 4.5, life: 1.1, gravity: -9, drag: 0.4, spread: 0.25 },
  firefly:    { count: 1,  color: [0.9, 0.95, 0.4],   size: 0.18, speed: 0.2, life: 3.5, gravity: 0.15, drag: 0.2, spread: 1.0 },
};

export class ParticleSystem {
  constructor(scene, max = 6000) {
    this.max = max;
    this.list = [];

    this.positions = new Float32Array(max * 3);
    this.colors = new Float32Array(max * 3);
    this.sizes = new Float32Array(max);
    this.alphas = new Float32Array(max);

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setDrawRange(0, 0);

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  spawn({ pos, vel = [0, 0, 0], life = 1, size = 0.3, color = [1, 1, 1], gravity = 0, drag = 0 }) {
    if (this.list.length >= this.max) return;
    this.list.push({
      x: pos[0], y: pos[1], z: pos[2],
      vx: vel[0], vy: vel[1], vz: vel[2],
      life, maxLife: life,
      size, r: color[0], g: color[1], b: color[2],
      gravity, drag,
    });
  }

  /** Explosion prédéfinie (voir PRESETS) */
  burst(kind, position, scale = 1) {
    const p = PRESETS[kind];
    if (!p) return;
    const n = Math.max(1, Math.round(p.count * scale));
    for (let i = 0; i < n; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const s = p.speed * (0.4 + Math.random() * 0.6) * scale;
      const spread = p.spread;
      this.spawn({
        pos: [position.x, position.y, position.z],
        vel: [
          Math.sin(phi) * Math.cos(theta) * s * spread,
          Math.cos(phi) * s * spread + 1,
          Math.sin(phi) * Math.sin(theta) * s * spread,
        ],
        life: p.life * (0.6 + Math.random() * 0.7),
        size: p.size * (0.7 + Math.random() * 0.8),
        color: p.color,
        gravity: p.gravity,
        drag: p.drag,
      });
    }
  }

  update(dt) {
    const list = this.list;
    let w = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      const damp = 1 - Math.min(1, p.drag * dt);
      p.vx *= damp;
      p.vz *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      list[w++] = p;
    }
    list.length = w;

    for (let i = 0; i < w; i++) {
      const p = list[i];
      const i3 = i * 3;
      this.positions[i3] = p.x;
      this.positions[i3 + 1] = p.y;
      this.positions[i3 + 2] = p.z;
      this.colors[i3] = p.r;
      this.colors[i3 + 1] = p.g;
      this.colors[i3 + 2] = p.b;
      this.sizes[i] = p.size * (0.4 + 0.6 * (p.life / p.maxLife));
      this.alphas[i] = Math.min(1, p.life / p.maxLife * 1.6);
    }

    this.geometry.setDrawRange(0, w);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
  }
}
