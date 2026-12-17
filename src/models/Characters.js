/**
 * Modèles procéduraux — Héros (Subarou) : hiérarchie de groupes animables.
 * Style stylisé "anime" : jersey noir, survêtement gris, cheveux bruns hérissés.
 */

import * as THREE from 'three';

const SKIN = 0xffd5ad;
const HAIR = 0x4a3728;
const JERSEY = 0x1a1a1f;
const TRACK = 0x8a8f99;
const SHOE = 0x23262d;
const EYE = 0x35281c;

function mat(color, { rough = 0.75, metal = 0.05, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity });
}

export function buildSubaru() {
  const g = new THREE.Group();

  // ----- Torse (jersey) -----
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.22, 0.62, 12),
    mat(JERSEY, { rough: 0.85 })
  );
  torso.position.y = 1.12;
  g.add(torso);

  // Épaules arrondies
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat(JERSEY));
    shoulder.position.set(s * 0.30, 1.38, 0);
    g.add(shoulder);
  }

  // Bande d'épaule orange (maillot de sport)
  const stripeGeo = new THREE.TorusGeometry(0.2, 0.045, 8, 20, Math.PI * 0.75);
  for (const s of [-1, 1]) {
    const stripe = new THREE.Mesh(stripeGeo, mat(0xd86a2e, { rough: 0.7 }));
    stripe.position.set(s * 0.30, 1.36, 0);
    stripe.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    stripe.rotation.x = 0.3;
    g.add(stripe);
  }

  // ----- Cou + tête -----
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.10, 8), mat(SKIN));
  neck.position.y = 1.47;
  g.add(neck);

  const head = new THREE.Group();
  head.position.y = 1.72;

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), mat(SKIN, { rough: 0.6 }));
  skull.scale.set(1, 1.12, 0.95);
  head.add(skull);

  // Yeux stylisés
  const eyeGeo = new THREE.SphereGeometry(0.035, 8, 8);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, mat(EYE, { rough: 0.2 }));
    eye.position.set(s * 0.085, 0.02, 0.185);
    head.add(eye);
  }

  // Cheveux hérissés — cônes orientés
  const hairMat = mat(HAIR, { rough: 0.9 });
  const hairBase = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairBase.position.y = 0.055;
  hairBase.scale.set(1.05, 1.1, 1.05);
  head.add(hairBase);

  const spikes = [
    [0.05, 0.22, 0.03, 0.45, 0.02], [0.02, 0.24, 0.06, 0.35, 0.1], [0.07, 0.21, 0.05, 0.3, -0.06],
    [0.04, 0.25, -0.06, 0.4, 0.05], [0.06, 0.22, -0.02, 0.38, -0.08], [0.03, 0.24, 0.1, 0.4, 0.12],
    [0.05, 0.26, 0.01, 0.33, 0.0], [0.02, 0.22, -0.1, 0.36, -0.1],
  ];
  spikes.forEach(([x, y, z, r, tilt]) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(r * 0.055, r * 0.55, 6), hairMat);
    spike.position.set(x, y, z);
    spike.rotation.set(Math.PI * 0.82 + tilt, 0, 0);
    head.add(spike);
  });

  g.add(head);

  // ----- Bras (groupes pivotant à l'épaule) -----
  const armMat = mat(SKIN, { rough: 0.6 });
  const sleeves = [
    { side: -1 }, { side: 1 },
  ];
  const armGroups = [];

  sleeves.forEach(({ side }) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.36, 1.36, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.30, 8), mat(JERSEY));
    upper.position.y = -0.15;
    armPivot.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.30;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.28, 8), armMat);
    lower.position.y = -0.14;
    elbow.add(lower);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), armMat);
    hand.position.y = -0.30;
    elbow.add(hand);

    armPivot.add(elbow);
    g.add(armPivot);
    armGroups.push({ pivot: armPivot, elbow });
  });

  // Épée invisible par défaut (visible pendant les combos)
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.28, 0.06);
  swordGroup.visible = false;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.75, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xcfd6e4, roughness: 0.25, metalness: 0.9 })
  );
  blade.position.y = -0.42;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), mat(0x8a6d3b, { metal: 0.6, rough: 0.4 }));
  guard.position.y = -0.06;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8), mat(0x3a2a1a));
  grip.position.y = 0.02;
  swordGroup.add(grip, guard, blade);
  armGroups[1].elbow.add(swordGroup);

  // ----- Jambes (survêtement) -----
  const legMat = mat(TRACK, { rough: 0.9 });
  const legGroups = [];

  for (const side of [-1, 1]) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.13, 0.86, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.42, 10), legMat);
    thigh.position.y = -0.21;
    legPivot.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.40, 10), legMat);
    shin.position.y = -0.20;
    knee.add(shin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.24), mat(SHOE));
    shoe.position.set(0, -0.42, 0.045);
    knee.add(shoe);

    legPivot.add(knee);
    g.add(legPivot);
    legGroups.push({ pivot: legPivot, knee });
  }

  return {
    group: g,
    head,
    armL: armGroups[0],
    armR: armGroups[1],
    legL: legGroups[0],
    legR: legGroups[1],
    sword: swordGroup,
  };
}
