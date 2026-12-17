/**
 * HUD & UI — DOM overlay (Santé, Stamina, XP, quêtes, boussole, minimap, boss bar,
 * notifications, écran titre, menu mort, pause, aide).
 */

export class UI {
  constructor(hooks = {}) {
    this.hooks = hooks;
    this.root = document.getElementById('hud');
    this.root.innerHTML = '';

    this._buildStatic();
    this._cacheDom();
  }

  _buildStatic() {
    const html = `
      <!-- Écran titre -->
      <div class="screen" id="title-screen">
        <div class="title-wrap">
          <div class="title-kanji">Re：ゼロ</div>
          <h1 class="title-main">La Légende de Lugunica</h1>
          <p class="title-sub">Un Action-RPG 3D hommage — monde ouvert · combat · quêtes · « Retour par la Mort »</p>
          <div class="title-buttons">
            <button class="btn-primary" id="btn-start">Commencer l'aventure</button>
            <button class="btn-ghost" id="btn-help">Commandes</button>
          </div>
          <p class="title-hint">Cliquez pour capturer la souris · ZQSD/WASD pour bouger</p>
        </div>
      </div>

      <!-- Aide / commandes -->
      <div class="screen hidden" id="help-screen">
        <div class="panel help-panel">
          <h2>Commandes</h2>
          <div class="help-cols">
            <div>
              <h3>Déplacement</h3>
              <ul>
                <li><b>Z/W</b> — Avancer</li>
                <li><b>S</b> — Reculer</li>
                <li><b>Q/A</b> / <b>D</b> — Gauche / Droite</li>
                <li><b>Maj</b> — Sprint</li>
                <li><b>Espace</b> — Sauter</li>
                <li><b>Échap</b> — Pause</li>
              </ul>
            </div>
            <div>
              <h3>Combat</h3>
              <ul>
                <li><b>Clic gauche</b> — Attaquer (combo ×3)</li>
                <li><b>Clic droit</b> — Esquive (invincible)</li>
                <li><b>R</b> — Return by Death (checkpoint)</li>
              </ul>
              <h3>Interaction</h3>
              <ul>
                <li><b>E</b> — Parler / interagir</li>
                <li><b>M</b> — Carte du monde</li>
              </ul>
            </div>
          </div>
          <button class="btn-primary" id="btn-help-close">Fermer</button>
        </div>
      </div>

      <!-- Écran pause -->
      <div class="screen hidden" id="pause-screen">
        <div class="panel">
          <h2>Pause</h2>
          <button class="btn-primary" id="btn-resume">Reprendre</button>
          <button class="btn-ghost" id="btn-help-from-pause">Commandes</button>
        </div>
      </div>

      <!-- Écran de mort -->
      <div class="screen hidden" id="death-screen">
        <div class="death-wrap">
          <div class="death-kanji">死</div>
          <h2 class="death-title">Vous êtes mort</h2>
          <p class="death-sub" id="death-reason">—</p>
          <button class="btn-primary" id="btn-return">Retour par la Mort</button>
        </div>
      </div>

      <!-- Écran victoire boss -->
      <div class="screen hidden" id="victory-screen">
        <div class="panel victory-panel">
          <div class="victory-kanji">勝</div>
          <h2>Victoire !</h2>
          <p>Le Capitaine Marcus s'incline. Vous avez sauvé la place du marché.</p>
          <p class="victory-stats" id="victory-stats"></p>
          <button class="btn-primary" id="btn-continue">Continuer à explorer</button>
        </div>
      </div>

      <!-- HUD principal -->
      <div id="hud-main" class="hidden">
        <!-- Stats gauche -->
        <div class="hud-tl">
          <div class="bar hp"><div class="bar-fill" id="hp-fill"></div><span class="bar-text" id="hp-text">120 / 120</span></div>
          <div class="bar st"><div class="bar-fill" id="st-fill"></div><span class="bar-text" id="st-text">100</span></div>
          <div class="level-badge"><span id="level-text">Nv 1</span></div>
          <div class="xp-bar"><div class="xp-fill" id="xp-fill"></div></div>
        </div>

        <!-- Minimap -->
        <div class="hud-tr">
          <canvas id="minimap" width="180" height="180"></canvas>
          <div class="compass" id="compass">N ▲</div>
        </div>

        <!-- Objectif courant -->
        <div class="hud-top-center">
          <div class="objective" id="objective"></div>
        </div>

        <!-- Journal de quêtes -->
        <div class="quest-tracker" id="quest-tracker"></div>

        <!-- Prompt d'interaction -->
        <div class="interact-prompt hidden" id="interact-prompt">
          <span class="key">E</span><span id="interact-label">Parler</span>
        </div>

        <!-- Notification centrale -->
        <div class="notify" id="notify"></div>

        <!-- Boss bar -->
        <div class="boss-bar hidden" id="boss-bar">
          <div class="boss-name" id="boss-name">Capitaine Marcus</div>
          <div class="boss-track"><div class="boss-fill" id="boss-fill"></div></div>
        </div>

        <!-- Combo counter -->
        <div class="combo hidden" id="combo">×1</div>

        <!-- Horloge -->
        <div class="clock" id="clock">06:00</div>

        <!-- Retour par la mort : compteur de morts -->
        <div class="deaths" id="deaths">☠ 0</div>
      </div>
    `;

    this.root.innerHTML = html;
  }

