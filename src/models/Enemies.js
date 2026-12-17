/**
 * Modèles procéduraux — Ennemis & Boss.
 * Wolgarm (loup des ombres), Garde royal, Capitaine Marcus (boss).
 */

import * as THREE from 'three';

function mat(color, { rough = 0.8, metal = 0.05, emissive = 0x000000, emissiveIntensity = 0, flat = false } = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity, flatShading: flat });
}

/** Wolgarm — bête noire massive, yeux rouges luisants */
export function buildWolgarm() {
  const g = new THREE.Group();

  const FUR = mat(0x2b2b33, { rough: 0.95, flat: true });
  const DARK = mat(0x1a1a20, { rough: 0.95, flat: true });
  const EYE = new THREE.MeshStandardMaterial({ color: 0x200000, emissive: 0xff2200, emissiveIntensity: 2.2 });

  // Corps
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), FUR);
  body.scale.set(1, 0.92, 1.42);
  body.position.y = 0.98;
  g.add(body);

  // Poitrail plus sombre
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), DARK);
  chest.scale.set(1, 0.9, 1.1);
  chest.position.set(0, 0.92, 0.42);
  g.add(chest);

  // Tête
  const head = new THREE.Group();
  head.position.set(0, 1.18, 0.78);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.5), FUR);
  skull.position.y = 0;
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.3), DARK);
  snout.position.set(0, -0.08, 0.36);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), mat(0x0a0a0c));
  nose.position.set(0, -0.02, 0.52);
  head.add(nose);

  // Mâchoire + crocs
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.2, 0.16);
  const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.34), DARK);
  jawMesh.position.z = 0.14;
  jaw.add(jawMesh);
  const fangMat = mat(0xe8e4da, { rough: 0.35 });
  for (const s of [-1, 1]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 5), fangMat);
    fang.position.set(s * 0.09, 0.09, 0.24);
    fang.rotation.x = Math.PI;
    jaw.add(fang);
  }
  head.add(jaw);

  // Oreilles pointues
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 5), FUR);
    ear.position.set(s * 0.18, 0.32, -0.05);
    ear.rotation.z = s * -0.22;
    head.add(ear);
  }

  // Yeux luisants
  const eyeGeo = new THREE.SphereGeometry(0.05, 8, 8);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, EYE);
    eye.position.set(s * 0.14, 0.06, 0.26);
    head.add(eye);
  }

  g.add(head);

  // Queue
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 8), FUR);
  tail.position.set(0, 1.05, -0.85);
  tail.rotation.x = -0.9;
  g.add(tail);

  // Pattes (4 pivots)
  const legMat = DARK;
  const legs = [];
  const positions = [
    [-0.34, 0.62], [0.34, 0.62], [-0.30, -0.55], [0.30, -0.55],
  ];
  positions.forEach(([x, z]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.78, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.5, 8), legMat);
    upper.position.y = -0.25;
    pivot.add(upper);
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.24), mat(0x111114));
    paw.position.y = -0.52;
    pivot.add(paw);
    g.add(pivot);
    legs.push(pivot);
  });

  // Aura d'ombre pulsante sous la bête
  const aura = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 24),
    new THREE.MeshBasicMaterial({ color: 0x992200, transparent: true, opacity: 0.16, depthWrite: false })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.03;
  g.add(aura);

  return { group: g, head, jaw, tail, legs, aura };
}

/** Garde Royal — soldat en armure avec épée et bouclier */
export function buildRoyalGuard() {
  const g = new THREE.Group();

  const ARMOR = mat(0x8b93a3, { rough: 0.45, metal: 0.65, flat: true });
  const ARMOR_DARK = mat(0x5c6373, { rough: 0.5, metal: 0.6, flat: true });
  const CLOTH = mat(0x23356e, { rough: 0.9 });
  const SKIN = mat(0xf0c39a, { rough: 0.7 });
  const GOLD = mat(0xc9a44c, { rough: 0.35, metal: 0.8 });
  const EYE = new THREE.MeshBasicMaterial({ color: 0x2a2f3a });

  // Jambes
  const legs = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.14, 0.92, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.44, 8), CLOTH);
    thigh.position.y = -0.22;
    pivot.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.44;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.42, 8), ARMOR_DARK);
    shin.position.y = -0.21;
    knee.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), mat(0x33363e));
    boot.position.set(0, -0.44, 0.05);
    knee.add(boot);
    pivot.add(knee);
    g.add(pivot);
    legs.push({ pivot, knee });
  }

  // Torse cuirassé
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.24, 0.66, 10), ARMOR);
  torso.position.y = 1.28;
  g.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 10), mat(0x5a3d22));
  belt.position.y = 0.94;
  g.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.03), GOLD);
  buckle.position.set(0, 0.94, 0.26);
  g.add(buckle);

  // Emblème royal (cercle doré sur poitrine)
  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 10), GOLD);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 1.42, 0.29);
  g.add(emblem);

  // Épaulettes
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), ARMOR);
    pauldron.position.set(side * 0.33, 1.55, 0);
    pauldron.rotation.z = side * 0.25;
    g.add(pauldron);
  }

  // Tête : casque à visière
  const head = new THREE.Group();
  head.position.y = 1.86;
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), ARMOR);
  helm.scale.set(1, 1.15, 1);
  head.add(helm);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.06), ARMOR_DARK);
  visor.position.set(0, 0.0, 0.19);
  head.add(visor);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), EYE);
    eye.position.set(s * 0.09, 0.0, 0.21);
    head.add(eye);
  }
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 8), mat(0x1f4fa3, { rough: 0.8 }));
  plume.position.y = 0.24;
  head.add(plume);
  g.add(head);

  // Bras droits : épée ; bras gauche : bouclier
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.38, 1.52, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.34, 8), ARMOR);
    upper.position.y = -0.17;
    pivot.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.34;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.3, 8), ARMOR_DARK);
    lower.position.y = -0.15;
    elbow.add(lower);
    pivot.add(elbow);
    g.add(pivot);
    arms.push({ pivot, elbow, side });
  }

  // Épée (main droite)
  const sword = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.018), new THREE.MeshStandardMaterial({ color: 0xd8dde8, roughness: 0.25, metalness: 0.9 }));
  blade.position.y = 0.5;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.05), GOLD);
  guard.position.y = 0.06;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 8), mat(0x3a2a1a));
  grip.position.y = -0.05;
  sword.add(grip, guard, blade);
  sword.position.y = -0.32;
  arms[1].elbow.add(sword);

  // Bouclier (main gauche)
  const shield = new THREE.Group();
  const shieldMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.06, 8), ARMOR);
  shieldMesh.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.03, 8, 18), GOLD);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), GOLD);
  boss.position.z = 0.06;
  shield.add(shieldMesh, rim, boss);
  shield.position.set(0, -0.2, 0.1);
  arms[0].elbow.add(shield);

  return { group: g, head, arms, legs };
}

