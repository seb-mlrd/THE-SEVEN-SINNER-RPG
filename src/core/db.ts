// Charge, indexe et valide le contenu JSON.
import type {
  EncounterData, Effect, HeroData, HeroNamePools, ItemData, MilestoneData, MonsterData, Position, RulesData, SinData, SkillData, StatusEffectData, TemptationData, ViceData,
} from "./types";
import encountersJson from "../data/encounters.json";
import itemsJson from "../data/items.json";
import milestonesJson from "../data/milestones.json";
import statusesJson from "../data/statuses.json";
import skillsJson from "../data/skills.json";
import heroesJson from "../data/heroes.json";
import monstersJson from "../data/monsters.json";
import sinsJson from "../data/sins.json";
import rulesJson from "../data/rules.json";
import temptationsJson from "../data/temptations.json";
import vicesJson from "../data/vices.json";

export interface RawData {
  items: ItemData[];
  statuses: StatusEffectData[];
  skills: SkillData[];
  heroes: HeroData[];
  heroNames: HeroNamePools;
  monsters: MonsterData[];
  sins: SinData[];
  temptations: TemptationData[];
  vices: ViceData[];
  milestones: MilestoneData[];
  encounters: EncounterData[];
  rules: RulesData;
}

export class Db {
  readonly items: ReadonlyMap<string, ItemData>;
  readonly statuses: ReadonlyMap<string, StatusEffectData>;
  readonly skills: ReadonlyMap<string, SkillData>;
  readonly heroes: ReadonlyMap<string, HeroData>;
  readonly heroNames: HeroNamePools;
  readonly monsters: ReadonlyMap<string, MonsterData>;
  readonly sins: readonly SinData[];
  readonly temptations: ReadonlyMap<string, TemptationData>;
  readonly vices: ReadonlyMap<string, ViceData>;
  readonly milestones: readonly MilestoneData[];
  readonly encounters: readonly EncounterData[];
  readonly rules: RulesData;

  constructor(raw: RawData) {
    const errors = validateData(raw);
    if (errors.length > 0) throw new Error(`Données invalides :\n- ${errors.join("\n- ")}`);
    this.items = indexById(raw.items);
    this.statuses = indexById(raw.statuses);
    this.skills = indexById(raw.skills);
    this.heroes = indexById(raw.heroes);
    this.heroNames = raw.heroNames;
    this.monsters = indexById(raw.monsters);
    this.sins = raw.sins;
    this.temptations = indexById(raw.temptations);
    this.vices = indexById(raw.vices);
    this.milestones = raw.milestones;
    this.encounters = raw.encounters;
    this.rules = raw.rules;
  }

  item(id: string): ItemData { return get(this.items, id, "objet"); }
  status(id: string): StatusEffectData { return get(this.statuses, id, "statut"); }
  skill(id: string): SkillData { return get(this.skills, id, "compétence"); }
  hero(id: string): HeroData { return get(this.heroes, id, "héros"); }
  monster(id: string): MonsterData { return get(this.monsters, id, "monstre"); }
  temptation(id: string): TemptationData { return get(this.temptations, id, "tentation"); }
  vice(id: string): ViceData { return get(this.vices, id, "vice"); }
}

function indexById<T extends { id: string }>(list: T[]): Map<string, T> {
  return new Map(list.map((e) => [e.id, e]));
}

function get<T>(map: ReadonlyMap<string, T>, id: string, label: string): T {
  const v = map.get(id);
  if (!v) throw new Error(`${label} inconnu : "${id}"`);
  return v;
}

