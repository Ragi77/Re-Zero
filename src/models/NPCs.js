/**
 * Modèles procéduraux — PNJ (Emilia, Puck, Old Rom, villageois, chevalier Reinhard).
 */

import * as THREE from 'three';

function mat(color, { rough = 0.8, metal = 0.05, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity });
}

/** PNJ humanoïde simple avec robe/tunique et cheveux — réutilisé pour villageois */
export function buildVillager(name, { hairColor = 0x5a3d28, clothColor = 0x7a6a52, hairStyle = 'short', scale = 1 } = {}) {
  const g = new THREE.Group();

  const SKIN = mat(0xf0c8a0, { rough: 0.7 });

  // Robe / tunique
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.30, 0.88, 10), mat(clothColor, { rough: 0.9 }));
  robe.position.y = 0.68;
  g.add(robe);

  const torsoUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.32, 10), mat(clothColor, { rough: 0.9 }));
  torsoUpper.position.y = 1.24;
  g.add(torsoUpper);

  // Tête
  const head = new THREE.Group();
  head.position.y = 1.62;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), SKIN);
  skull.scale.set(1, 1.1, 0.95);
  head.add(skull);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), mat(0x2a2018, { rough: 0.2 }));
    eye.position.set(s * 0.065, 0.015, 0.15);
    head.add(eye);
  }

  const hairMat = mat(hairColor, { rough: 0.95 });
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.y = 0.045;
  head.add(hair);

  if (hairStyle === 'ponytail') {
    const pony = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.35, 8), hairMat);
    pony.position.set(0, -0.05, -0.16);
    pony.rotation.x = 0.5;
    head.add(pony);
  } else if (hairStyle === 'long') {
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.5, 10), hairMat);
    back.position.set(0, -0.2, -0.08);
    head.add(back);
  }

  g.add(head);

  // Bras fixes
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.52, 8), mat(clothColor));
    arm.position.set(s * 0.24, 1.1, 0);
    arm.rotation.z = s * 0.12;
    g.add(arm);
  }

  g.scale.setScalar(scale);
  return { group: g, head };
}

/** Emilia — cheveux argentés, robe blanche-violette, gemme magique */
export function buildEmilia() {
  const g = new THREE.Group();

  const SKIN = mat(0xf3d8c0, { rough: 0.6 });
  const HAIR = mat(0xd8d8e8, { rough: 0.85 });
  const DRESS = mat(0xf2f0f4, { rough: 0.9 });
  const ACCENT = mat(0x8b6fc9, { rough: 0.8 });
  const GEM = new THREE.MeshStandardMaterial({ color: 0x4a3a8a, emissive: 0x7a5fd8, emissiveIntensity: 1.4 });

  // Robe longue
  const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 1.05, 14), DRESS);
  dress.position.y = 0.62;
  g.add(dress);

  // Torse / bustier
  const bust = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.38, 12), DRESS);
  bust.position.y = 1.28;
  g.add(bust);
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 12), ACCENT);
  sash.position.y = 1.08;
  g.add(sash);

  // Épaules
  for (const s of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), DRESS);
    pauldron.position.set(s * 0.2, 1.46, 0);
    g.add(pauldron);
  }

  // Bras
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.48, 8), SKIN);
    arm.position.set(s * 0.22, 1.16, 0.02);
    arm.rotation.z = s * 0.08;
    g.add(arm);
  }

  // Tête
  const head = new THREE.Group();
  head.position.y = 1.72;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), SKIN);
  skull.scale.set(1, 1.08, 0.95);
  head.add(skull);

  // Yeux violets
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mat(0x7a5fd8, { rough: 0.15 }));
    eye.position.set(s * 0.075, 0.02, 0.16);
    head.add(eye);
  }

  // Longs cheveux argentés
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), HAIR);
  hairTop.position.y = 0.05;
  head.add(hairTop);
  const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.75, 12), HAIR);
  hairBack.position.set(0, -0.28, -0.10);
  head.add(hairBack);
  // Mèches latérales
  for (const s of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4, 8), HAIR);
    lock.position.set(s * 0.16, -0.12, 0.06);
    lock.rotation.z = s * 0.35;
    head.add(lock);
  }

  // Fleur/gemme dans les cheveux
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), GEM);
  gem.position.set(-0.13, 0.16, 0.12);
  head.add(gem);

  g.add(head);

  return { group: g, head, gem };
}

