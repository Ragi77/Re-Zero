/**
 * Terrain procédural avec fBm : collines en périphérie, plaine au centre (ville),
 * creux pour le lac, rivage doux. Génération de vertex colors par pente/altitude.
 */

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { makeNoise, makeRandom } from '../core/Noise.js';
import { smoothstep } from '../config.js';

export function createTerrain() {
  const W = CONFIG.WORLD;
  const noise = makeNoise(W.SEED);
  const size = W.SIZE;
  const seg = W.SEGMENTS;

  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const lakeX = W.LAKE.x, lakeZ = W.LAKE.z, lakeR = W.LAKE.r;
  const cityR = W.CITY.radius;

  // Palette du sol
  const cGrass = new THREE.Color(0x5d8a46);
  const cGrassDark = new THREE.Color(0x47702f);
  const cDirt = new THREE.Color(0x8a6a44);
  const cSand = new THREE.Color(0xcbb98a);
  const cRock = new THREE.Color(0x7d7a70);
  const cSnow = new THREE.Color(0xe8e8ec);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    const distCity = Math.hypot(x, z);

    // Relief : fBm + montagnes au bord
    let h = noise.fbm(x * 0.012, z * 0.012, 4) * 7 - 2;
    const mountainMask = smoothstep(size * 0.32, size * 0.5, distCity);
    h += mountainMask * (noise.fbm(x * 0.025 + 100, z * 0.025 - 50, 3) * 26);

    // Aplatissement de la ville
    const cityFlat = 1 - smoothstep(cityR * 0.72, cityR * 1.35, distCity);
    h = h * (1 - cityFlat * 0.94);

    // Creux du lac
    const dLake = Math.hypot(x - lakeX, z - lakeZ);
    const lakeDip = 1 - smoothstep(lakeR * 0.55, lakeR, dLake);
    h -= lakeDip * 7;

    // Rivage de sable autour du lac
    const beach = smoothstep(lakeR * 1.25, lakeR * 0.98, dLake) * (1 - lakeDip);

    pos.setY(i, h);

    // Couleur
    const c = new THREE.Color();
    const slopeApprox = noise.fbm(x * 0.05 + 7, z * 0.05 + 3, 2);
    if (h > 16) {
      c.copy(cSnow).lerp(cRock, smoothstep(22, 14, h) * 0.6);
    } else if (h > 8) {
      c.copy(cRock).lerp(cGrassDark, smoothstep(10, 7, h));
    } else if (beach > 0.25 || (dLake < lakeR * 1.28 && h < 0.5)) {
      c.copy(cSand);
    } else {
      const patch = noise.fbm(x * 0.06, z * 0.06, 3);
      c.copy(cGrass).lerp(cGrassDark, patch * 0.8);
      c.lerp(cDirt, smoothstep(0.55, 0.85, slopeApprox) * 0.3);
    }
    // Chemins piétinés près de la ville
    const pathMask = smoothstep(cityR * 1.1, cityR * 0.5, distCity);
    c.lerp(cDirt, pathMask * 0.25);

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;

  // Grille d'échantillonnage pour getHeight(x, z)
  const sample = (wx, wz) => {
    let h = noise.fbm(wx * 0.012, wz * 0.012, 4) * 7 - 2;
    const distCity = Math.hypot(wx, wz);
    const mountainMask = smoothstep(size * 0.32, size * 0.5, distCity);
    h += mountainMask * (noise.fbm(wx * 0.025 + 100, wz * 0.025 - 50, 3) * 26);
    const cityFlat = 1 - smoothstep(cityR * 0.72, cityR * 1.35, distCity);
    h = h * (1 - cityFlat * 0.94);
    const dLake = Math.hypot(wx - lakeX, wz - lakeZ);
    const lakeDip = 1 - smoothstep(lakeR * 0.55, lakeR, dLake);
    h -= lakeDip * 7;
    return h;
  };

  return { mesh, sample };
}

/** Étendue d'eau du lac — plan animé avec shader de vagues */
export function createLake() {
  const W = CONFIG.WORLD;
  const geo = new THREE.CircleGeometry(W.LAKE.r * 1.05, 40);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({
    color: 0x2f6f9e,
    transparent: true,
    opacity: 0.82,
    roughness: 0.08,
    metalness: 0.55,
    emissive: 0x0a2033,
    emissiveIntensity: 0.4,
  });

  const water = new THREE.Mesh(geo, mat);
  water.position.set(W.LAKE.x, W.WATER_LEVEL, W.LAKE.z);

  return { mesh: water, material: mat };
}
