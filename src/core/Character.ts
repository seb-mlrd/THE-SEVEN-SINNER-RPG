// Instance de héros ou de monstre : données de classe + équipement + état de combat.
import type { Db } from "./db";
import { computeStat } from "./stats";
import type {
  CombatState, EquipmentSlotKey, Equipment, HeroData, ItemData, ItemId, MonsterData, SkillData, SkillId, StatKey, StatModifier,
} from "./types";

export type Side = "hero" | "enemy";

export const EQUIPMENT_SLOTS: readonly EquipmentSlotKey[] = ["helmet", "chest", "arm1", "arm2", "legs", "weapon", "shield"];

export function emptyEquipment(): Equipment {
  return { helmet: null, chest: null, arm1: null, arm2: null, legs: null, weapon: null, shield: null };
}

/** Un objet `arm` va dans `arm1` ou `arm2` ; les autres vont dans l'emplacement du même nom. */
export function canEquip(item: ItemData, slotKey: EquipmentSlotKey): boolean {
  if (!item.slot) return false;
  if (item.slot === "arm") return slotKey === "arm1" || slotKey === "arm2";
  return item.slot === slotKey;
}

export class Character {
  readonly uid: string;
  readonly side: Side;
  readonly data: HeroData | MonsterData;
  readonly equipment: Equipment;
  /** Nom affiché : le prénom d'un héros ; à défaut, le nom de la classe ou du monstre. */
  readonly name: string;
  /** Vices du héros (ids de vices.json) : modificateurs permanents. */
  readonly vices: readonly string[];
  /** Niveau du héros : chaque niveau au-delà du premier ajoute la croissance de sa classe. 1 pour un monstre. */
  readonly level: number;
  /** Compétences utilisables en combat : celles de la classe ou du monstre, ou les compétences actives du héros. */
  readonly skillIds: readonly SkillId[];
  /** Modificateurs permanents donnés à la création (montée en puissance des monstres avec les donjons). */
  private readonly baseModifiers: readonly StatModifier[];
  combat: CombatState;
  private readonly db: Db;

  constructor(db: Db, opts: { uid: string; side: Side; data: HeroData | MonsterData; name?: string; equipment?: Equipment; vices?: readonly string[]; level?: number; skills?: readonly SkillId[]; modifiers?: readonly StatModifier[]; combat?: Partial<CombatState> }) {
    this.db = db;
    this.uid = opts.uid;
    this.side = opts.side;
    this.data = opts.data;
    this.name = opts.name ?? opts.data.name;
    this.equipment = opts.equipment ?? emptyEquipment();
    this.vices = opts.vices ?? [];
    this.level = opts.level ?? 1;
    this.skillIds = opts.skills ?? opts.data.skills;
    this.baseModifiers = opts.modifiers ?? [];
    this.combat = { hp: 0, mana: 0, statuses: [], stolenItems: [], corruption: 0 };
    this.combat = {
      hp: opts.combat?.hp ?? this.getStat("maxHp"),
      mana: opts.combat?.mana ?? this.getStat("maxMana"),
      statuses: opts.combat?.statuses ?? [],
      stolenItems: opts.combat?.stolenItems ?? [],
      corruption: opts.combat?.corruption ?? 0,
    };
  }

  get alive(): boolean { return this.combat.hp > 0; }

  get skills(): SkillData[] {
    return this.skillIds.map((id) => this.db.skill(id));
  }

  /** Modificateurs actifs : équipement porté, vices, croissance de niveau, statuts qui portent des modificateurs (× nombre de piles). */
  modifiers(): StatModifier[] {
    const out: StatModifier[] = [...this.baseModifiers];
    for (const key of EQUIPMENT_SLOTS) {
      const id = this.equipment[key];
      if (id) out.push(...this.db.item(id).modifiers);
    }
    for (const v of this.vices) out.push(...this.db.vice(v).modifiers);
    if (this.level > 1 && "growth" in this.data) {
      for (const [stat, value] of Object.entries(this.data.growth) as [StatKey, number][]) {
        out.push({ stat, type: "flat", value: value * (this.level - 1) });
      }
    }
    for (const s of this.combat.statuses) {
      for (const m of this.db.status(s.dataId).modifiers ?? []) out.push({ ...m, value: m.value * s.stacks });
    }
    return out;
  }

  getStat(stat: StatKey): number {
    return computeStat(this.data.baseStats, stat, this.modifiers());
  }

  /** Équipe un objet ; renvoie l'id de l'objet qu'il remplace (ou null). */
  equip(item: ItemData, slotKey: EquipmentSlotKey): ItemId | null {
    if (!canEquip(item, slotKey)) throw new Error(`"${item.id}" ne peut pas aller dans "${slotKey}"`);
    const previous = this.equipment[slotKey];
    this.equipment[slotKey] = item.id;
    this.clampResources();
    return previous;
  }

  /** Retire l'objet d'un emplacement ; renvoie son id (ou null si vide). */
  unequip(slotKey: EquipmentSlotKey): ItemId | null {
    const previous = this.equipment[slotKey];
    this.equipment[slotKey] = null;
    this.clampResources();
    return previous;
  }

  /** PV et mana ne dépassent jamais leur maximum (utile quand un bonus disparaît). */
  clampResources(): void {
    this.combat.hp = Math.min(this.combat.hp, this.getStat("maxHp"));
    this.combat.mana = Math.min(this.combat.mana, this.getStat("maxMana"));
  }
}
