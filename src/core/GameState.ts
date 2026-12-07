// État de partie (données pures, sérialisables, ids uniquement) et actions du hall.
import { Character, canEquip, emptyEquipment } from "./Character";
import type { Db } from "./db";
import { Inventory, emptySlots, type Slot } from "./Inventory";
import { nameForNewHero } from "./names";
import { activeSkills, heroLevel } from "./progression";
import { addStack, takeStack } from "./stacks";
import { STAT_KEYS } from "./stats";
import type { Equipment, EquipmentSlotKey, ItemId, ItemStack, StatKey } from "./types";

export const MAX_PARTY = 4;

export interface HeroInstance {
  uid: string;
  heroId: string;
  firstName: string;            // seul en combat, dans la barre d'ordre des tours et le journal
  lastName: string;             // nom complet (« prénom nom ») au hall, au recrutement
  equipment: Equipment;
  corruption?: number;          // jauge de Corruption (DESIGN.md § 11), 0 si absente
  vices?: string[];             // ids de vices.json, permanents
  xp?: number;                  // expérience cumulée (DESIGN.md § 5) ; le niveau s'en déduit
  upgrades?: string[];          // améliorations choisies, dans l'ordre (compétences de heroes.json)
  pendingUpgrades?: number;     // niveaux gagnés dont l'amélioration n'est pas encore choisie
  activeSkills?: string[];      // compétences emportées en combat (4 au plus) ; absent = les premières connues
}

export interface RunHeroState {
  hp: number;   // 0 = hors combat jusqu'à la fin du run
  mana: number;
}

export interface RunState {
  seed: number;
  dungeon: number;
  currentNodeId: string | null; // null = le run vient de commencer (seule la salle de départ est accessible)
  introSeen?: boolean;          // l'écran d'entrée du donjon a été montré
  visited: string[];
  heroes: Record<string, RunHeroState>;
  gold: number;                 // or gagné pendant le run, ajouté au hall à la fin du donjon
}

export interface GameState {
  seed: number;
  nextUid: number;
  heroes: HeroInstance[];       // héros possédés
  party: string[];              // uids de l'équipe active, index 0 = position 1
  hallChest: ItemStack[];       // coffre du hall, sans limite
  runInventory: Slot[];         // 8 cases emportées dans le donjon
  gold: number;
  dungeon: number;              // numéro du donjon en cours ou du prochain
  defeatedSins: string[];
  runsStarted: number;
  hallIntroSeen?: boolean;      // le texte d'accueil et l'aide du hall ont été refermés
  shop?: { visit: number; bought: ItemId[] }; // équipements achetés à la boutique pendant ce passage au hall
  indulgencesBought?: number;   // indulgences achetées au Colporteur depuis le début : leur prix monte
  records?: { dungeonsCleared: number; flawlessDungeons: number; defeats: number }; // pour les jalons
  milestones?: string[];        // jalons atteints (milestones.json) : leurs bonus de hall sont permanents
  bestiary?: string[];          // monstres déjà affrontés : seuls eux figurent au bestiaire
  run: RunState | null;
}

export function newGame(db: Db, seed: number): GameState {
  const start = db.rules.start;
  const state: GameState = {
    seed: seed >>> 0, nextUid: 1, heroes: [], party: [], hallChest: [], runInventory: emptySlots(),
    gold: start.gold, dungeon: 1, defeatedSins: [], runsStarted: 0, run: null,
  };
  for (const id of start.heroes) addHero(db, state, id);
  for (const s of start.hallChest) addStack(state.hallChest, s.itemId, s.qty);
  const inv = new Inventory(state.runInventory);
  for (const s of start.runInventory) inv.add(db.item(s.itemId), s.qty);
  return state;
}

/** Ajoute un héros possédé ; il rejoint l'équipe s'il reste une place. */
export function addHero(db: Db, state: GameState, heroId: string): HeroInstance {
  db.hero(heroId);
  const uid = `hero_${state.nextUid++}`;
  const hero: HeroInstance = { uid, heroId, ...nameForNewHero(db, state, heroId, uid), equipment: emptyEquipment() };
  state.heroes.push(hero);
  if (state.party.length < MAX_PARTY) state.party.push(hero.uid);
  return hero;
}

export function findHero(state: GameState, uid: string): HeroInstance {
  const h = state.heroes.find((x) => x.uid === uid);
  if (!h) throw new Error(`Héros inconnu : ${uid}`);
  return h;
}

/** Personnage jouable ; son équipement est partagé avec l'état (équiper le personnage modifie l'état). */
export function heroCharacter(db: Db, state: GameState, uid: string): Character {
  const h = findHero(state, uid);
  const run = state.run?.heroes[uid];
  return new Character(db, { ...heroTraits(db, h), uid, side: "hero", data: db.hero(h.heroId), name: h.firstName, equipment: h.equipment, combat: run ? { hp: run.hp, mana: run.mana } : undefined });
}

