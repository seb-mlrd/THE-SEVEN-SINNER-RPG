// EventBus typé : seul canal de communication core → scènes.
import type { DamageType, ItemId, ItemStack, Position, SkillId, StatusId } from "./types";

export type ActionKind = "skill" | "item" | "swap" | "pass";

/** Famille d'une intention ennemie, pour son icône. */
export type IntentKind = "attack" | "attack_aoe" | "debuff" | "heal" | "buff" | "steal" | "move" | "pass";

/** Intention annoncée par un ennemi (DESIGN.md § 7), décrite avec l'état actuel du combat. */
export interface IntentInfo {
  unitId: string;
  kind: IntentKind;
  skillId?: SkillId;
  /** Unités visées (toute la zone pour une compétence de zone). */
  targetIds: string[];
  /** Dégâts prévus par cible, avant tirage et statuts. */
  damage: { min: number; max: number } | null;
  /** Vol annoncé : l'objet convoité dans le sac (null si le sac est vide). */
  coveted?: ItemId | null;
  /** L'objet convoité sera dévoré (perdu pour de bon) plutôt que volé. */
  devours?: boolean;
}

/** Carte des événements : nom → contenu. Les unités sont désignées par leur uid. */
export interface GameEvents {
  combat_started: { heroIds: string[]; enemyIds: string[] };
  round_started: { round: number; order: string[] };
  /** Intentions ennemies encore à jouer ce round (annoncées, consommées ou annulées). */
  intents_changed: { intents: IntentInfo[] };
  turn_started: { unitId: string };
  turn_skipped: { unitId: string; reason: "stun" };
  action_used: { unitId: string; kind: ActionKind; skillId?: SkillId; itemId?: ItemId; targetIds: string[] };
  damage: { sourceId: string; targetId: string; amount: number; damageType: DamageType; statusId?: StatusId };
  heal: { sourceId: string; targetId: string; amount: number; statusId?: StatusId };
  mana_changed: { unitId: string; mana: number };
  status_applied: { sourceId: string; targetId: string; statusId: StatusId; stacks: number; turnsLeft: number };
  status_resisted: { targetId: string; statusId: StatusId };
  status_removed: { targetId: string; statusId: StatusId };
  unit_died: { unitId: string };
  positions_changed: { heroIds: string[]; enemyIds: string[] };
  /** Unité poussée ou tirée (DESIGN.md § 7) ; positions de 1 à 4. */
  unit_displaced: { sourceId: string; targetId: string; from: Position; to: Position };
  /** Déplacement sans effet : cible immobile (boss) ou chance ratée. */
  displace_resisted: { targetId: string };
  corruption_gained: { targetId: string; amount: number };
  unit_summoned: { sourceId: string; unitId: string };
  hp_threshold: { unitId: string };
  item_stolen: { thiefId: string; itemId: ItemId };
  item_devoured: { eaterId: string; itemId: ItemId };
  heal_siphoned: { fromId: string; toId: string; amount: number };
  riposte: { unitId: string; targetId: string };
  buff_copied: { unitId: string; fromId: string; statusId: StatusId };
  skill_mimicked: { unitId: string; skillId: SkillId; targetId: string };
  items_returned: { thiefId: string; items: ItemStack[] };
  inventory_changed: Record<string, never>;
  combat_ended: { victory: boolean };
}

export type EventName = keyof GameEvents;
export type Handler<K extends EventName> = (payload: GameEvents[K]) => void;

export class EventBus {
  private handlers: { [K in EventName]?: Handler<K>[] } = {};

  on<K extends EventName>(type: K, handler: Handler<K>): void {
    const list = (this.handlers[type] ??= []) as Handler<K>[];
    list.push(handler);
  }

  off<K extends EventName>(type: K, handler: Handler<K>): void {
    const list = this.handlers[type] as Handler<K>[] | undefined;
    if (!list) return;
    const i = list.indexOf(handler);
    if (i >= 0) list.splice(i, 1);
  }

  emit<K extends EventName>(type: K, payload: GameEvents[K]): void {
    const list = this.handlers[type] as Handler<K>[] | undefined;
    if (!list) return;
    for (const h of [...list]) h(payload);
  }

  /** Retire tous les abonnements (à appeler quand une scène se ferme). */
  clear(): void {
    this.handlers = {};
  }
}

/** Bus partagé par le jeu. Les tests créent leur propre EventBus. */
export const gameEvents = new EventBus();