/** Puck — esprit-chat gris flottant */
export function buildPuck() {
  const g = new THREE.Group();

  const FUR = mat(0xb8b8c8, { rough: 0.95 });
  const INNER_EAR = mat(0xd8a8b8, { rough: 0.9 });
  const EYE = new THREE.MeshStandardMaterial({ color: 0x1a1a28, emissive: 0x3344cc, emissiveIntensity: 0.8 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), FUR);
  body.scale.set(1, 0.95, 0.95);
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), FUR);
  head.position.set(0, 0.1, 0.07);
  g.add(head);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 6), FUR);
    ear.position.set(s * 0.06, 0.2, 0.05);
    ear.rotation.z = s * -0.2;
    g.add(ear);
    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 6), INNER_EAR);
    earIn.position.set(s * 0.06, 0.2, 0.08);
    earIn.rotation.z = s * -0.2;
    g.add(earIn);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), EYE);
    eye.position.set(s * 0.045, 0.12, 0.16);
    g.add(eye);
  }

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), mat(0xe8e8f0));
  snout.position.set(0, 0.07, 0.18);
  g.add(snout);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 8), FUR);
  tail.position.set(0, -0.05, -0.16);
  tail.rotation.x = -1.2;
  g.add(tail);

  // Lévitation : petit halo
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.14, 0.2, 20),
    new THREE.MeshBasicMaterial({ color: 0x8899ff, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.28;
  g.add(halo);

  return { group: g, halo };
}

/** Old Rom — marchande géante du ghetto, tablier et bandeau */
export function buildOldRom() {
  const g = new THREE.Group();

  const SKIN = mat(0xdbb490, { rough: 0.75 });
  const DRESS = mat(0x8a5a3a, { rough: 0.95 });
  const APRON = mat(0xd8d2c0, { rough: 0.95 });
  const BAND = mat(0x5a8a5a, { rough: 0.9 });

  const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.55, 1.25, 12), DRESS);
  dress.position.y = 0.78;
  g.add(dress);

  const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.7, 12, 1, true, -0.7, 1.4), APRON);
  apron.position.y = 0.6;
  g.add(apron);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.5, 12), DRESS);
  torso.position.y = 1.65;
  g.add(torso);

  const head = new THREE.Group();
  head.position.y = 2.1;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), SKIN);
  skull.scale.set(1, 1.05, 0.95);
  head.add(skull);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), mat(0x2a2018, { rough: 0.2 }));
    eye.position.set(s * 0.085, 0.0, 0.2);
    head.add(eye);
  }

  // Bandeau sur les cheveux gris
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), mat(0xc8c4bc, { rough: 0.95 }));
  hair.position.y = 0.05;
  head.add(hair);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), BAND);
  band.position.y = 0.1;
  band.rotation.x = Math.PI / 2 - 0.15;
  head.add(band);

  g.add(head);

  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.7, 8), SKIN);
    arm.position.set(s * 0.4, 1.6, 0);
    arm.rotation.z = s * 0.15;
    g.add(arm);
  }

  return { group: g, head };
}

/** Reinhard — chevalier aux cheveux rouges, épée au fourreau */
export function buildReinhard() {
  const g = new THREE.Group();

  const SKIN = mat(0xf0c8a0, { rough: 0.6 });
  const HAIR = mat(0xd84838, { rough: 0.85 });
  const UNIFORM = mat(0x2a3a5e, { rough: 0.8 });
  const WHITE = mat(0xf0f0f4, { rough: 0.8 });
  const GOLD = mat(0xd8b44c, { rough: 0.3, metal: 0.8 });

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.95, 10), UNIFORM);
  legs.position.y = 0.55;
  g.add(legs);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.66, 10), UNIFORM);
  torso.position.y = 1.35;
  g.add(torso);
  const chestWhite = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.12), WHITE);
  chestWhite.position.set(0, 1.38, 0.17);
  g.add(chestWhite);

  const head = new THREE.Group();
  head.position.y = 1.85;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), SKIN);
  skull.scale.set(1, 1.06, 0.95);
  head.add(skull);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), mat(0x2f6fd8, { rough: 0.15 }));
    eye.position.set(s * 0.075, 0.02, 0.16);
    head.add(eye);
  }
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), HAIR);
  hairTop.position.y = 0.05;
  head.add(hairTop);
  const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.1), HAIR);
  bangs.position.set(0, 0.12, 0.15);
  head.add(bangs);
  g.add(head);

  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.6, 8), UNIFORM);
    arm.position.set(s * 0.3, 1.28, 0);
    arm.rotation.z = s * 0.1;
    g.add(arm);
  }

  // Épée au fourreau à la hanche
  const scabbard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.05), mat(0x2a2a30, { rough: 0.6 }));
  scabbard.position.set(-0.28, 0.95, -0.12);
  scabbard.rotation.z = 0.25;
  g.add(scabbard);

  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8), GOLD);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(0.1, 1.5, 0.24);
  g.add(badge);

  return { group: g, head };
}
