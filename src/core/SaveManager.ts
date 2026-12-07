// Sauvegarde dans localStorage (ou tout stockage équivalent) : ids uniquement, versionnée.
import type { Db } from "./db";
import type { GameState } from "./GameState";
import { INVENTORY_SIZE } from "./Inventory";
import { EQUIPMENT_SLOTS } from "./Character";
import { ensureHeroNames } from "./names";

export const SAVE_VERSION = 1;
export const SAVE_KEY = "seven-sinner.save";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface SaveFile {
  saveVersion: number;
  state: GameState;
}

export class SaveManager {
  private readonly storage: StorageLike;
  private readonly key: string;

  constructor(storage: StorageLike, key = SAVE_KEY) {
    this.storage = storage;
    this.key = key;
  }

  save(state: GameState): void {
    const file: SaveFile = { saveVersion: SAVE_VERSION, state };
    this.storage.setItem(this.key, JSON.stringify(file));
  }

  /** Charge la sauvegarde ; null si absente, d'une autre version ou incohérente avec les données. */
  load(db: Db): GameState | null {
    const raw = this.storage.getItem(this.key);
    if (!raw) return null;
    try {
      const file = JSON.parse(raw) as SaveFile;
      if (file.saveVersion !== SAVE_VERSION) return null;
      if (!isConsistent(db, file.state)) return null;
      ensureHeroNames(db, file.state); // sauvegardes d'avant les noms de héros
      return file.state;
    } catch {
      return null;
    }
  }

  hasSave(db: Db): boolean {
    return this.load(db) !== null;
  }

  clear(): void {
    this.storage.removeItem(this.key);
  }
}

/** Toutes les références pointent vers des ids connus. */
function isConsistent(db: Db, s: GameState): boolean {
  if (!Array.isArray(s.heroes) || !Array.isArray(s.party) || !Array.isArray(s.hallChest)) return false;
  if (!Array.isArray(s.runInventory) || s.runInventory.length !== INVENTORY_SIZE) return false;
  const uids = new Set(s.heroes.map((h) => h.uid));
  for (const h of s.heroes) {
    if (!db.heroes.has(h.heroId)) return false;
    if (h.vices && !h.vices.every((id) => db.vices.has(id))) return false;
    if (h.upgrades && !h.upgrades.every((id) => db.hero(h.heroId).upgrades.some((u) => u.skill === id))) return false;
    if (h.activeSkills && !h.activeSkills.every((id) => db.skills.has(id))) return false;
    if (h.corruption !== undefined && (typeof h.corruption !== "number" || h.corruption < 0)) return false;
    for (const slot of EQUIPMENT_SLOTS) {
      const id = h.equipment?.[slot];
      if (id !== null && (id === undefined || !db.items.has(id))) return false;
    }
  }
  if (!s.party.every((uid) => uids.has(uid))) return false;
  if (!s.hallChest.every((st) => db.items.has(st.itemId))) return false;
  if (!s.runInventory.every((st) => st === null || db.items.has(st.itemId))) return false;
  if (!s.defeatedSins.every((id) => db.sins.some((sin) => sin.id === id))) return false;
  if (s.shop && !s.shop.bought.every((id) => db.items.has(id))) return false;
  if (s.milestones && !s.milestones.every((id) => db.milestones.some((m) => m.id === id))) return false;
  return true;
}
