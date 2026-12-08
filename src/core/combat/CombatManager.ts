// Machine à états du combat :
// START → ROUND_START (intentions ennemies) → TURN_START → AWAIT_ACTION → RESOLVE → CHECK_END → TURN_START ... → END
import { Character, EQUIPMENT_SLOTS } from "../Character";
import type { Db } from "../db";
import type { EventBus, IntentInfo } from "../events";
import type { Inventory } from "../Inventory";
import type { Rng } from "../rng";
import type { MonsterData, Position } from "../types";
import { chooseAiAction } from "./ai";
import type { EffectContext } from "./context";
import { DamageTally, applyRules } from "./rules";
import { applyEffects, returnStolenItems } from "./effects";
import { describeIntent } from "./intents";
import { hasCharm, tickStatuses } from "./statuses";
import { previewSkill, type SkillPreview } from "./preview";
import { affectedTargets, canSwap, canUseSkill, lineOf, positionOf, skillBlocker, validTargets, type Lines, type SkillBlocker } from "./targeting";
import { TurnQueue } from "./TurnQueue";

export type CombatPhase = "START" | "ROUND_START" | "TURN_START" | "AWAIT_ACTION" | "RESOLVE" | "CHECK_END" | "END";

export type CombatAction =
  | { type: "skill"; skillId: string; targetId: string }
  | { type: "item"; slot: number; targetId: string }
  | { type: "swap"; targetId: string }
  | { type: "pass" };

export type ActionResult = { ok: true } | { ok: false; reason: string };

export interface CombatOptions {
  db: Db;
  rng: Rng;
  bus: EventBus;
  heroes: Character[];   // index 0 = position 1
  enemies: Character[];
  inventory?: Inventory;
}

export class CombatManager implements Lines {
  phase: CombatPhase = "START";
  round = 0;
  heroes: Character[];
  enemies: Character[];
  active: Character | null = null;
  result: "victory" | "defeat" | null = null;
  /** Ennemis vaincus, dans l'ordre de leur mort (pour les récompenses). */
  readonly fallen: Character[] = [];
  readonly ctx: EffectContext;
  private readonly queue = new TurnQueue();
  private readonly units = new Map<string, Character>();
  /** Intentions ennemies du round : annoncées au début du round, jouées au tour de l'ennemi (DESIGN.md § 7). */
  private readonly planned = new Map<string, CombatAction>();
  /** Unités dont le déclencheur onHpBelow a déjà joué (une seule fois par combat). */
  private readonly triggered = new Set<string>();
  private readonly tally = new DamageTally();
  private summoned = 0;
  /** Unité charmée au début de son tour : elle joue pour l'autre camp jusqu'à la fin de ce tour, même si le charme vient d'expirer. */
  private charmedActor: Character | null = null;

  constructor(opts: CombatOptions) {
    this.heroes = opts.heroes.filter((h) => h.alive);
    this.enemies = [...opts.enemies];
    this.ctx = { db: opts.db, rng: opts.rng, bus: opts.bus, inventory: opts.inventory, lines: this, summon: (src, id) => this.summon(src, id) };
    for (const u of [...opts.heroes, ...opts.enemies]) this.units.set(u.uid, u);
    opts.bus.on("damage", (e) => this.tally.record(e.sourceId, e.amount));
  }

  unit(uid: string): Character | undefined {
    return this.units.get(uid);
  }

  /** Lance le combat et avance jusqu'à la première action attendue. */
  start(): void {
    if (this.phase !== "START") return;
    this.ctx.bus.emit("combat_started", { heroIds: this.heroes.map((u) => u.uid), enemyIds: this.enemies.map((u) => u.uid) });
    // Équipement à effet de début de combat (objets maudits) : appliqué à son porteur.
    for (const hero of this.heroes) {
      for (const key of EQUIPMENT_SLOTS) {
        const id = hero.equipment[key];
        const effects = id ? this.ctx.db.item(id).onCombatStart : undefined;
        if (effects) applyEffects(effects, hero, hero, this.ctx);
      }
    }
    // Règles de boss posées d'entrée (la Torpeur ralentit toute l'équipe).
    applyRules(this, "onCombatStart", this.tally, this.ctx);
    this.phase = "ROUND_START";
    this.advance();
  }