/** Validation minimale : ids en double, références vers des ids inexistants, valeurs hors bornes. */
export function validateData(raw: RawData): string[] {
  const errors: string[] = [];
  const collections: [string, { id: string }[]][] = [
    ["items", raw.items], ["statuses", raw.statuses], ["skills", raw.skills],
    ["heroes", raw.heroes], ["monsters", raw.monsters], ["sins", raw.sins],
    ["temptations", raw.temptations], ["vices", raw.vices], ["milestones", raw.milestones], ["encounters", raw.encounters],
  ];
  for (const [name, list] of collections) {
    const seen = new Set<string>();
    for (const e of list) {
      if (seen.has(e.id)) errors.push(`${name} : id en double "${e.id}"`);
      seen.add(e.id);
    }
  }

  const ids = (list: { id: string }[]) => new Set(list.map((e) => e.id));
  const itemIds = ids(raw.items), statusIds = ids(raw.statuses), skillIds = ids(raw.skills);
  const heroIds = ids(raw.heroes), monsterIds = ids(raw.monsters);

  const checkEffects = (where: string, effects: Effect[] | undefined): void => {
    for (const e of effects ?? []) {
      if (e.type === "devourItem") checkEffects(where, e.onDevour);
      if (e.type === "mimic") checkEffects(where, e.otherwise);
      if (e.type === "applyStatus" && !statusIds.has(e.statusId)) errors.push(`${where} : statut inconnu "${e.statusId}"`);
      if (e.type === "summon" && !raw.monsters.some((m) => m.id === e.monsterId)) errors.push(`${where} : monstre appelé inconnu "${e.monsterId}"`);
    }
  };
  const checkRef = (where: string, set: Set<string>, id: string, label: string) => {
    if (!set.has(id)) errors.push(`${where} : ${label} inconnu "${id}"`);
  };

  for (const item of raw.items) {
    if (item.maxStack < 1) errors.push(`objet ${item.id} : maxStack doit être ≥ 1`);
    if (item.slot && item.maxStack !== 1) errors.push(`objet ${item.id} : un équipement doit avoir maxStack = 1`);
    checkEffects(`objet ${item.id}`, item.onUse);
    checkEffects(`objet ${item.id}`, item.onCombatStart);
    if (item.onCombatStart && !item.slot) errors.push(`objet ${item.id} : onCombatStart demande un équipement`);
  }
  for (const skill of raw.skills) checkEffects(`compétence ${skill.id}`, skill.effects);
  for (const status of raw.statuses) {
    checkEffects(`statut ${status.id}`, status.onPass);
    checkEffects(`statut ${status.id}`, status.healSiphon?.onSiphon);
    checkEffects(`statut ${status.id}`, status.riposte?.effects);
    checkEffects(`statut ${status.id}`, status.onDamaged);
    if (status.riposte?.against && !statusIds.has(status.riposte.against)) errors.push(`statut ${status.id} : riposte contre un statut inconnu "${status.riposte.against}"`);
    if (status.healSiphon && (status.healSiphon.percent <= 0 || status.healSiphon.percent > 100)) errors.push(`statut ${status.id} : healSiphon.percent hors de ]0, 100]`);
  }
  for (const hero of raw.heroes) {
    for (const s of hero.skills) checkRef(`héros ${hero.id}`, skillIds, s, "compétence");
    if (hero.firstNames.length === 0) errors.push(`héros ${hero.id} : réserve de prénoms vide`);
    // Une amélioration remplace une compétence de départ ou une compétence apportée par une autre amélioration.
    const reachable = new Set([...hero.skills, ...hero.upgrades.map((u) => u.skill)]);
    for (const u of hero.upgrades) {
      checkRef(`héros ${hero.id}`, skillIds, u.skill, "compétence");
      if (hero.skills.includes(u.skill)) errors.push(`héros ${hero.id} : l'amélioration "${u.skill}" est déjà une compétence de départ`);
      if (u.replaces && !reachable.has(u.replaces)) errors.push(`héros ${hero.id} : "${u.skill}" remplace une compétence inconnue de la classe "${u.replaces}"`);
    }
  }
  const { surnames, nobleChance } = raw.heroNames;
  if (surnames.common.length === 0 || surnames.noble.length === 0) errors.push("heroes.json : réserve de noms de famille vide");
  if (nobleChance < 0 || nobleChance > 1) errors.push("heroes.json : nobleChance doit être entre 0 et 1");
  for (const m of raw.monsters) {
    for (const s of m.skills) checkRef(`monstre ${m.id}`, skillIds, s, "compétence");
    for (const l of m.loot ?? []) checkRef(`monstre ${m.id}`, itemIds, l.itemId, "objet");
    checkEffects(`monstre ${m.id}`, m.onTurnStart);
    checkEffects(`monstre ${m.id}`, m.onHpBelow?.effects);
    checkEffects(`monstre ${m.id}`, m.onCombatStart?.effects);
    checkEffects(`monstre ${m.id}`, m.onRoundStart?.effects);
    if (m.onHpBelow && (m.onHpBelow.percent <= 0 || m.onHpBelow.percent >= 100)) errors.push(`monstre ${m.id} : onHpBelow.percent hors de ]0, 100[`);
    if (m.sin && !raw.sins.some((sin) => sin.id === m.sin)) errors.push(`monstre ${m.id} : péché inconnu "${m.sin}"`);
    if (m.positions.length === 0 || m.positions.some((p) => p < 1 || p > 4)) errors.push(`monstre ${m.id} : positions invalides`);
  }
  const sinIds = ids(raw.sins);
  for (const v of raw.vices) checkRef(`vice ${v.id}`, sinIds, v.sin, "péché");
  for (const tp of raw.temptations) {
    const where = `tentation ${tp.id}`;
    checkRef(where, sinIds, tp.sin, "péché");
    if (tp.choices.length === 0) errors.push(`${where} : aucun choix`);
    for (const c of tp.choices) {
      if (c.risk && (c.risk.chance <= 0 || c.risk.chance > 1)) errors.push(`${where} : chance de risque hors de ]0, 1]`);
      for (const e of [...c.outcome.effects, ...(c.risk?.effects ?? [])]) {
        if (e.type === "item") checkRef(where, itemIds, e.itemId, "objet");
        if (e.type === "loot") for (const id of e.pool ?? []) checkRef(where, itemIds, id, "objet");
        if (e.type === "combat") for (const id of e.enemyIds) checkRef(where, monsterIds, id, "monstre");
        if (e.type === "combat" && (e.enemyIds.length === 0 || e.enemyIds.length > 4)) errors.push(`${where} : un combat compte 1 à 4 ennemis`);
      }
    }
  }
  for (const enc of raw.encounters) {
    const where = `rencontre ${enc.id}`;
    checkRef(where, sinIds, enc.sin, "péché");
    const group = enc.enemyIds.map((id) => raw.monsters.find((m) => m.id === id));
    if (group.some((m) => !m)) errors.push(`${where} : monstre inconnu`);
    else if (enc.enemyIds.length === 0 || enc.enemyIds.length > raw.rules.threat.maxEnemies) errors.push(`${where} : 1 à ${raw.rules.threat.maxEnemies} ennemis`);
    else if (!group.every((m, i) => m!.tier === "normal" && m!.positions.includes((i + 1) as Position))) errors.push(`${where} : un monstre n'est pas à une de ses positions`);
  }
  for (const m of raw.milestones) {
    if (!Number.isInteger(m.condition.count) || m.condition.count < 1) errors.push(`jalon ${m.id} : count doit être un entier ≥ 1`);
  }
  const { xpForLevel, maxLevel, maxActiveSkills } = raw.rules.progression;
  if (xpForLevel.length < maxLevel - 1) errors.push("rules.progression : xpForLevel doit couvrir les niveaux 2 à maxLevel");
  if (xpForLevel.some((x, i) => i > 0 && x <= xpForLevel[i - 1])) errors.push("rules.progression : xpForLevel doit être croissant");
  for (const hero of raw.heroes) if (hero.skills.length > maxActiveSkills) errors.push(`héros ${hero.id} : plus de ${maxActiveSkills} compétences de départ`);
  for (const sin of raw.sins) if (sin.bossId) checkRef(`péché ${sin.id}`, monsterIds, sin.bossId, "boss");
  for (const h of raw.rules.start.heroes) checkRef("rules.start", heroIds, h, "héros");
  for (const s of [...raw.rules.start.hallChest, ...raw.rules.start.runInventory]) checkRef("rules.start", itemIds, s.itemId, "objet");
  for (const id of raw.rules.shop.consumables) {
    checkRef("rules.shop", itemIds, id, "objet");
    if (!raw.items.find((i) => i.id === id)?.price) errors.push(`rules.shop : l'objet "${id}" n'a pas de prix`);
  }
  for (const id of raw.rules.shop.baseEquipment) {
    checkRef("rules.shop", itemIds, id, "objet");
    const item = raw.items.find((i) => i.id === id);
    if (item && (!item.slot || !item.price)) errors.push(`rules.shop : "${id}" doit être un équipement avec un prix`);
  }
  for (const item of raw.items) {
    if (item.minDungeon === undefined) continue;
    if (!item.slot || !item.price) errors.push(`objet ${item.id} : minDungeon demande un équipement avec un prix`);
    if (!Number.isInteger(item.minDungeon) || item.minDungeon < 1) errors.push(`objet ${item.id} : minDungeon doit être un entier ≥ 1`);
  }
  return errors;
}

export const defaultRawData: RawData = {
  items: itemsJson as unknown as ItemData[],
  statuses: statusesJson as unknown as StatusEffectData[],
  skills: skillsJson as unknown as SkillData[],
  heroes: heroesJson.heroes as unknown as HeroData[],
  heroNames: { surnames: heroesJson.surnames, nobleChance: heroesJson.nobleChance },
  monsters: monstersJson as unknown as MonsterData[],
  sins: sinsJson as unknown as SinData[],
  temptations: temptationsJson as unknown as TemptationData[],
  vices: vicesJson as unknown as ViceData[],
  milestones: milestonesJson as unknown as MilestoneData[],
  encounters: encountersJson as unknown as EncounterData[],
  rules: rulesJson as unknown as RulesData,
};

let cached: Db | null = null;
/** Base de données du jeu, construite (et validée) une seule fois. */
export function getDb(): Db {
  return (cached ??= new Db(defaultRawData));
}
