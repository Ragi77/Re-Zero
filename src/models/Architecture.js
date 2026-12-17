/**
 * Modèles procéduraux — Capitale de Lugunica :
 * remparts, portail, casernes, maisons à colombages, tours, cathédrale,
 * place centrale avec fontaine, lampadaires, échafaudages.
 */

import * as THREE from 'three';

function mat(color, { rough = 0.85, metal = 0.05, flat = false } = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: flat });
}

/** Murs de maison à colombages : plâtre + poutres bois + toit à forte pente */
export function buildHouse({ width = 6, depth = 5, height = 3.2, floors = 2, plasterColor = 0xe8e0cc, beamColor = 0x6a4a2e, roofColor = 0xa8543c } = {}) {
  const g = new THREE.Group();

  const PLASTER = mat(plasterColor, { rough: 0.9 });
  const BEAM = mat(beamColor, { rough: 0.95 });
  const ROOF = mat(roofColor, { rough: 0.95 });

  // Corps
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), PLASTER);
  body.position.y = height / 2;
  g.add(body);

  // Poutres verticales/horizontales
  const beamW = 0.16;
  const addBeamX = (x, y0, y1) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(beamW, y1 - y0, 0.08), BEAM);
    b.position.set(x, (y0 + y1) / 2, depth / 2 + 0.04);
    g.add(b);
  };
  addBeamX(-width / 2 + 0.3, 0, height);
  addBeamX(width / 2 - 0.3, 0, height);
  addBeamX(0, 0, height);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(width, beamW, 0.08), BEAM);
  mid.position.set(0, height * 0.55, depth / 2 + 0.04);
  g.add(mid);
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(width, beamW, 0.08), BEAM);
  topBeam.position.set(0, height - beamW / 2, depth / 2 + 0.04);
  g.add(topBeam);
  // Diagonales décoratives
  for (const x of [-width / 4, width / 4]) {
    const diag = new THREE.Mesh(new THREE.BoxGeometry(width * 0.4, beamW, 0.08), BEAM);
    diag.position.set(x, height * 0.28, depth / 2 + 0.04);
    diag.rotation.z = x > 0 ? 0.5 : -0.5;
    g.add(diag);
  }

  // Fenêtres à volets
  const winH = 0.7;
  const winW = 0.6;
  for (let f = 0; f < floors; f++) {
    const wy = height * (0.28 + f * 0.45);
    for (const wx of [-width / 4, width / 4]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.12, winH + 0.12, 0.06), BEAM);
      frame.position.set(wx, wy, depth / 2 + 0.02);
      g.add(frame);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(winW, winH, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x8fb8d8, roughness: 0.2, metalness: 0.6, emissive: 0x223344, emissiveIntensity: 0.25 })
      );
      glass.position.set(wx, wy, depth / 2 + 0.045);
      g.add(glass);
    }
  }

  // Porte
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.08), mat(0x4a3018, { rough: 0.9 }));
  door.position.set(0, 0.8, depth / 2 + 0.02);
  g.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(0xc9a44c, { metal: 0.8, rough: 0.35 }));
  knob.position.set(0.3, 0.85, depth / 2 + 0.09);
  g.add(knob);

  // Toit à deux pans
  const roofLen = depth + 1.4;
  const roofH = height * 0.6;
  for (const s of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(width + 0.9, 0.12, Math.hypot(roofH, roofLen / 2)), ROOF);
    slope.position.set(0, height + roofH / 2, s * (roofLen / 4));
    slope.rotation.x = s * Math.atan2(roofH, roofLen / 2);
    g.add(slope);
  }
  const gableF = new THREE.Mesh(new THREE.BoxGeometry(width + 0.9, 0.2, 0.2), ROOF);
  gableF.position.set(0, height + roofH, 0);
  g.add(gableF);

  // Cheminée
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 0.5), mat(0x8a8a92, { rough: 0.95 }));
  chimney.position.set(width * 0.28, height + roofH * 0.7, -depth * 0.2);
  g.add(chimney);

  return g;
}

