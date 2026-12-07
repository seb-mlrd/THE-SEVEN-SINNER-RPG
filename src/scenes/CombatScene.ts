// Scène de combat : affiche l'état du CombatManager, transmet les clics, écoute l'EventBus. Aucune règle ici.
import Phaser from "phaser";
import type { Character } from "../core/Character";
import { CombatManager, type CombatAction } from "../core/combat/CombatManager";
import { EventBus, type EventName, type Handler } from "../core/events";
import { runInventory } from "../core/GameState";
import { roomVariant } from "../core/flavor";
import { hasText, t, variantCount } from "../core/i18n";
import { Rng } from "../core/rng";
import type { MonsterData } from "../core/types";
import { combatRewards, combatSetup, failRun, runMap, storeCombatResult } from "../core/run";
import { findNode } from "../core/dungeon/MapGenerator";
import { sinForDungeon } from "../core/dungeon/encounters";
import { addBackground } from "./backgrounds";
import { CombatLog } from "./combat/CombatLog";
import { intentBadge, intentTooltipLines } from "./combat/intentText";
import { skillTooltipText } from "./combat/SkillTooltip";
import { TurnOrderBar } from "./combat/TurnOrderBar";
import { FEET_Y, UnitView, type Highlight } from "./combat/UnitView";
import { corruptionLines } from "./corruptionText";
import { progressLines } from "./progressText";
import type { HallReport } from "./HallScene";
import { itemTooltipText } from "./ItemTooltip";
import { combatTrack, playJingle, playMusic } from "./music";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, H, W, panel, text } from "./ui";

export interface CombatSceneData {
  nodeId: string;
  enemyIds: string[];
}

