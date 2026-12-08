// Scène de combat : affiche l'état du CombatManager, transmet les clics, écoute l'EventBus. Aucune règle ici.
import Phaser from "phaser";
import type { Character } from "../core/Character";
import { CombatManager, type CombatAction } from "../core/combat/CombatManager";
import { EventBus } from "../core/events";
import { runInventory } from "../core/GameState";
import { t } from "../core/i18n";
import { Rng } from "../core/rng";
import type { MonsterData } from "../core/types";
import { recordSeen } from "../core/bestiary";
import { combatSetup } from "../core/run";
import { buildActionBar, targetsFor, type Mode } from "./combat/ActionBar";
import { drawArena, introLine } from "./combat/arena";
import { CombatLog } from "./combat/CombatLog";
import { endCombat, summonedName, unitNames } from "./combat/combatOutcome";
import { listenCombatEvents } from "./combat/combatEvents";
import { intentBadge } from "./combat/intentText";
import { unitInfoBody } from "./combat/unitInfo";
import { skillTooltipText } from "./combat/SkillTooltip";
import { TurnOrderBar } from "./combat/TurnOrderBar";
import { UnitView, setBossLine, type Highlight } from "./combat/UnitView";
import { combatTrack, playJingle, playMusic } from "./music";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, H, W, goTo, panel, text } from "./ui";

export interface CombatSceneData {
  nodeId: string;
  enemyIds: string[];
}

const BAR_Y = 288;

export class CombatScene extends Phaser.Scene {
  private cm!: CombatManager;
  private bus!: EventBus;
  private nodeId = "";
  private heroes: Character[] = [];
  private views = new Map<string, UnitView>();
  private names = new Map<string, string>();
  private mode: Mode = { kind: "busy" };
  private log!: CombatLog;
  private header!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private actionButtons: Button[] = [];
  /** Les unités qui avancent attendent la fin d'une animation de mort pour ne pas la recouvrir. */
  private moveDelay = 0;
  /** Délai avant que le coup de l'attaquant ne porte : les réactions (dégâts, morts, barres) l'attendent. */
  private impactDelay = 0;
  private tooltip!: Tooltip;
  private turnBar!: TurnOrderBar;
  /** Compétence survolée dans la barre d'actions : ses cibles possibles sont surlignées. */
  private hoverSkillId: string | null = null;

  constructor() {
    super("CombatScene");
  }

