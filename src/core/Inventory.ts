// Inventaire de run : 8 cases partagées par l'équipe, piles limitées à maxStack par case.
import type { Character } from "./Character";
import type { EffectContext } from "./combat/context";
import { applyEffects } from "./combat/effects";
import type { ItemData, ItemStack } from "./types";

export const INVENTORY_SIZE = 8;

export type Slot = ItemStack | null;

export function emptySlots(): Slot[] {
  return Array.from({ length: INVENTORY_SIZE }, () => null);
}

export class Inventory {
  /** Tableau partagé par référence : modifier l'inventaire modifie l'état de partie. */
  readonly slots: Slot[];

  constructor(slots: Slot[] = emptySlots()) {
    if (slots.length !== INVENTORY_SIZE) throw new Error(`Un inventaire a ${INVENTORY_SIZE} cases`);
    this.slots = slots;
  }

  /** Renvoie la quantité qui n'a pas pu être rangée (0 = tout est rentré). */
  add(item: ItemData, qty: number): number {
    // 1) on complète d'abord les piles existantes
    for (const s of this.slots) {
      if (s && s.itemId === item.id && s.qty < item.maxStack) {
        const n = Math.min(qty, item.maxStack - s.qty);
        s.qty += n;
        qty -= n;
        if (qty === 0) return 0;
      }
    }
    // 2) puis on remplit les cases vides
    for (let i = 0; i < this.slots.length && qty > 0; i++) {
      if (!this.slots[i]) {
        const n = Math.min(qty, item.maxStack);
        this.slots[i] = { itemId: item.id, qty: n };
        qty -= n;
      }
    }
    return qty;
  }

  /** Retire jusqu'à `qty` objets d'une case ; renvoie ce qui a été retiré. */
  remove(slot: number, qty = Infinity): ItemStack | null {
    const s = this.slots[slot];
    if (!s) return null;
    const n = Math.min(qty, s.qty);
    s.qty -= n;
    if (s.qty === 0) this.slots[slot] = null;
    return { itemId: s.itemId, qty: n };
  }

  /** Remplace le contenu d'une case ; renvoie l'ancien contenu (qui est jeté par l'appelant ou rangé ailleurs). */
  replace(slot: number, item: ItemData, qty: number): ItemStack | null {
    const previous = this.slots[slot];
    this.slots[slot] = { itemId: item.id, qty: Math.min(qty, item.maxStack) };
    return previous;
  }

  /** Utilise un consommable : applique `onUse` sur la cible et consomme 1 objet. */
  use(slot: number, user: Character, target: Character, ctx: EffectContext): boolean {
    const s = this.slots[slot];
    if (!s) return false;
    const item = ctx.db.item(s.itemId);
    if (!item.onUse || item.onUse.length === 0 || !target.alive) return false;
    applyEffects(item.onUse, user, target, ctx);
    this.remove(slot, 1);
    ctx.bus.emit("inventory_changed", {});
    return true;
  }

  isFull(): boolean {
    return this.slots.every((s) => s !== null);
  }

  count(itemId: string): number {
    return this.slots.reduce((n, s) => n + (s?.itemId === itemId ? s.qty : 0), 0);
  }
}