type Mode =
  | { kind: "busy" }
  | { kind: "choose" }
  | { kind: "skill"; skillId: string }
  | { kind: "items" }
  | { kind: "item"; slot: number }
  | { kind: "swap" };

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

    // Fond de la salle selon le péché du donjon ; à défaut, un fond uni avec une ligne de sol.
    const run = state.run!;
    const roomType = findNode(runMap(db, run), data.nodeId).type;
    if (addBackground(this, sinForDungeon(db, run.dungeon)?.id, roomType, FEET_Y - 4)) {
      this.add.rectangle(0, 0, W, H, 0x000000, 0.25).setOrigin(0); // voile qui assombrit le fond
    } else {
      this.add.rectangle(0, 0, W, BAR_Y - 8, 0x120f12).setOrigin(0);
      this.add.rectangle(0, FEET_Y + 1, W, 1, COLORS.border).setOrigin(0);
    }
    this.header = text(this, W / 2, 8, "", { size: 10, origin: 0.5, originY: 0, color: COLORS.gold });
    this.header.setStroke("#000000", 3);
    panel(this, 4, BAR_Y - 8, 472, H - BAR_Y + 4);
    this.hint = text(this, 10, BAR_Y - 4, "", { size: 9, color: COLORS.dim, wrap: 460 });
    this.log = new CombatLog(this, 480, BAR_Y - 8, 156, H - BAR_Y + 4);
    this.turnBar = new TurnOrderBar(this, 24);
    this.tooltip = new Tooltip(this);

    this.nameUnits([...setup.heroes, ...setup.enemies]);
    setup.heroes.forEach((u, i) => this.addView(u, i));
    setup.enemies.forEach((u, i) => this.addView(u, i));
    this.listen();
    // Échap annule le choix en cours (compétence, objet ou échange) et revient à la barre d'actions.
    this.input.keyboard?.on("keydown-ESC", () => {
      if (this.mode.kind !== "busy" && this.mode.kind !== "choose") this.selectMode({ kind: "choose" });
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.bus.clear());
    this.log.push(this.introLine(data));

    this.cm.start();
    this.refresh();
    this.nextStep();
  }

  /** Phrase d'entrée dans le journal : celle du boss s'il y en a un, sinon une variante tirée avec la seed. */
  private introLine(data: CombatSceneData): string {
    const boss = data.enemyIds.find((id) => hasText(`monster.${id}.intro`));
    if (boss) return t(`monster.${boss}.intro`);
    const n = roomVariant(session.state.run!, data.nodeId, "combat_intro", variantCount("combat.intro"));
    return n > 0 ? t(`combat.intro.${n}`) : "";
  }

  // ─── Affichage ──────────────────────────────────────────────────
  private nameUnits(units: Character[]): void {
    const counts = new Map<string, number>();
    for (const u of units) counts.set(u.name, (counts.get(u.name) ?? 0) + 1);
    const seen = new Map<string, number>();
    for (const u of units) {
      const n = (seen.get(u.name) ?? 0) + 1;
      seen.set(u.name, n);
      this.names.set(u.uid, (counts.get(u.name) ?? 0) > 1 ? `${u.name} ${n}` : u.name);
    }
  }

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
      const badge = intent ? intentBadge(intent, (uid) => this.name(uid)) : null;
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
    const active = this.cm.active;
    if (!active || !this.cm.isPlayerTurn()) return [];
    // Survol d'une compétence utilisable : on montre qui elle peut viser.
    if (this.hoverSkillId && this.cm.skillBlocker(active, this.hoverSkillId) === null) return this.cm.validTargets(active, this.hoverSkillId);
    switch (this.mode.kind) {
      case "skill": return this.cm.validTargets(active, this.mode.skillId);
      case "item": return this.cm.heroes.filter((h) => h.alive);
      case "swap": return this.cm.heroes.filter((h) => this.cm.canSwap(active, h));
      default: return [];
    }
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
    const { db } = session;
    this.hint.setText(t("combat.chooseAction", { name: this.name(active.uid) }));
    active.skills.forEach((skill, i) => {
      const label = skill.manaCost > 0 ? `${skill.name}\n${t("combat.manaCost", { cost: skill.manaCost })}` : skill.name;
      if (this.mode.kind === "items" || this.mode.kind === "item") return; // la liste des objets prend la place des compétences
      const b = new Button(this, 10 + i * 116, BAR_Y + 8, 112, 30, label, () => this.selectMode({ kind: "skill", skillId: skill.id }), 9)
        .setEnabled(this.cm.canUseSkill(active, skill.id))
        .setSelected(this.mode.kind === "skill" && this.mode.skillId === skill.id)
        .onHover(() => this.onSkillHover(skill.id, i), () => this.onSkillHover(null, i));
      this.actionButtons.push(b);
    });
    const y = BAR_Y + 42;
    const hasItems = this.cm.usableItemSlots().length > 0;
    const canSwap = this.cm.heroes.some((h) => this.cm.canSwap(active, h));
    // Objets et Échanger deviennent « Retour » une fois ouverts : on revient aux compétences.
    const inItems = this.mode.kind === "items" || this.mode.kind === "item";
    const inSwap = this.mode.kind === "swap";
    const back = () => this.selectMode({ kind: "choose" });
    this.actionButtons.push(
      new Button(this, 10, y, 112, 22, t(inItems ? "combat.back" : "combat.items"), inItems ? back : () => this.selectMode({ kind: "items" })).setEnabled(hasItems || inItems).setSelected(inItems),
      new Button(this, 126, y, 112, 22, t(inSwap ? "combat.back" : "combat.swap"), inSwap ? back : () => this.selectMode({ kind: "swap" })).setEnabled(canSwap || inSwap).setSelected(inSwap),
      new Button(this, 242, y, 112, 22, t("combat.pass"), () => this.play({ type: "pass" })),
    );
    if (this.mode.kind === "items" || this.mode.kind === "item") {
      const inv = runInventory(session.state);
      inv.slots.forEach((s, i) => {
        const label = s ? `${db.item(s.itemId).name}${s.qty > 1 ? ` ×${s.qty}` : ""}` : t("inventory.empty");
        const b = new Button(this, 10 + (i % 4) * 116, BAR_Y + 8 + Math.floor(i / 4) * 16, 112, 15, label, () => this.selectMode({ kind: "item", slot: i }), 8)
          .setEnabled(this.cm.usableItemSlots().includes(i))
          .setSelected(this.mode.kind === "item" && this.mode.slot === i);
        if (s) {
          // Un objet sans effet d'utilisation (équipement) est grisé : l'infobulle dit pourquoi.
          const usable = this.cm.usableItemSlots().includes(i);
          b.onHover(() => this.tooltip.show({ ...itemTooltipText(db, db.item(s.itemId)), warning: usable ? null : t("itemTip.notUsableInCombat") }, 10 + (i % 4) * 116, BAR_Y - 10), () => this.tooltip.hide());
        }
        this.actionButtons.push(b);
      });
    }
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
    const intent = unit?.side === "enemy" ? this.cm.intents().find((i) => i.unitId === unit.uid) : undefined;
    const body = [
      unit?.side === "enemy" ? (unit.data as MonsterData).description ?? "" : "",
      intent ? intentTooltipLines(session.db, intent, (uid) => this.name(uid)).join("\n") : "",
    ].filter((l) => l !== "").join("\n\n");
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
    this.hint.setText(t("combat.enemyTurn", { name: this.name(this.cm.active!.uid) }));
    this.time.delayedCall(700, () => {
      this.cm.playAiTurn();
      this.afterAction();
    });
  }

  private finish(): void {
    const { db, state } = session;
    const corruption = storeCombatResult(db, state, this.heroes);
    if (this.cm.result === "victory") {
      const rewards = combatRewards(db, state, this.nodeId, this.cm.fallen.map((u) => u.data.id));
      const bossId = this.cm.fallen.find((u) => u.side === "enemy" && (u.data as MonsterData).tier === "boss")?.data.id;
      const notes = corruptionLines(db, state, corruption);
      this.scene.start("RoomScene", { nodeId: this.nodeId, content: { kind: "rewards", rewards, bossId, notes } });
    } else {
      const defeat = failRun(db, state);
      session.save();
      const lines = [t("hall.defeat.text"), ...corruptionLines(db, state, corruption)];
      if (defeat.goldKept > 0) lines.push(t("hall.defeatGold", { gold: defeat.goldKept }));
      lines.push(...progressLines(db, state, defeat.levelUps, defeat.milestones));
      const report: HallReport = { title: t("hall.defeat.title"), lines };
      this.scene.start("HallScene", { report });
    }
  }

  // ─── Événements du moteur ───────────────────────────────────────
  private listen(): void {
    const { db } = session;
    const bus = this.bus;
    const view = (uid: string) => this.views.get(uid);
    // Le moteur résout l'action d'un coup ; l'affichage de ses conséquences attend l'impact de l'animation.
    const onImpact = <K extends EventName>(type: K, handler: Handler<K>) => bus.on(type, (e) => this.atImpact(() => handler(e)));
    onImpact("round_started", (e) => this.log.push(t("log.round", { round: e.round })));
    bus.on("action_used", (e) => {
      const who = this.name(e.unitId);
      if (e.kind === "skill") {
        view(e.unitId)?.playAnim("attack");
        this.impactDelay = view(e.unitId)?.attackImpactMs() ?? 0;
      }
      if (e.kind === "skill") this.log.push(t("log.skill", { name: who, skill: db.skill(e.skillId!).name }));
      else if (e.kind === "item") this.log.push(t("log.item", { name: who, item: db.item(e.itemId!).name }));
      else if (e.kind === "swap") this.log.push(t("log.swap", { name: who, other: this.name(e.targetIds[0]) }));
      else this.log.push(t("log.pass", { name: who }));
    });
    onImpact("damage", (e) => {
      view(e.targetId)?.floatText(`-${e.amount}`, COLORS.blood);
      view(e.targetId)?.playAnim("hit");
      view(e.targetId)?.shake();
      if (!e.statusId) this.cameras.main.shake(80, 0.002);
      this.log.push(e.statusId
        ? t("log.damageStatus", { target: this.name(e.targetId), amount: e.amount, status: db.status(e.statusId).name })
        : t("log.damage", { target: this.name(e.targetId), amount: e.amount }));
    });
    onImpact("heal", (e) => {
      if (e.amount <= 0) return;
      view(e.targetId)?.floatText(`+${e.amount}`, COLORS.heal);
      this.log.push(t("log.heal", { target: this.name(e.targetId), amount: e.amount }));
    });
    onImpact("status_applied", (e) => this.log.push(t("log.status", { target: this.name(e.targetId), status: db.status(e.statusId).name })));
    onImpact("status_resisted", (e) => this.log.push(t("log.resisted", { target: this.name(e.targetId), status: db.status(e.statusId).name })));
    onImpact("turn_skipped", (e) => this.log.push(t("log.stunned", { name: this.name(e.unitId) })));
    onImpact("unit_died", (e) => {
      this.moveDelay = Math.max(this.moveDelay, view(e.unitId)?.fadeOut() ?? 0);
      this.log.push(t("log.died", { name: this.name(e.unitId) }));
      this.renderTurnOrder();
    });
    onImpact("positions_changed", (e) => {
      e.heroIds.forEach((id, i) => view(id)?.moveToIndex(i, this.moveDelay));
      e.enemyIds.forEach((id, i) => view(id)?.moveToIndex(i, this.moveDelay));
      this.moveDelay = 0;
    });
    onImpact("item_stolen", (e) => {
      view(e.thiefId)?.playAnim("theft");
      view(e.thiefId)?.floatText(db.item(e.itemId).name, COLORS.gold);
      // Un voleur peut avoir sa propre réplique (le Thésaurier) ; sinon la ligne générique.
      const key = `monster.${view(e.thiefId)?.unit.data.id}.steal`;
      const item = db.item(e.itemId).name;
      this.log.push(hasText(key) ? t(key, { item }) : t("log.stolen", { name: this.name(e.thiefId), item }));
    });
    onImpact("items_returned", () => this.log.push(t("log.returned")));
    onImpact("unit_displaced", (e) => this.log.push(t(e.to > e.from ? "log.pushed" : "log.pulled", { target: this.name(e.targetId), to: e.to })));
    onImpact("displace_resisted", (e) => this.log.push(t("log.immovable", { target: this.name(e.targetId) })));
    onImpact("corruption_gained", (e) => this.log.push(t("log.corrupted", { target: this.name(e.targetId), amount: e.amount })));
  }
}
