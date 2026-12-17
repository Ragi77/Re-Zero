/**
 * Point d'entrée : bootstrapping Three.js + lancement du jeu.
 * Charge Three.js en ESM CDN avec fallback explicite.
 */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { Game } from './game/Game.js';

const canvas = document.getElementById('game-canvas');

try {
  const game = new Game(canvas, document.getElementById('hud'));
  window.__game = game; // debug
  console.log('%cRe:Zero — La Légende de Lugunica prêt.', 'color:#7ec8ff;font-weight:bold');
} catch (err) {
  console.error('Erreur de lancement :', err);
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#0a0c12;color:#e88;font-family:monospace;z-index:99;text-align:center;padding:2rem;';
  el.textContent = `Erreur au chargement : ${err.message} — vérifiez que le jeu est servi via HTTP (npx serve) et non en file://`;
  document.body.appendChild(el);
}