/** Tour de garde cylindrique en pierre avec toit conique */
export function buildTower({ radius = 3, height = 12, roofColor = 0x4a6f9e } = {}) {
  const g = new THREE.Group();
  const STONE = mat(0x9a958a, { rough: 0.95, flat: true });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, height, 12), STONE);
  shaft.position.y = height / 2;
  g.add(shaft);

  // Bandeaux de pierre
  for (let y = 2; y < height; y += 3.4) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.06, radius * 1.06, 0.25, 12), mat(0x7a756c, { flat: true }));
    band.position.y = y;
    g.add(band);
  }

  // Machicolation
  const corbel = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.25, radius * 1.1, 0.9, 12), mat(0x8a857c, { flat: true }));
  corbel.position.y = height + 0.45;
  g.add(corbel);

  // Meurtrières
  for (let i = 0; i < 6; i++) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.6, 0.3), mat(0x2a2a2e));
    const a = (i / 6) * Math.PI * 2;
    slit.position.set(Math.cos(a) * (radius + 0.12), height - 1.4, Math.sin(a) * (radius + 0.12));
    slit.rotation.y = -a;
    g.add(slit);
  }

  // Toit conique
  const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.35, radius * 1.9, 12), mat(roofColor, { rough: 0.85 }));
  cone.position.y = height + 0.9 + radius * 0.95;
  g.add(cone);

  // Fanion
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), mat(0x555));
  pole.position.y = height + 0.9 + radius * 1.9 + 0.8;
  g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshStandardMaterial({ color: 0x1f4fa3, side: THREE.DoubleSide, roughness: 0.9 }));
  flag.position.set(0.35, height + 0.9 + radius * 1.9 + 1.2, 0);
  g.add(flag);

  return g;
}

/** Rempart en pierre avec créneaux — segment entre deux tours */
export function buildWallSegment({ length = 16, height = 7, thickness = 2.2 } = {}) {
  const g = new THREE.Group();
  const STONE = mat(0x9a958a, { rough: 0.95, flat: true });
  const STONE_D = mat(0x87837a, { rough: 0.95, flat: true });

  const wall = new THREE.Mesh(new THREE.BoxGeometry(length, height, thickness), STONE);
  wall.position.y = height / 2;
  g.add(wall);

  // Créneaux
  const n = Math.floor(length / 2);
  for (let i = 0; i < n; i++) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, thickness * 0.9), STONE_D);
    merlon.position.set(-length / 2 + 1 + i * 2, height + 0.55, 0);
    g.add(merlon);
  }

  // Chaînage
  const base = new THREE.Mesh(new THREE.BoxGeometry(length + 0.4, 0.7, thickness + 0.4), STONE_D);
  base.position.y = 0.35;
  g.add(base);

  return g;
}

/** Grande porte de la ville — double battant, arche en pierre, blason */
export function buildGate({ width = 10, height = 8 } = {}) {
  const g = new THREE.Group();
  const STONE = mat(0x9a958a, { rough: 0.95, flat: true });
  const WOOD = mat(0x5a3d22, { rough: 0.9 });
  const IRON = mat(0x3a3a40, { rough: 0.5, metal: 0.7 });
  const GOLD = mat(0xc9a44c, { rough: 0.3, metal: 0.85 });

  // Pilastres
  for (const s of [-1, 1]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(1.6, height + 2, 2.6), STONE);
    pilaster.position.set(s * (width / 2 + 0.8), (height + 2) / 2, 0);
    g.add(pilaster);
  }

  // Linteau arche
  const arch = new THREE.Mesh(new THREE.BoxGeometry(width + 3.2, 1.6, 2.6), STONE);
  arch.position.y = height + 2 + 0.4;
  g.add(arch);
  const archCurve = new THREE.Mesh(new THREE.TorusGeometry(width / 2, 0.8, 10, 20, Math.PI), STONE);
  archCurve.position.set(0, height, 0);
  g.add(archCurve);

  // Battants de bois
  for (const s of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(width / 2, height - 0.2, 0.5), WOOD);
    leaf.position.set(s * width / 4, (height - 0.2) / 2, 0);
    g.add(leaf);
    // Renforts en fer
    for (let i = 0; i < 3; i++) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(width / 2 - 0.4, 0.18, 0.1), IRON);
      brace.position.set(s * width / 4, height * (0.25 + i * 0.3), 0.3);
      g.add(brace);
    }
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.7, 8), IRON);
    hinge.position.set(s * (width / 2 - 0.25), height * 0.8, 0.3);
    g.add(hinge);
  }

  // Blason royal au-dessus de l'arche
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.15, 12), GOLD);
  crest.rotation.x = Math.PI / 2;
  crest.position.set(0, height + 3.2, 0);
  g.add(crest);
  const dragonSimplified = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 4), mat(0x1f4fa3, { rough: 0.6 }));
  dragonSimplified.position.set(0, height + 3.2, 0.18);
  g.add(dragonSimplified);

  return g;
}

