import type { ItemId, ItemStack } from "./types";

/** Ajoute une quantité à une liste de piles sans limite (coffre du hall, objets volés). */
export function addStack(list: ItemStack[], itemId: ItemId, qty: number): void {
  const existing = list.find((s) => s.itemId === itemId);
  if (existing) existing.qty += qty;
  else list.push({ itemId, qty });
}

/** Retire une quantité ; renvoie false si la liste n'en contient pas assez. */
export function takeStack(list: ItemStack[], itemId: ItemId, qty: number): boolean {
  const i = list.findIndex((s) => s.itemId === itemId);
  if (i < 0 || list[i].qty < qty) return false;
  list[i].qty -= qty;
  if (list[i].qty === 0) list.splice(i, 1);
  return true;
}
