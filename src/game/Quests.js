/**
 * Quêtes : scénario à chapitres avec dialogues, objectifs et déclencheurs.
 * Progression : Intro → Wolgarm → Parler à Emilia → Gardes → Boss → Épilogue.
 */

export class QuestSystem {
  constructor(ui, state) {
    this.ui = ui;
    this.state = state;
    this.listeners = [];
  }

  on(fn) { this.listeners.push(fn); }
  emit(evt) { this.listeners.forEach(fn => fn(evt)); }

  start() {
    this.state.questState = 'intro';
    this._refresh();
    this.ui.setObjective('Explore la capitale de Lugunica — parle aux habitants (E)');
  }

  /** Appelé quand le joueur parle à un PNJ — renvoie les dialogues à afficher */
  talkTo(npcName) {
    switch (this.state.questState) {
      case 'intro':
        if (npcName === 'Emilia' || npcName === 'Reinhard' || npcName === 'Old Rom' || npcName === 'Puck') {
          this.state.questState = 'hunt';
          this.state.savePoint = { x: -4, z: -20 };
          this._refresh();
          this.ui.setObjective('Élimine 4 Wolgarm hors des remparts');
          this.ui.notify('📜 Nouvelle quête : Menace des Wolgarm');
          this.emit({ type: 'quest-start', quest: 'hunt' });
          return { lines: this._dialogue('first_contact') };
        }
        return { lines: this._dialogue('villager_generic') };

      case 'hunt':
        return { lines: this._dialogue('hunt_hint') };

      case 'report':
        return { lines: this._dialogue('report') };

      case 'guards':
        return { lines: this._dialogue('guards_hint') };

      case 'boss':
        return { lines: this._dialogue('boss_hint') };

      case 'done':
        return { lines: this._dialogue('epilogue') };

      default:
        return { lines: this._dialogue('villager_generic') };
    }
  }

  onKill(enemyType) {
    if (this.state.questState === 'hunt') {
      this.huntCount = (this.huntCount || 0) + 1;
      this.ui.notify(`Wolgarm vaincus : ${this.huntCount} / 4`);
      if (this.huntCount >= 4) {
        this.state.questState = 'report';
        this._refresh();
        this.ui.setObjective('Retourne voir Emilia à la fontaine');
        this.ui.notify('📜 Objectif accompli ! Retourne voir Emilia.');
      }
    }
    void enemyType;
  }

  /** Le joueur a fini de parler après 'report' */
  completeReport() {
    if (this.state.questState === 'report') {
      this.state.questState = 'guards';
      this._refresh();
      this.ui.setObjective('Triomphe de 3 gardes royaux corrompus (près de la cathédrale)');
      this.ui.notify('📜 Nouvelle quête : Les lames corrompues');
    }
  }

  onGuardKill() {
    if (this.state.questState === 'guards') {
      this.guardCount = (this.guardCount || 0) + 1;
      this.ui.notify(`Gardes vaincus : ${this.guardCount} / 3`);
      if (this.guardCount >= 3) {
        this.state.questState = 'boss';
        this._refresh();
        this.ui.setObjective('Affronte le Capitaine Marcus devant la cathédrale');
        this.ui.notify('⚔ Le Capitaine Marcus vous attend…');
      }
    }
  }

  onBossDefeated() {
    this.state.questState = 'done';
    this.state.bossDefeated = true;
    this._refresh();
    this.ui.setObjective('Lugunica est sauvée. Explore librement.');
  }

  _refresh() {
    const S = this.state.questState;
    const quests = [];

    if (S !== 'intro') quests.push({
      title: 'Menace des Wolgarm',
      state: (this.huntCount >= 4) ? 'done' : (S === 'hunt' ? 'active' : 'done'),
      desc: S === 'hunt' ? `Wolgrams vaincus : ${this.huntCount || 0} / 4` : '',
    });

    if (S === 'guards' || S === 'boss' || S === 'done') quests.push({
      title: 'Les lames corrompues',
      state: S === 'done' ? 'done' : (this.guardCount >= 3 ? 'done' : 'active'),
      desc: (S === 'guards' && (this.guardCount || 0) < 3) ? `Gardes vaincus : ${this.guardCount || 0} / 3` : '',
    });

    if (S === 'boss') quests.push({
      title: 'Duel du Capitaine',
      state: 'active',
      desc: 'Vaincs Marcus sans te faire déchiqueter',
    });

    if (S === 'done') quests.push({
      title: 'Héros de Lugunica',
      state: 'done',
      desc: '✓ La place du marché est libérée',
    });

    this.ui.setQuests(quests);
  }

  _dialogue(key) {
    const D = {
      first_contact: [
        { who: 'Emilia', text: "Subaru… la ville a besoin de toi. Des Wolgarm attaquent les fermes la nuit." },
        { who: 'Emilia', text: "Va, et reviens vivant. Si tu échoues… je t'attendrai encore." },
      ],
      villager_generic: [
        { who: 'Villageois', text: "Fais attention hors les murs, étranger. Les bêtes noires ne pardonnent pas." },
      ],
      hunt_hint: [
        { who: 'Puck', text: "Les Wolgarm rôdent au-delà des remparts. Quatre d'entre eux, et la pression tombera." },
      ],
      report: [
        { who: 'Emilia', text: "Tu l'as fait…! Merci, Subaru. Mais ce n'est pas fini." },
        { who: 'Emilia', text: "Les gardes de Marcus bloquent la cathédrale. Libère la voie — avec prudence." },
      ],
      guards_hint: [
        { who: 'Reinhard', text: "Trois de ses hommes scellent l'accès. Leur lame est corrompue, pas leur cœur." },
      ],
      boss_hint: [
        { who: 'Reinhard', text: "Marcus t'attend. Évite son onde de choc — saute ou esquive au bon moment." },
      ],
      epilogue: [
        { who: 'Emilia', text: "La place est libre. Le peuple te doit beaucoup, héros de Lugunica." },
        { who: 'Puck', text: "Pas mal, pour un humain. J'aurai peut-être un faible pour toi, finalement." },
      ],
    };
    return D[key] || D.villager_generic;
  }
}