  // ─── Requêtes pour l'affichage et l'IA ──────────────────────────
  canUseSkill(unit: Character, skillId: string): boolean {
    return unit.skillIds.includes(skillId) && canUseSkill(this, unit, this.ctx.db.skill(skillId), this.ctx);
  }
  /** Position actuelle de l'unité dans sa ligne (1 à 4), null si elle n'y est plus. */
  position(unit: Character): Position | null {
    return positionOf(this, unit);
  }
  /** Raison pour laquelle la compétence est inutilisable maintenant (null = utilisable). */
  skillBlocker(unit: Character, skillId: string): SkillBlocker | null {
    return skillBlocker(this, unit, this.ctx.db.skill(skillId), this.ctx);
  }
  /** Estimation des effets de la compétence (dégâts selon les cibles possibles, soins, statuts). */
  previewSkill(unit: Character, skillId: string): SkillPreview {
    return previewSkill(this, unit, this.ctx.db.skill(skillId), this.ctx);
  }
  /** Unités qui vont encore jouer ce round, dans l'ordre : l'unité active d'abord, sans les morts. */
  turnOrder(): Character[] {
    const ids = [...(this.active && this.phase === "AWAIT_ACTION" ? [this.active.uid] : []), ...this.queue.remaining()];
    return ids.filter((id) => this.isInCombat(id)).map((id) => this.unit(id)!);
  }
  validTargets(unit: Character, skillId: string): Character[] {
    return validTargets(this, unit, this.ctx.db.skill(skillId), this.ctx);
  }
  affectedTargets(unit: Character, skillId: string, target: Character): Character[] {
    return affectedTargets(this, unit, this.ctx.db.skill(skillId), target, this.ctx);
  }
  canSwap(unit: Character, other: Character): boolean {
    return canSwap(this, unit, other);
  }
  /** Cases d'inventaire contenant un consommable. */
  usableItemSlots(): number[] {
    const inv = this.ctx.inventory;
    if (!inv) return [];
    return inv.slots.flatMap((s, i) => (s && this.ctx.db.item(s.itemId).onUse?.length ? [i] : []));
  }
  /** Intentions ennemies encore à jouer ce round, dans l'ordre de la ligne ennemie. */
  intents(): IntentInfo[] {
    return this.enemies.flatMap((e) => {
      const action = this.planned.get(e.uid);
      return action ? [describeIntent(this, e, action, this.ctx, (uid) => this.unit(uid))] : [];
    });
  }
  /** Le tour courant attend-il une décision du joueur ? Un héros charmé joue pour l'ennemi, avec l'IA. */
  isPlayerTurn(): boolean {
    return this.phase === "AWAIT_ACTION" && this.active?.side === "hero" && !this.isCharmed(this.active);
  }

  /** L'unité se bat-elle pour l'autre camp (statut de type « charm ») ? */
  isCharmed(unit: Character): boolean {
    return unit === this.charmedActor || hasCharm(unit, this.ctx);
  }

  /**
   * Joue le tour de l'unité active avec l'IA (ennemis, ou héros en simulation).
   * Un ennemi joue l'intention qu'il a annoncée ; si elle n'est plus possible (cible morte,
   * mauvaise position, provocation posée entre-temps), il choisit de nouveau.
   */
  playAiTurn(): ActionResult {
    const unit = this.active;
    if (this.phase !== "AWAIT_ACTION" || !unit) return { ok: false, reason: "no_active_unit" };
    const planned = this.planned.get(unit.uid);
    const action = planned && this.validate(unit, planned) === null ? planned : chooseAiAction(this, unit, this.ctx);
    return this.act(action);
  }

  // ─── Actions ────────────────────────────────────────────────────
  act(action: CombatAction): ActionResult {
    const unit = this.active;
    if (this.phase !== "AWAIT_ACTION" || !unit) return { ok: false, reason: "not_awaiting_action" };
    const error = this.validate(unit, action);
    if (error) return { ok: false, reason: error };

    this.phase = "RESOLVE";
    this.dropIntent(unit);
    this.resolve(unit, action);
    this.phase = "CHECK_END";
    this.advance();
    return { ok: true };
  }