/** Cathédrale / palais du front — imposant, vitraux, flèches */
export function buildCathedral() {
  const g = new THREE.Group();
  const STONE = mat(0xb8b2a4, { rough: 0.85 });
  const STONE_D = mat(0x9a948a, { rough: 0.9, flat: true });
  const ROOF = mat(0x3f6fae, { rough: 0.7 });
  const GLASS = new THREE.MeshStandardMaterial({ color: 0x3a5fd8, roughness: 0.1, metalness: 0.7, emissive: 0x223a88, emissiveIntensity: 0.5 });

  // Nef centrale
  const nave = new THREE.Mesh(new THREE.BoxGeometry(14, 16, 34), STONE);
  nave.position.y = 8;
  g.add(nave);

  // Toit en appentis double
  for (const s of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.4, 35), ROOF);
    slope.position.set(s * 4.4, 16.8, 0);
    slope.rotation.z = s * 0.62;
    g.add(slope);
  }

  // Rose / vitrail central
  const rose = new THREE.Mesh(new THREE.CircleGeometry(2.4, 20), GLASS);
  rose.position.set(0, 12, 17.05);
  g.add(rose);
  const roseFrame = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.22, 10, 24), STONE_D);
  roseFrame.position.set(0, 12, 17.05);
  g.add(roseFrame);

  // Contreforts
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.2, 13, 1.2), STONE_D);
      buttress.position.set(s * 8.2, 6.5, -13 + i * 6.5);
      g.add(buttress);
      const archB = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 1.0), STONE_D);
      archB.position.set(s * 7.6, 11.5, -13 + i * 6.5);
      g.add(archB);
    }
  }

  // Flèches jumelles
  for (const s of [-1, 1]) {
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(4.5, 20, 4.5), STONE);
    towerBase.position.set(s * 6.4, 10, 15);
    g.add(towerBase);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.0, 10, 8), ROOF);
    spire.position.set(s * 6.4, 25, 15);
    g.add(spire);
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.4, 0.15), mat(0xc9a44c, { metal: 0.8, rough: 0.3 }));
    cross1.position.set(s * 6.4, 30.6, 15);
    g.add(cross1);
  }

  // Portail à triple arche
  for (const dx of [-3.5, 0, 3.5]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.6, 0.4), mat(0x4a3018, { rough: 0.9 }));
    door.position.set(dx, 2.3, 17.15);
    g.add(door);
    const frameArc = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.25, 8, 16, Math.PI), STONE_D);
    frameArc.position.set(dx, 4.6, 17.15);
    g.add(frameArc);
  }

  return g;
}

/** Fontaine monumentale de la place — bassin, vasques, statue du dragon */
export function buildFountain() {
  const g = new THREE.Group();
  const STONE = mat(0xc8c2b4, { rough: 0.7 });
  const STONE_D = mat(0xa8a296, { rough: 0.85 });
  const WATER = new THREE.MeshStandardMaterial({
    color: 0x4a9ad8, roughness: 0.05, metalness: 0.4,
    transparent: true, opacity: 0.85, emissive: 0x1a3a5a, emissiveIntensity: 0.3,
  });

  // Bassin
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 1.0, 24), STONE);
  basin.position.y = 0.5;
  g.add(basin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.22, 10, 30), STONE_D);
  rim.position.y = 1.0;
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(5.0, 30), WATER);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.95;
  g.add(water);

  // Colonne centrale
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 3.2, 14), STONE);
  column.position.y = 2.6;
  g.add(column);

  // Vasques étagées
  const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 0.5, 0.6, 20), STONE);
  bowl1.position.y = 4.4;
  g.add(bowl1);
  const water1 = new THREE.Mesh(new THREE.CircleGeometry(2.0, 20), WATER);
  water1.rotation.x = -Math.PI / 2;
  water1.position.y = 4.72;
  g.add(water1);

  const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.3, 0.4, 16), STONE);
  bowl2.position.y = 5.6;
  g.add(bowl2);
  const water2 = new THREE.Mesh(new THREE.CircleGeometry(1.05, 16), WATER);
  water2.rotation.x = -Math.PI / 2;
  water2.position.y = 5.82;
  g.add(water2);

  // Statue de dragon stylisée au sommet
  const dragon = new THREE.Group();
  const bodyD = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), STONE_D);
  bodyD.scale.set(1.2, 0.8, 1.5);
  bodyD.position.y = 6.4;
  dragon.add(bodyD);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.9, 8), STONE_D);
  neck.position.set(0, 6.9, 0.4);
  neck.rotation.x = -0.4;
  dragon.add(neck);
  const headD = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 6), STONE_D);
  headD.position.set(0, 7.5, 0.75);
  headD.rotation.x = 1.2;
  dragon.add(headD);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.3, 4), STONE_D);
    wing.position.set(s * 0.6, 6.8, -0.1);
    wing.rotation.set(0, 0, s * 2.0);
    dragon.add(wing);
  }
  const tailD = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.4, 6), STONE_D);
  tailD.position.set(0, 6.2, -0.8);
  tailD.rotation.x = 2.2;
  dragon.add(tailD);
  g.add(dragon);

  g.userData.waterMeshes = [water, water1, water2];

  return g;
}

