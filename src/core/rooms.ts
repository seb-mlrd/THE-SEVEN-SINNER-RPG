// Contenu et résolution des salles hors combat, récompenses de combat.
import type { Db } from "./db";
import { addHero, findHero, heroCharacter, runInventory, type GameState } from "./GameState";
import { catchUp } from "./progression";
import type { Rng } from "./rng";
import { addStack } from "./stacks";
import type { ItemId, ItemStack } from "./types";

export interface Rewards {
  gold: number;
  items: ItemStack[];
}

/** Un objet peut-il tomber à ce donjon ? Les objets à minDungeon n'apparaissent qu'une fois ce donjon atteint. */
function unlocked(minDungeon: number | undefined, dungeon: number): boolean {
  return (minDungeon ?? 1) <= dungeon;
}

/** Objet tiré selon lootWeight parmi ceux débloqués à ce donjon (équipements seulement si demandé). */
export function lootableItem(db: Db, rng: Rng, dungeon: number, equipmentOnly = false): ItemId {
  const entries = [...db.items.values()]
    .filter((i) => unlocked(i.minDungeon, dungeon) && (!equipmentOnly || i.slot))
    .map((i) => ({ value: i.id, weight: i.lootWeight ?? 0 }));
  return rng.weighted(entries);
}

/** Coffre d'une salle de loot : or et objets tirés selon lootWeight. */
export function rollChest(db: Db, rng: Rng, dungeon = 1): Rewards {
  const { gold, itemCount } = db.rules.loot;
  const items: ItemStack[] = [];
  const count = rng.int(itemCount.min, itemCount.max);
  for (let i = 0; i < count; i++) addStack(items, lootableItem(db, rng, dungeon), 1);
  return { gold: rng.int(gold.min, gold.max), items };
}

export interface CombatRewardOptions {
  dungeon?: number;
  /** Salle finale du donjon (élite ou boss) : un équipement garanti en plus. */
  finalRoom?: boolean;
}

/** Récompenses d'un combat gagné : or et tables de loot des monstres vaincus, plus l'équipement garanti de la salle finale. */
export function rollCombatRewards(db: Db, rng: Rng, monsterIds: readonly string[], opts: CombatRewardOptions = {}): Rewards {
  const dungeon = opts.dungeon ?? 1;
  const items: ItemStack[] = [];
  let gold = 0;
  for (const id of monsterIds) {
    const m = db.monster(id);
    if (m.gold) gold += rng.int(m.gold.min, m.gold.max);
    for (const l of m.loot ?? []) if (unlocked(db.item(l.itemId).minDungeon, dungeon) && rng.chance(l.chance)) addStack(items, l.itemId, 1);
  }
  if (opts.finalRoom) {
    for (let i = 0; i < db.rules.loot.finalRoomEquipment; i++) addStack(items, lootableItem(db, rng, dungeon, true), 1);
  }
  return { gold, items };
}

/** Ajoute l'or au run et tente de ranger un objet ; renvoie la quantité qui ne rentre pas. */
export function collectItem(db: Db, state: GameState, itemId: ItemId, qty: number): number {
  return runInventory(state).add(db.item(itemId), qty);
}

export function collectGold(state: GameState, gold: number): void {
  if (state.run) state.run.gold += gold;
}

/** Inventaire plein : remplace le contenu d'une case par le nouvel objet (l'ancien est jeté). */
export function replaceRunSlot(db: Db, state: GameState, slot: number, itemId: ItemId, qty: number): ItemStack | null {
  return runInventory(state).replace(slot, db.item(itemId), qty);
}

/** Soigne les héros encore debout de `percent` % de leurs PV et mana max. Les héros à 0 PV restent hors combat. */
export function healParty(db: Db, state: GameState, percent: number): void {
  if (!state.run) return;
  for (const uid of state.party) {
    const rs = state.run.heroes[uid];
    if (!rs || rs.hp <= 0) continue;
    const c = heroCharacter(db, state, uid);
    rs.hp = Math.min(c.getStat("maxHp"), rs.hp + Math.round((c.getStat("maxHp") * percent) / 100));
    rs.mana = Math.min(c.getStat("maxMana"), rs.mana + Math.round((c.getStat("maxMana") * percent) / 100));
  }
}

export type CompanionOffer =
  | { kind: "recruit"; heroId: string }
  | { kind: "bonus"; itemId: ItemId };

/** Compagnon : recrue si l'équipe a moins de 4 héros (classe pas encore possédée en priorité), sinon un bonus. */
export function companionOffer(db: Db, state: GameState, rng: Rng): CompanionOffer {
  const bonusItem = lootableItem(db, rng, state.run?.dungeon ?? state.dungeon);
  if (state.party.length >= 4) return { kind: "bonus", itemId: bonusItem };
  const owned = new Set(state.heroes.map((h) => h.heroId));
  const all = [...db.heroes.keys()];
  const fresh = all.filter((id) => !owned.has(id));
  return { kind: "recruit", heroId: rng.pick(fresh.length > 0 ? fresh : all) };
}

/** Recrute un héros pendant le run : il rejoint l'équipe au niveau du moins avancé, avec PV et mana pleins. */
export function recruitHero(db: Db, state: GameState, heroId: string): string {
  const hero = addHero(db, state, heroId);
  catchUp(db, state, hero.uid);
  if (state.run) {
    const c = heroCharacter(db, state, hero.uid);
    state.run.heroes[hero.uid] = { hp: c.getStat("maxHp"), mana: c.getStat("maxMana") };
  }
  return hero.uid;
}

/** Héros de l'équipe encore debout dans le run. */
export function standingHeroes(state: GameState): string[] {
  return state.party.filter((uid) => (state.run?.heroes[uid]?.hp ?? 0) > 0 && findHero(state, uid));
}