  private validate(unit: Character, action: CombatAction): string | null {
    switch (action.type) {
      case "pass":
        return null;
      case "skill": {
        if (!this.canUseSkill(unit, action.skillId)) return "skill_unusable";
        const target = this.unit(action.targetId);
        if (!target || !this.validTargets(unit, action.skillId).includes(target)) return "invalid_target";
        return null;
      }
      case "item": {
        if (unit.side !== "hero") return "heroes_only";
        if (!this.usableItemSlots().includes(action.slot)) return "item_unusable";
        const target = this.unit(action.targetId);
        if (!target || target.side !== "hero" || !target.alive || !this.heroes.includes(target)) return "invalid_target";
        return null;
      }
      case "swap": {
        const other = this.unit(action.targetId);
        return other && this.canSwap(unit, other) ? null : "invalid_swap";
      }
    }
  }

  private resolve(unit: Character, action: CombatAction): void {
    const bus = this.ctx.bus;
    switch (action.type) {
      case "pass":
        bus.emit("action_used", { unitId: unit.uid, kind: "pass", targetIds: [] });
        // Un statut peut récompenser le repos (Torpeur → Éveil).
        for (const s of [...unit.combat.statuses]) applyEffects(this.ctx.db.status(s.dataId).onPass ?? [], unit, unit, this.ctx);
        break;
      case "skill": {
        const skill = this.ctx.db.skill(action.skillId);
        const targets = this.affectedTargets(unit, skill.id, this.unit(action.targetId)!);
        unit.combat.mana -= skill.manaCost;
        if (skill.manaCost > 0) bus.emit("mana_changed", { unitId: unit.uid, mana: unit.combat.mana });
        bus.emit("action_used", { unitId: unit.uid, kind: "skill", skillId: skill.id, targetIds: targets.map((t) => t.uid) });
        for (const t of targets) if (t.side !== unit.side) t.combat.lastSkillTaken = skill.id;
        for (const t of targets) applyEffects(skill.effects, unit, t, this.ctx);
        break;
      }
      case "item": {
        const target = this.unit(action.targetId)!;
        const itemId = this.ctx.inventory!.slots[action.slot]!.itemId;
        bus.emit("action_used", { unitId: unit.uid, kind: "item", itemId, targetIds: [target.uid] });
        this.ctx.inventory!.use(action.slot, unit, target, this.ctx);
        break;
      }
      case "swap": {
        const other = this.unit(action.targetId)!;
        const line = lineOf(this, unit);
        const a = line.indexOf(unit), b = line.indexOf(other);
        [line[a], line[b]] = [line[b], line[a]];
        bus.emit("action_used", { unitId: unit.uid, kind: "swap", targetIds: [other.uid] });
        this.emitPositions();
        break;
      }
    }
    this.processDeaths();
  }

  // ─── Boucle d'états ─────────────────────────────────────────────
  /** Enchaîne les états automatiques jusqu'à une action attendue ou la fin. */
  private advance(): void {
    for (;;) {
      switch (this.phase) {
        case "ROUND_START": {
          this.round++;
          const order = this.queue.newRound([...this.heroes, ...this.enemies], this.ctx.rng);
          this.ctx.bus.emit("round_started", { round: this.round, order });
          // Règles de début de round (le Couronné marque qui a fait le plus de dégâts), avant les intentions.
          this.tally.roll();
          applyRules(this, "onRoundStart", this.tally, this.ctx);
          this.processDeaths();
          this.planIntents();
          this.phase = "TURN_START";
          break;
        }
        case "TURN_START": {
          const uid = this.queue.next((id) => this.isInCombat(id));
          if (!uid) { this.phase = "ROUND_START"; break; }
          if (this.beginTurn(this.unit(uid)!)) { this.phase = "AWAIT_ACTION"; return; }
          this.dropIntent(this.unit(uid)!); // étourdi ou mort en début de tour : l'intention est perdue
          this.phase = "CHECK_END";
          break;
        }
        case "CHECK_END": {
          this.active = null;
          this.charmedActor = null;
          if (this.heroes.length === 0 || this.enemies.length === 0) {
            this.result = this.heroes.length === 0 ? "defeat" : "victory";
            this.phase = "END";
            this.ctx.bus.emit("combat_ended", { victory: this.result === "victory" });
            return;
          }
          this.phase = "TURN_START";
          break;
        }
        default:
          return;
      }
    }
  }