/** Lampadaire municipal — fer forgé, lanterne chaude */
export function buildLampPost({ lightColor = 0xffb86b, intensity = 0 } = {}) {
  const g = new THREE.Group();
  const IRON = mat(0x2e2e34, { rough: 0.55, metal: 0.6 });
  const GLASS = new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: lightColor, emissiveIntensity: 1.2, roughness: 0.3 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.5, 10), IRON);
  base.position.y = 0.25;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.0, 8), IRON);
  pole.position.y = 1.9;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), IRON);
  arm.rotation.z = Math.PI / 2.4;
  arm.position.set(0.28, 3.4, 0);
  g.add(arm);

  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.36), GLASS);
  cage.position.set(0.55, 3.55, 0);
  g.add(cage);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.22, 6), IRON);
  cap.position.set(0.55, 3.9, 0);
  g.add(cap);

  if (intensity > 0) {
    const light = new THREE.PointLight(lightColor, intensity, 14, 2);
    light.position.set(0.55, 3.5, 0);
    g.add(light);
    g.userData.light = light;
  }

  return g;
}

/** Arbre stylisé — tronc volumétrique + houppier multi-sphères */
export function buildTree({ height = 6, leafColor = 0x3f7d3a, rng = Math.random } = {}) {
  const g = new THREE.Group();

  const trunkMat = mat(0x6a4a2e, { rough: 0.95, flat: true });
  const h = height * (0.8 + rng() * 0.5);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.045, h * 0.075, h * 0.55, 8), trunkMat);
  trunk.position.y = h * 0.28;
  g.add(trunk);

  // 2-3 branches
  const nBranches = 2 + Math.floor(rng() * 2);
  for (let i = 0; i < nBranches; i++) {
    const bl = h * (0.2 + rng() * 0.2);
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.02, h * 0.032, bl, 6), trunkMat);
    const a = rng() * Math.PI * 2;
    const tilt = 0.5 + rng() * 0.4;
    branch.position.set(Math.cos(a) * h * 0.1, h * 0.5 + rng() * h * 0.1, Math.sin(a) * h * 0.1);
    branch.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    g.add(branch);
  }

  // Houppier — grappes de sphères déformées
  const leafMat = mat(leafColor, { rough: 0.95, flat: true });
  const canopyY = h * 0.62;
  const blobs = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < blobs; i++) {
    const r = h * (0.14 + rng() * 0.12);
    const blob = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 7), leafMat);
    blob.position.set(
      (rng() - 0.5) * h * 0.32,
      canopyY + (rng() - 0.5) * h * 0.2,
      (rng() - 0.5) * h * 0.32
    );
    blob.scale.set(1, 0.8 + rng() * 0.35, 1);
    g.add(blob);
  }

  return g;
}

/** Rocher — icosahedron déformé */
export function buildRock({ scale = 1, rng = Math.random } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const v = 0.75 + rng() * 0.55;
    pos.setXYZ(i, pos.getX(i) * v, pos.getY(i) * v * 0.75, pos.getZ(i) * v);
  }
  geo.computeVertexNormals();
  const rock = new THREE.Mesh(geo, mat(0x8a857c, { rough: 0.98, flat: true }));
  rock.scale.setScalar(scale * (0.7 + rng() * 0.8));
  return rock;
}

/** Charrette de marché */
export function buildCart() {
  const g = new THREE.Group();
  const WOOD = mat(0x7a5836, { rough: 0.9 });
  const WHEEL = mat(0x5a3d22, { rough: 0.9 });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 1.1), WOOD);
  bed.position.y = 0.62;
  g.add(bed);
  const side = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 0.08), WOOD);
  side.position.set(0, 0.82, 0.55);
  g.add(side);
  const side2 = side.clone();
  side2.position.z = -0.55;
  g.add(side2);
  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 1.1), WOOD);
  frontPanel.position.set(0.9, 0.82, 0);
  g.add(frontPanel);

  for (const s of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 14), WHEEL);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(s * 0.75, 0.42, s * 0.62);
    g.add(wheel);
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.76, 6), WOOD);
      spoke.rotation.z = (i / 4) * Math.PI;
      spoke.position.copy(wheel.position);
      g.add(spoke);
    }
  }

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), WOOD);
  handle.rotation.z = Math.PI / 2.3;
  handle.position.set(-1.25, 0.5, 0);
  g.add(handle);

  return g;
}