/** Ce que la progression ajoute au personnage : vices, niveau, compétences actives. */
function heroTraits(db: Db, h: HeroInstance): { vices: readonly string[]; level: number; skills: readonly string[] } {
  return { vices: h.vices ?? [], level: heroLevel(db, h), skills: activeSkills(db, h) };
}

export function runInventory(state: GameState): Inventory {
  return new Inventory(state.runInventory);
}

// ─── Équipement depuis le coffre ────────────────────────────────
/** Équipe un objet du coffre ; l'objet remplacé retourne au coffre. */
export function equipFromChest(db: Db, state: GameState, heroUid: string, itemId: ItemId, slot: EquipmentSlotKey): boolean {
  const item = db.item(itemId);
  if (!canEquip(item, slot) || !takeStack(state.hallChest, itemId, 1)) return false;
  const previous = heroCharacter(db, state, heroUid).equip(item, slot);
  if (previous) addStack(state.hallChest, previous, 1);
  return true;
}

export function unequipToChest(db: Db, state: GameState, heroUid: string, slot: EquipmentSlotKey): boolean {
  const previous = heroCharacter(db, state, heroUid).unequip(slot);
  if (previous) addStack(state.hallChest, previous, 1);
  return previous !== null;
}

/** Premier emplacement compatible (le libre en priorité) pour un objet d'équipement. */
export function defaultSlotFor(db: Db, hero: HeroInstance, itemId: ItemId): EquipmentSlotKey | null {
  const item = db.item(itemId);
  if (!item.slot) return null;
  if (item.slot !== "arm") return item.slot;
  return hero.equipment.arm1 === null ? "arm1" : hero.equipment.arm2 === null ? "arm2" : "arm1";
}

/** Une stat qui change si le héros équipe l'objet. */
export interface StatChange {
  stat: StatKey;
  before: number;
  after: number;
}

/**
 * Aperçu d'équipement : dans quel emplacement l'objet irait, ce qu'il remplacerait et les stats qui changeraient.
 * Ne modifie pas l'état. null si l'objet ne s'équipe pas.
 */
export function equipPreview(db: Db, state: GameState, heroUid: string, itemId: ItemId): { slot: EquipmentSlotKey; replaced: ItemId | null; changes: StatChange[] } | null {
  const hero = findHero(state, heroUid);
  const slot = defaultSlotFor(db, hero, itemId);
  if (!slot) return null;
  const data = db.hero(hero.heroId);
  const now = new Character(db, { ...heroTraits(db, hero), uid: heroUid, side: "hero", data, equipment: hero.equipment });
  const then = new Character(db, { ...heroTraits(db, hero), uid: heroUid, side: "hero", data, equipment: { ...hero.equipment, [slot]: itemId } });
  const changes = STAT_KEYS
    .map((stat) => ({ stat, before: now.getStat(stat), after: then.getStat(stat) }))
    .filter((c) => c.before !== c.after);
  return { slot, replaced: hero.equipment[slot], changes };
}

// ─── Coffre ↔ inventaire de run ─────────────────────────────────
/** Déplace des objets du coffre vers l'inventaire de run ; renvoie la quantité effectivement rangée. */
export function moveChestToRun(db: Db, state: GameState, itemId: ItemId, qty = 1): number {
  const inChest = state.hallChest.find((s) => s.itemId === itemId)?.qty ?? 0;
  const n = Math.min(qty, inChest);
  if (n === 0) return 0;
  const leftover = runInventory(state).add(db.item(itemId), n);
  takeStack(state.hallChest, itemId, n - leftover);
  return n - leftover;
}

export function moveRunToChest(state: GameState, slot: number): boolean {
  const taken = runInventory(state).remove(slot);
  if (!taken) return false;
  addStack(state.hallChest, taken.itemId, taken.qty);
  return true;
}

// ─── Écrans vus une seule fois ──────────────────────────────────
export function markHallIntroSeen(state: GameState): void {
  state.hallIntroSeen = true;
}

export function markDungeonIntroSeen(state: GameState): void {
  if (state.run) state.run.introSeen = true;
}

// ─── Équipe ─────────────────────────────────────────────────────
export function swapPartyPositions(state: GameState, a: number, b: number): boolean {
  if (a < 0 || b < 0 || a >= state.party.length || b >= state.party.length) return false;
  [state.party[a], state.party[b]] = [state.party[b], state.party[a]];
  return true;
}

/** Ajoute ou retire un héros possédé de l'équipe (au moins 1 héros, 4 au maximum). */
export function togglePartyMember(state: GameState, uid: string): boolean {
  findHero(state, uid);
  const i = state.party.indexOf(uid);
  if (i >= 0) {
    if (state.party.length <= 1) return false;
    state.party.splice(i, 1);
    return true;
  }
  if (state.party.length >= MAX_PARTY) return false;
  state.party.push(uid);
  return true;
}
