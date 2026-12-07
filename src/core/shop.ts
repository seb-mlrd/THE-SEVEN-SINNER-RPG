// Boutique du hall (DESIGN.md § 9) : stock tiré avec la seed à chaque retour au hall, achat et revente.
import type { Db } from "./db";
import type { GameState } from "./GameState";
import { hallBonus } from "./milestones";
import { Rng, deriveSeed } from "./rng";
import { addStack, takeStack } from "./stacks";
import type { ItemId } from "./types";

export interface ShopOffer {
  itemId: ItemId;
  price: number;
  kind: "consumable" | "equipment";
  /** Équipement déjà acheté pendant ce passage au hall (les consommables ne s'épuisent pas). */
  soldOut: boolean;
}

export type BuyResult = { ok: true } | { ok: false; reason: "unavailable" | "sold_out" | "gold" | "in_run" };

/** Un passage au hall = l'intervalle entre deux runs : le stock change quand un run commence. */
function visit(state: GameState): number {
  return state.runsStarted;
}

/** Équipements achetés pendant ce passage au hall. */
function boughtThisVisit(state: GameState): ItemId[] {
  return state.shop && state.shop.visit === visit(state) ? state.shop.bought : [];
}

/**
 * Pool du Colporteur : son set de base, plus les équipements débloqués par la progression
 * (minDungeon atteint par le prochain donjon).
 */
export function equipmentPool(db: Db, state: GameState): ItemId[] {
  const base = db.rules.shop.baseEquipment;
  const unlocked = [...db.items.values()]
    .filter((i) => i.minDungeon !== undefined && i.minDungeon <= state.dungeon && !base.includes(i.id))
    .map((i) => i.id);
  return [...base, ...unlocked];
}

/** Équipements proposés à ce passage : tirés dans le pool selon lootWeight, sans doublon. */
function equipmentOffers(db: Db, state: GameState): ItemId[] {
  const pool = equipmentPool(db, state).map((id) => db.item(id));
  const rng = new Rng(deriveSeed(state.seed, "shop", visit(state)));
  const picked: ItemId[] = [];
  const count = db.rules.shop.equipmentOffers + hallBonus(db, state, "shopOffers");
  while (picked.length < count && picked.length < pool.length) {
    const left = pool.filter((i) => !picked.includes(i.id));
    picked.push(rng.weighted(left.map((i) => ({ value: i.id, weight: Math.max(1, i.lootWeight ?? 0) }))));
  }
  return picked;
}

/** Stock de la boutique : les consommables toujours en vente, puis les équipements du passage. */
export function shopStock(db: Db, state: GameState): ShopOffer[] {
  const bought = boughtThisVisit(state);
  const consumables = db.rules.shop.consumables.map((id): ShopOffer => ({ itemId: id, price: db.item(id).price!, kind: "consumable", soldOut: false }));
  const equipment = equipmentOffers(db, state).map((id): ShopOffer => ({ itemId: id, price: db.item(id).price!, kind: "equipment", soldOut: bought.includes(id) }));
  return [...consumables, ...equipment];
}

/** Achète un objet du stock : l'or est retiré, l'objet va au coffre du hall. */
export function buy(db: Db, state: GameState, itemId: ItemId): BuyResult {
  if (state.run) return { ok: false, reason: "in_run" };
  const offer = shopStock(db, state).find((o) => o.itemId === itemId);
  if (!offer) return { ok: false, reason: "unavailable" };
  if (offer.soldOut) return { ok: false, reason: "sold_out" };
  if (state.gold < offer.price) return { ok: false, reason: "gold" };
  state.gold -= offer.price;
  addStack(state.hallChest, itemId, 1);
  if (offer.kind === "equipment") state.shop = { visit: visit(state), bought: [...boughtThisVisit(state), itemId] };
  return { ok: true };
}

/** Prix de revente d'un objet ; null s'il ne se revend pas (pas de prix). */
export function sellPrice(db: Db, itemId: ItemId): number | null {
  const price = db.item(itemId).price;
  return price ? Math.floor(price * db.rules.shop.sellRatio) : null;
}

/** Revend un exemplaire d'un objet du coffre du hall. */
export function sell(db: Db, state: GameState, itemId: ItemId): boolean {
  const value = sellPrice(db, itemId);
  if (state.run || value === null || !takeStack(state.hallChest, itemId, 1)) return false;
  state.gold += value;
  return true;
}
