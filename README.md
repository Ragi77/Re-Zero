# Re:Zero — La Légende de Lugunica ⚔️

<div align="center">

**Un Action-RPG 3D hommage à *Re:Zero − Starting Life in Another World*** — jouable directement dans le navigateur, **100 % procédural** : aucun asset externe, tout le monde, les personnages et les sons sont générés par code (Three.js + WebAudio).

`Three.js` · `WebGL` · `JavaScript ES Modules` · `WebAudio` · `Zéro dépendance build`

</div>

---

## 🎮 Le jeu

Vous incarnez **Subarou**, convoqué dans la capitale du royaume de **Lugunica**. Des **Wolgarm** rôdent hors des remparts, les gardes du **Capitaine Marcus** ont perdu la raison, et vous seul détenez le **« Retour par la Mort »** : mourir n'est jamais la fin.

- **Monde ouvert 3D** — capitale fortifiée complète (remparts octogonaux, tours, porte monumentale, cathédrale, maisons à colombages, fontaine du dragon), lac, forêt, montagnes en bordure de carte
- **Modélisation procédurale** — chaque personnage est construit par hiérarchie de primitives animables (squelette maison : bras, jambes, genoux, coudes)
- **Combat action** — combos ×3 avec fenêtre de buffer, esquive avec invincibilité, coups critiques, hitstop, knockback
- **IA à machine d'états** — idle → patrol → chase → telegraph → attack, avec *assist* (les ennemis proches se joignent au combat)
- **Boss** — Capitaine Marcus : combo épée géante, onde de choc (*slam*), phase de rage à 40 % PV
- **Cycle jour/nuit** — soleil, lune, étoiles, brouillard, lampadaires qui s'allument, feux follets nocturnes
- **Quêtes à chapitres** — intro, chasse aux Wolgarm, gardes corrompus, duel du boss, épilogue
- **Retour par la Mort** — checkpoint runique, écran de mort stylisé, retour au point de sauvegarde
- **Audio synthétisé** — coups, pas, sorts, musique de boss et vent ambiant générés par WebAudio
- **HUD complet** — santé/stamina/XP, minimap temps réel, boussole, journal de quêtes, barre de boss, compteur de combos

## 🚀 Lancer le jeu

Un serveur HTTP est requis (modules ES + import CDN) :

```bash
npm start        # → npx serve .  → http://localhost:3000
```

Ou avec Python :

```bash
python3 -m http.server 8080   # → http://localhost:8080
```

## 🎹 Commandes

| Action | Touche |
|---|---|
| Se déplacer | <kbd>Z</kbd>/<kbd>W</kbd> <kbd>S</kbd> <kbd>Q</kbd>/<kbd>A</kbd> <kbd>D</kbd> (ou flèches) |
| Sprint | <kbd>Maj</kbd> |
| Sauter | <kbd>Espace</kbd> |
| Attaquer (combo ×3) | <kbd>Clic gauche</kbd> |
| Esquive (invincible) | <kbd>Clic droit</kbd> |
| Interagir / parler | <kbd>E</kbd> |
| Pause | <kbd>Échap</kbd> |

## 🗺️ Progression

1. **Intro** — parle à Emilia, Puck, Old Rom ou Reinhard
2. **Menace des Wolgarm** — vaincs 4 Wolgarm hors des remparts
3. **Les lames corrompues** — triomphe de 3 gardes royaux près de la cathédrale
4. **Duel du Capitaine** — abats Marcus (attention au *slam* : esquive ou garde la distance)
5. **Épilogue** — héros de Lugunica, exploration libre

## 🏗️ Architecture

```
src/
├── main.js                 # Point d'entrée
├── config.js               # Équilibrage centralisé (monde, combat, ennemis, caméra)
├── core/
│   ├── Noise.js            # Bruit seedé fBm + PRNG mulberry32
│   └── Input.js            # Clavier + pointer lock
├── world/
│   ├── Terrain.js          # fBm, ville aplatie, lac, vertex colors
│   ├── World.js             # Assemblage ville/forêt/PNJ/jour-nuit/collisions
│   └── PlayerState.js       # XP, niveaux, checkpoints
├── models/
│   ├── Characters.js        # Subarou (squelette animable)
│   ├── Enemies.js           # Wolgarm, Garde royal, Boss Marcus
│   ├── NPCs.js              # Emilia, Puck, Old Rom, Reinhard, villageois
│   └── Architecture.js      # Maisons, tours, remparts, porte, cathédrale, fontaine…
├── game/
│   ├── Player.js            # Contrôleur 3e personne + animations procédurales
│   ├── Enemies.js           # IA machine à états + manager (spawn/respawn/assist)
│   ├── Quests.js            # Système de quêtes à chapitres
│   └── Game.js              # Boucle principale, caméra, combat, HUD, Return by Death
├── effects/
│   └── Particles.js         # Pool GPU (single draw call, shader custom)
├── audio/
│   └── AudioSystem.js       # Synthèse WebAudio (sons + ambiance)
└── ui/
    └── UI.js                # Écrans, HUD, minimap, notifications
```

## ⚙️ Équilibrage & extension

Tout passe par `src/config.js` : vitesses, dégâts des combos, PV des ennemis, rayon du *slam* du boss, durée du cycle jour/nuit, densité de la forêt…

Ajouter un ennemi = une entrée `CONFIG.ENEMY.*` + un builder dans `models/Enemies.js`.

## 🔍 Vérification

```bash
npm run check    # vérifie la syntaxe de tous les modules (node --check)
```

## ⚖️ Licence & mentions

Projet **fan-made non commercial**, hommage à l'œuvre de Tappei Nagatsuki. *Re:Zero* appartient à ses ayants droit. Code sous licence MIT.