/** Capitaine Marcus — boss massif, armure noire-dorée, épée géante */
export function buildBoss() {
  const g = new THREE.Group();

  const ARMOR = mat(0x3a3d46, { rough: 0.4, metal: 0.75, flat: true });
  const GOLD = mat(0xc9a44c, { rough: 0.3, metal: 0.9 });
  const CAPE = mat(0x7e1420, { rough: 0.95, side: THREE.DoubleSide });
  const PLUME = mat(0xe0d6c2, { rough: 0.9 });
  const EYE = new THREE.MeshStandardMaterial({ color: 0x301111, emissive: 0xff6600, emissiveIntensity: 1.6 });

  // Jambes massives
  const legs = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.19, 1.18, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.56, 10), ARMOR);
    thigh.position.y = -0.28;
    pivot.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.56;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.56, 10), ARMOR);
    shin.position.y = -0.28;
    knee.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.38), mat(0x22242a));
    boot.position.set(0, -0.58, 0.06);
    knee.add(boot);
    pivot.add(knee);
    g.add(pivot);
    legs.push({ pivot, knee });
  }

  // Torse colossal
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.92, 12), ARMOR);
  torso.position.y = 1.66;
  g.add(torso);
  const chestGold = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.1), GOLD);
  chestGold.position.set(0, 1.85, 0.36);
  g.add(chestGold);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.12, 12), mat(0x4a3418));
  belt.position.y = 1.2;
  g.add(belt);

  // Cape
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.15, 1, 1), CAPE);
  cape.position.set(0, 1.5, -0.42);
  cape.rotation.x = 0.12;
  g.add(cape);

  // Épaulettes dorées à pointes
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), GOLD);
    pauldron.position.set(side * 0.5, 2.08, 0);
    pauldron.rotation.z = side * 0.3;
    g.add(pauldron);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 6), ARMOR);
    spike.position.set(side * 0.5, 2.34, 0);
    spike.rotation.z = side * -0.25;
    g.add(spike);
  }

  // Tête
  const head = new THREE.Group();
  head.position.y = 2.42;
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), ARMOR);
  helm.scale.set(1, 1.15, 1);
  head.add(helm);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.08), mat(0x14151a));
  visor.position.set(0, 0.0, 0.24);
  head.add(visor);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), EYE);
    eye.position.set(s * 0.11, 0.0, 0.27);
    head.add(eye);
  }
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.32), GOLD);
  crest.position.set(0, 0.36, 0);
  head.add(crest);
  const plume = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), PLUME);
  plume.scale.set(0.5, 1, 1.6);
  plume.position.set(0, 0.4, 0.1);
  head.add(plume);
  g.add(head);

  // Bras
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.52, 2.02, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.46, 10), ARMOR);
    upper.position.y = -0.23;
    pivot.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.46;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.09, 0.42, 10), ARMOR);
    lower.position.y = -0.21;
    elbow.add(lower);
    const gauntlet = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), GOLD);
    gauntlet.position.y = -0.46;
    elbow.add(gauntlet);
    pivot.add(elbow);
    g.add(pivot);
    arms.push({ pivot, elbow, side });
  }

  // Épée géante deux-mains
  const greatsword = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 0.04), new THREE.MeshStandardMaterial({ color: 0x525a6e, roughness: 0.3, metalness: 0.85 }));
  blade.position.y = 0.85;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 0.012), new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: 0.15, metalness: 0.95 }));
  edge.position.y = 0.85;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.09), GOLD);
  guard.position.y = 0.09;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 8), mat(0x2a1e12));
  grip.position.y = -0.08;
  greatsword.add(grip, guard, blade, edge);
  greatsword.position.set(0, -0.5, 0.1);
  arms[1].elbow.add(greatsword);

  return { group: g, head, arms, legs, cape, greatsword };
}