  _cacheDom() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      titleScreen: $('title-screen'),
      helpScreen: $('help-screen'),
      pauseScreen: $('pause-screen'),
      deathScreen: $('death-screen'),
      victoryScreen: $('victory-screen'),
      hudMain: $('hud-main'),
      hpFill: $('hp-fill'), hpText: $('hp-text'),
      stFill: $('st-fill'), stText: $('st-text'),
      levelText: $('level-text'), xpFill: $('xp-fill'),
      minimap: $('minimap'), compass: $('compass'),
      objective: $('objective'),
      questTracker: $('quest-tracker'),
      interactPrompt: $('interact-prompt'), interactLabel: $('interact-label'),
      notify: $('notify'),
      bossBar: $('boss-bar'), bossName: $('boss-name'), bossFill: $('boss-fill'),
      combo: $('combo'),
      clock: $('clock'),
      deaths: $('deaths'),
      deathReason: $('death-reason'),
      victoryStats: $('victory-stats'),
    };
  }

  bind() {
    const on = (id, fn) => document.getElementById(id).addEventListener('click', fn);
    on('btn-start', () => this.hooks.onStart?.());
    on('btn-help', () => { this.el.helpScreen.classList.remove('hidden'); });
    on('btn-help-close', () => { this.el.helpScreen.classList.add('hidden'); });
    on('btn-help-from-pause', () => { this.el.helpScreen.classList.remove('hidden'); });
    on('btn-resume', () => this.hooks.onResume?.());
    on('btn-return', () => this.hooks.onReturn?.());
    on('btn-continue', () => this.hooks.onContinue?.());
  }

  showScreen(name) {
    const map = {
      title: this.el.titleScreen,
      help: this.el.helpScreen,
      pause: this.el.pauseScreen,
      death: this.el.deathScreen,
      victory: this.el.victoryScreen,
    };
    // 'hide' (ou null) : masque tous les écrans overlay
    Object.values(map).forEach(s => s.classList.add('hidden'));
    if (map[name]) map[name].classList.remove('hidden');
  }

  showHud(v) {
    this.el.hudMain.classList.toggle('hidden', !v);
  }

  setStats({ hp, maxHp, stamina, maxStamina, level, xpPct }) {
    this.el.hpFill.style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
    this.el.hpText.textContent = `${Math.ceil(hp)} / ${maxHp}`;
    this.el.stFill.style.width = `${Math.max(0, (stamina / maxStamina) * 100)}%`;
    this.el.stText.textContent = `${Math.floor(stamina)}`;
    this.el.levelText.textContent = `Nv ${level}`;
    this.el.xpFill.style.width = `${xpPct * 100}%`;
  }

  setObjective(text) {
    this.el.objective.textContent = text;
    this.el.objective.classList.toggle('empty', !text);
  }

  setQuests(quests) {
    this.el.questTracker.innerHTML = quests
      .map(q => `
        <div class="quest ${q.state}">
          <div class="quest-title">${q.state === 'done' ? '✓ ' : ''}${q.title}</div>
          ${q.desc ? `<div class="quest-desc">${q.desc}</div>` : ''}
        </div>`)
      .join('');
  }

  setInteract(label) {
    this.el.interactPrompt.classList.toggle('hidden', !label);
    if (label) this.el.interactLabel.textContent = label;
  }

  setBoss(name, pct) {
    this.el.bossBar.classList.toggle('hidden', pct === null);
    if (pct !== null) {
      this.el.bossName.textContent = name;
      this.el.bossFill.style.width = `${Math.max(0, pct * 100)}%`;
    }
  }

  setCombo(n) {
    this.el.combo.classList.toggle('hidden', n < 2);
    if (n >= 2) this.el.combo.textContent = `×${n}`;
  }

  setClock(hhmm) { this.el.clock.textContent = hhmm; }
  setDeaths(n) { this.el.deaths.textContent = `☠ ${n}`; }

  notify(text, ms = 2600) {
    const div = document.createElement('div');
    div.className = 'notify-item';
    div.textContent = text;
    this.el.notify.appendChild(div);
    setTimeout(() => div.classList.add('fade'), ms - 400);
    setTimeout(() => div.remove(), ms);
  }

  setDeathReason(reason) { this.el.deathReason.textContent = reason || '—'; }
  setVictoryStats(text) { this.el.victoryStats.textContent = text; }
}