  /** Début de tour : statuts, étourdissement, effets passifs, mana. Renvoie true si l'unité peut agir. */
  private beginTurn(unit: Character): boolean {
    this.active = unit;
    this.ctx.bus.emit("turn_started", { unitId: unit.uid });
    const charmed = hasCharm(unit, this.ctx); // comme l'étourdissement : lu avant le décompte
    const { skipTurn } = tickStatuses(unit, this.ctx);
    this.charmedActor = charmed ? unit : null;
    this.processDeaths();
    if (!unit.alive) return false;
    if (skipTurn) {
      this.ctx.bus.emit("turn_skipped", { unitId: unit.uid, reason: "stun" });
      return false;
    }
    const passives = (unit.data as Partial<MonsterData>).onTurnStart ?? [];
    applyEffects(passives, unit, unit, this.ctx);
    const regen = this.ctx.db.rules.manaRegenPerTurn;
    const maxMana = unit.getStat("maxMana");
    if (regen > 0 && unit.combat.mana < maxMana) {
      unit.combat.mana = Math.min(maxMana, unit.combat.mana + regen);
      this.ctx.bus.emit("mana_changed", { unitId: unit.uid, mana: unit.combat.mana });
    }
    this.processDeaths();
    return unit.alive;
  }

  /** Chaque ennemi choisit son action du round avec l'IA ; le tirage passe par la RNG du combat. */
  private planIntents(): void {
    this.planned.clear();
    for (const e of this.enemies) if (e.alive) this.planned.set(e.uid, chooseAiAction(this, e, this.ctx));
    this.emitIntents();
  }

  private dropIntent(unit: Character): void {
    if (this.planned.delete(unit.uid)) this.emitIntents();
  }

  private emitIntents(): void {
    this.ctx.bus.emit("intents_changed", { intents: this.intents() });
  }

  private isInCombat(uid: string): boolean {
    const u = this.unit(uid);
    return !!u && u.alive && (this.heroes.includes(u) || this.enemies.includes(u));
  }

  /** Monstre appelé en renfort : à l'arrière de la ligne, avec les mêmes renforts de donjon que celui qui l'appelle. */
  private summon(source: Character, monsterId: string): Character | null {
    const line = lineOf(this, source);
    if (line.length >= this.ctx.db.rules.threat.maxEnemies) return null;
    const unit = new Character(this.ctx.db, {
      uid: `${source.uid}_s${++this.summoned}`, side: source.side, data: this.ctx.db.monster(monsterId), modifiers: source.extraModifiers,
    });
    line.push(unit);
    this.units.set(unit.uid, unit);
    this.emitPositions();
    return unit; // il agit à partir du round suivant
  }

  /** Déclencheurs de PV (mécaniques de boss) : chacun ne joue qu'une fois par combat. */
  private checkThresholds(): void {
    for (const e of [...this.enemies]) {
      const trigger = (e.data as Partial<MonsterData>).onHpBelow;
      if (!trigger || !e.alive || this.triggered.has(e.uid)) continue;
      if (e.combat.hp * 100 >= e.getStat("maxHp") * trigger.percent) continue;
      this.triggered.add(e.uid);
      this.ctx.bus.emit("hp_threshold", { unitId: e.uid });
      applyEffects(trigger.effects, e, e, this.ctx);
    }
  }

  /** Retire les morts de leur ligne : les unités derrière avancent d'une position. */
  private processDeaths(): void {
    this.checkThresholds();
    let changed = false;
    for (const line of [this.heroes, this.enemies]) {
      for (const dead of line.filter((u) => !u.alive)) {
        line.splice(line.indexOf(dead), 1);
        dead.combat.statuses = [];
        if (dead.side === "enemy") this.fallen.push(dead);
        this.ctx.bus.emit("unit_died", { unitId: dead.uid });
        returnStolenItems(dead, this.ctx);
        this.planned.delete(dead.uid);
        changed = true;
      }
    }
    if (changed) {
      this.emitPositions();
      this.emitIntents(); // cibles et zones à jour après les morts
    }
  }

  private emitPositions(): void {
    this.ctx.bus.emit("positions_changed", { heroIds: this.heroes.map((u) => u.uid), enemyIds: this.enemies.map((u) => u.uid) });
  }
}
