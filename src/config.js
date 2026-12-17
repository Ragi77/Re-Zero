/**
 * Re:Zero — La Légende de Lugunica
 * Configuration globale du jeu.
 * Tous les paramètres d'équilibrage et de monde sont centralisés ici.
 */

export const CONFIG = {
  WORLD: {
    SIZE: 420,
    SEGMENTS: 140,
    LAKE: { x: -78, z: 82, r: 34 },
    WATER_LEVEL: -2.4,
    CITY: { x: 0, z: 0, radius: 62 },
    PLAZA_RADIUS: 15,
    GATE: { x: 0, z: -62 },
    TREE_COUNT: 150,
    ROCK_COUNT: 40,
    SEED: 20160404,
  },

  PLAYER: {
    WALK_SPEED: 6.2,
    RUN_SPEED: 11.5,
    ACCEL: 40,
    FRICTION: 12,
    JUMP_VELOCITY: 9.5,
    GRAVITY: 26,
    RADIUS: 0.55,
    MAX_HP: 120,
    MAX_STAMINA: 100,
    DODGE_SPEED: 16,
    DODGE_COST: 30,
    DODGE_TIME: 0.45,
    INVULN_TIME: 0.55,
    ATTACK_STAMINA: 10,
    SPRINT_DRAIN: 11,
    STAMINA_REGEN: 16,
    INTERACT_RANGE: 3.4,
    EYE_HEIGHT: 1.55,
  },

  COMBAT: {
    RANGE: 3.0,
    ARC: Math.PI * 0.55,
    COMBO_WINDOW: 1.0,
    HITSTOP: 0.07,
    KNOCKBACK: 7,
    DAMAGES: [14, 16, 26],
    CRIT_CHANCE: 0.12,
    CRIT_MULT: 1.8,
  },

  ENEMY: {
    wolgram: {
      name: 'Wolgarm', hp: 55, damage: 12, speed: 7.4, patrolSpeed: 2.6,
      aggro: 30, sight: 26, attackRange: 2.0, telegraph: 0.55,
      cooldown: 1.6, xp: 25, scale: 1, assist: 14, height: 1.0,
    },
    guard: {
      name: 'Garde Royal', hp: 95, damage: 16, speed: 5.2, patrolSpeed: 2.0,
      aggro: 24, sight: 26, attackRange: 2.4, telegraph: 0.7,
      cooldown: 2.0, xp: 45, scale: 1, assist: 16, height: 1.7,
    },
    captain: {
      name: 'Capitaine Marcus — Garde Royale', hp: 520, damage: 26, speed: 5.8, patrolSpeed: 1.4,
      aggro: 34, sight: 42, attackRange: 3.2, telegraph: 0.6,
      cooldown: 1.5, xp: 400, scale: 1.32, assist: 20, height: 1.8,
      boss: true, slamCooldown: 9, slamRadius: 7.5, slamDamage: 30,
    },
  },

  CAMERA: {
    FOV: 62,
    DISTANCE: 8.2,
    HEIGHT: 2.6,
    PITCH_MIN: -0.25,
    PITCH_MAX: 1.15,
    SMOOTH: 8,
  },

  PARTICLES: { MAX: 6000 },

  TIME: { DAY_LENGTH: 360, START_HOUR: 0.32 },

  XP: { BASE: 100, GROWTH: 1.35 },

  SPAWN: {
    WOLGRAM_COUNT: 12,
    GUARD_COUNT: 5,
    WOLGRAM_RING: [78, 118],
  },
};

/** smoothstep tolérant (e0 > e1 accepté) */
export function smoothstep(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Interpolation linéaire scalaire */
export function lerp(a, b, t) { return a + (b - a) * t; }

/** Interpolation angulaire (plus court chemin) */
export function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