  create(data: CombatSceneData): void {
    const { db, state } = session;
    this.nodeId = data.nodeId;
    this.views.clear();
    this.names.clear();
    this.actionButtons = [];
    this.mode = { kind: "busy" };
    this.hoverSkillId = null;
    this.moveDelay = 0;
    this.impactDelay = 0;

    playMusic(this, combatTrack(data.enemyIds));
    const setup = combatSetup(db, state, data.nodeId, data.enemyIds);
    this.heroes = setup.heroes;
    this.bus = new EventBus();
    this.cm = new CombatManager({ db, rng: new Rng(setup.seed), bus: this.bus, heroes: setup.heroes, enemies: setup.enemies, inventory: runInventory(state) });

    drawArena(this, data.nodeId, BAR_Y - 8);
    this.header = text(this, W / 2, 8, "", { size: 10, origin: 0.5, originY: 0, color: COLORS.gold });
    this.header.setStroke("#000000", 3);
    panel(this, 4, BAR_Y - 8, 472, H - BAR_Y + 4);
    this.hint = text(this, 10, BAR_Y - 4, "", { size: 9, color: COLORS.dim, wrap: 460 });
    this.log = new CombatLog(this, 480, BAR_Y - 8, 156, H - BAR_Y + 4);
    this.turnBar = new TurnOrderBar(this, 24);
    this.tooltip = new Tooltip(this);

    this.names = unitNames([...setup.heroes, ...setup.enemies]);
    setBossLine((setup.enemies[0]?.data as MonsterData | undefined)?.tier === "boss");
    setup.heroes.forEach((u, i) => this.addView(u, i));
    setup.enemies.forEach((u, i) => this.addView(u, i));
    this.listen();
    // Échap annule le choix en cours (compétence, objet ou échange) et revient à la barre d'actions.
    this.input.keyboard?.on("keydown-ESC", () => {
      if (this.mode.kind !== "busy" && this.mode.kind !== "choose") this.selectMode({ kind: "choose" });
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.bus.clear());
    this.log.push(introLine(data.nodeId, data.enemyIds));

    this.cm.start();
    this.refresh();
    this.nextStep();
  }

  // ─── Affichage ──────────────────────────────────────────────────
  private addView(u: Character, index: number): void {
    const view = new UnitView(this, u, this.names.get(u.uid)!, index, (v) => this.onUnitClicked(v.unit), (v) => this.onUnitHover(v?.unit ?? null));
    this.views.set(u.uid, view);
  }

  private name(uid: string): string {
    return this.names.get(uid) ?? uid;
  }

  private refresh(): void {
    for (const v of this.views.values()) v.refresh();
    const active = this.cm.active;
    this.header.setText(active ? t("combat.header", { round: this.cm.round, name: this.name(active.uid) }) : t("combat.headerRound", { round: this.cm.round }));
    this.renderTurnOrder();
    this.renderIntents();
    this.updateHighlights(null);
  }

  /** Intentions annoncées par les ennemis (core/ les calcule), au-dessus de chacun. */
  private renderIntents(): void {
    const intents = this.cm.intents();
    for (const v of this.views.values()) {
      if (v.unit.side !== "enemy") continue;
      const intent = intents.find((i) => i.unitId === v.unit.uid);
      const badge = intent ? intentBadge(session.db, intent, (uid) => this.name(uid)) : null;
      v.setIntent(badge?.lines ?? null, badge?.color);
    }
  }

  /** L'ordre vient de core/ (CombatManager.turnOrder) ; la scène se contente de l'afficher. */
  private renderTurnOrder(): void {
    this.turnBar.render(this.cm.turnOrder(), this.cm.active, (uid) => this.name(uid));
  }

  private updateHighlights(hovered: Character | null): void {
    const targets = this.targetables();
    // Survol d'un ennemi hors ciblage : on encadre les héros que vise son intention.
    const intentTargets = hovered?.side === "enemy" && targets.length === 0
      ? this.cm.intents().find((i) => i.unitId === hovered.uid)?.targetIds ?? []
      : [];
    const affected = hovered && targets.includes(hovered) && this.mode.kind === "skill" && this.cm.active
      ? this.cm.affectedTargets(this.cm.active, this.mode.skillId, hovered)
      : intentTargets.map((uid) => this.cm.unit(uid)!).filter((u) => u.alive);
    for (const v of this.views.values()) {
      let h: Highlight = "none";
      if (v.unit === this.cm.active) h = "active";
      if (targets.includes(v.unit)) h = "target";
      if (affected.includes(v.unit)) h = "affected";
      v.setHighlight(h);
    }
  }

  private targetables(): Character[] {
    return targetsFor(this.cm, this.mode, this.hoverSkillId);
  }

  // ─── Barre d'actions ────────────────────────────────────────────
  private clearButtons(): void {
    this.hoverSkillId = null;
    this.tooltip.hide();
    for (const b of this.actionButtons) b.destroy();
    this.actionButtons = [];
  }

  private showActionBar(): void {
    this.clearButtons();
    const active = this.cm.active!;
    this.hint.setText(t("combat.chooseAction", { name: this.name(active.uid) }));
    this.actionButtons = buildActionBar({
      scene: this, cm: this.cm, tooltip: this.tooltip, top: BAR_Y, mode: this.mode,
      select: (mode) => this.selectMode(mode),
      play: (action) => this.play(action),
      hoverSkill: (skillId, i) => this.onSkillHover(skillId, i),
    });
  }

  private onSkillHover(skillId: string | null, index: number): void {
    const active = this.cm.active;
    this.hoverSkillId = skillId;
    if (skillId && active) this.tooltip.show(skillTooltipText(session.db, this.cm, active, skillId), 10 + index * 116, BAR_Y - 10);
    else this.tooltip.hide();
    this.updateHighlights(null);
  }

  private modeHint(): string {
    switch (this.mode.kind) {
      case "skill": return t("combat.pickTarget");
      case "items": return t("combat.pickItem");
      case "item": return t("combat.pickAlly");
      case "swap": return t("combat.pickSwap");
      default: return this.cm.active ? t("combat.chooseAction", { name: this.name(this.cm.active.uid) }) : "";
    }
  }

  private selectMode(mode: Mode): void {
    if (!this.cm.isPlayerTurn()) return;
    this.mode = mode;
    // Une compétence sur soi-même n'a pas besoin de cible.
    if (mode.kind === "skill" && session.db.skill(mode.skillId).targets.side === "self") {
      this.play({ type: "skill", skillId: mode.skillId, targetId: this.cm.active!.uid });
      return;
    }
    this.showActionBar();
    this.hint.setText(this.modeHint());
    this.updateHighlights(null);
  }

  // ─── Entrées ────────────────────────────────────────────────────
  private onUnitHover(unit: Character | null): void {
    this.updateHighlights(unit);
    // Description et intention du monstre survolé, en haut de l'écran sous la barre d'ordre des tours.
    const view = unit ? this.views.get(unit.uid) : undefined;
    const body = unit ? unitInfoBody(session.db, this.cm, unit, (uid) => this.name(uid)) : "";
    if (body && view) this.tooltip.show({ title: this.name(unit!.uid), body, warning: null }, view.x - 118, 42, 0, 0);
    else this.tooltip.hide();
  }

  private onUnitClicked(unit: Character): void {
    if (!this.cm.isPlayerTurn() || !this.targetables().includes(unit)) return;
    switch (this.mode.kind) {
      case "skill": this.play({ type: "skill", skillId: this.mode.skillId, targetId: unit.uid }); break;
      case "item": this.play({ type: "item", slot: this.mode.slot, targetId: unit.uid }); break;
      case "swap": this.play({ type: "swap", targetId: unit.uid }); break;
      default: break;
    }
  }

  private play(action: CombatAction): void {
    const result = this.cm.act(action);
    if (!result.ok) return;
    this.afterAction();
  }

  private afterAction(): void {
    this.mode = { kind: "busy" };
    this.clearButtons();
    this.atImpact(() => {
      this.refresh();
      this.nextStep();
    });
    this.impactDelay = 0;
  }

  /** Lance fn quand le coup en cours porte (tout de suite s'il n'y a pas d'animation d'attaque). */
  private atImpact(fn: () => void): void {
    if (this.impactDelay > 0) this.time.delayedCall(this.impactDelay, fn);
    else fn();
  }

  /** Tour du joueur : barre d'actions. Tour ennemi : court délai puis IA. Fin : récompenses ou retour au hall. */
  private nextStep(): void {
    if (this.cm.phase === "END") {
      this.hint.setText(t(this.cm.result === "victory" ? "combat.victory" : "combat.defeat"));
      playJingle(this, this.cm.result === "victory" ? "victory" : "defeat");
      this.time.delayedCall(1400, () => this.finish());
      return;
    }
    if (this.cm.isPlayerTurn()) {
      this.mode = { kind: "choose" };
      this.showActionBar();
      this.updateHighlights(null);
      return;
    }
    // Un héros qui n'est pas au joueur est charmé : il joue pour l'ennemi.
    const key = this.cm.active!.side === "hero" ? "combat.charmedTurn" : "combat.enemyTurn";
    this.hint.setText(t(key, { name: this.name(this.cm.active!.uid) }));
    this.time.delayedCall(700, () => {
      this.cm.playAiTurn();
      this.afterAction();
    });
  }

  private finish(): void {
    const exit = endCombat(this.cm, this.nodeId, this.heroes);
    goTo(this, exit.scene, exit.data);
  }

  // ─── Événements du moteur ───────────────────────────────────────
  private listen(): void {
    const scene = this; // pour les accesseurs de moveDelay
    listenCombatEvents(this.bus, {
      scene: this,
      cm: this.cm,
      log: this.log,
      view: (uid) => this.views.get(uid),
      name: (uid) => this.name(uid),
      atImpact: (fn) => this.atImpact(fn),
      setImpactDelay: (ms) => { this.impactDelay = ms; },
      get moveDelay() { return scene.moveDelay; },
      set moveDelay(ms: number) { scene.moveDelay = ms; },
      renderTurnOrder: () => this.renderTurnOrder(),
      addSummoned: (unit) => {
        this.names.set(unit.uid, summonedName(this.names, unit));
        recordSeen(session.state, [unit.data.id]);
        this.addView(unit, Math.max(0, this.cm.enemies.indexOf(unit)));
      },
    });
  }
}
