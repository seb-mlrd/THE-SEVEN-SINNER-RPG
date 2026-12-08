// core/types.ts

// ─── Identifiants ────────────────────────────────────────────────
// De simples alias pour la lisibilité : on sait ce que l'id référence.
export type ItemId = string;
export type StatusId = string;
export type SkillId = string;

export type DamageType = "physical" | "magic";

// ─── Stats ───────────────────────────────────────────────────────
export interface Stats {
  maxHp: number;
  maxMana: number;
  ad: number;         // Attack Damage
  ap: number;         // Ability Power
  defense: number;    // réduit les dégâts physiques
  magicRes: number;   // réduit les dégâts magiques
  speed: number;
  // après le MVP :
  // critChance: number; critDamage: number;
  // accuracy: number; dodge: number;
}

export type StatKey = keyof Stats;

/** Ordre d'application : base + tous les "flat", puis × (1 + somme des "percent" / 100). */
export interface StatModifier {
  stat: StatKey;
  type: "flat" | "percent";
  value: number;      // percent : 20 = +20 %
}

// ─── Équipement ──────────────────────────────────────────────────
/** Type d'objet équipable (ce qui est écrit dans items.json). */
export type EquipSlot = "helmet" | "chest" | "arm" | "legs" | "weapon" | "shield";

/** Emplacement réel sur le personnage : deux emplacements pour les bras. */
export type EquipmentSlotKey = "helmet" | "chest" | "arm1" | "arm2" | "legs" | "weapon" | "shield";

export type Equipment = Record<EquipmentSlotKey, ItemId | null>;

// ─── Effets (partagés par les objets, les compétences et les boss) ─
export type Effect =
  | { type: "damage"; damageType: DamageType; scaling: StatKey; ratio: number } // ex. 120 % de l'AD
  | { type: "heal"; scaling?: StatKey; ratio?: number; flat?: number }
  | { type: "restoreMana"; flat: number }
  // power du statut = flat + stat(scaling) × ratio du lanceur, calculée à la pose ; chance : 0 à 1
  | { type: "applyStatus"; statusId: StatusId; turns: number; chance?: number; scaling?: StatKey; ratio?: number; flat?: number }
  | { type: "cleanse" }                                                          // retire les statuts néfastes
  | { type: "stealItem" }                                                        // vole 1 objet convoité du sac (le plus cher), rendu à la mort du voleur
  | { type: "devourItem"; onDevour?: Effect[] }                                  // avale le consommable le plus cher du sac (perdu) ; onDevour s'applique au dévoreur
  | { type: "summon"; monsterId: string; count: number }                         // appelle des monstres à l'arrière de la ligne (4 unités au plus)
  | { type: "copyBuffs" }                                                        // le lanceur prend les statuts bénéfiques de la cible qu'il n'a pas déjà (le Miroir)
  // rejoue sur la cible la dernière compétence qu'un adversaire a lancée sur le lanceur (le Miroir) ; `otherwise` si aucune
  | { type: "mimic"; otherwise?: Effect[] }
  // Déplacements (DESIGN.md § 7) : push recule la cible de `distance` positions, pull l'avance ; chance : 0 à 1
  | { type: "push"; distance: number; chance?: number }
  | { type: "pull"; distance: number; chance?: number }
  // Corruption (DESIGN.md § 11) donnée à un héros ciblé ; elle s'ajoute à sa jauge à la fin du combat
  | { type: "corrupt"; amount: number };

// ─── Objets ──────────────────────────────────────────────────────
export interface ItemData {
  id: ItemId;
  name: string;
  icon: string;
  slot?: EquipSlot;          // absent = objet d'inventaire (potion, torche...)
  maxStack: number;          // 1 pour un équipement, 3 pour une potion, par exemple
  modifiers: StatModifier[]; // bonus quand l'objet est équipé
  onUse?: Effect[];          // pour les consommables : ce que fait l'objet quand on l'utilise
  lootWeight?: number;       // poids dans les coffres ; absent ou 0 = jamais tiré
  flavor?: string;           // ligne d'ambiance sous les stats, dans l'infobulle
  price?: number;            // prix à la boutique du hall (achat, et revente à sellRatio) ; absent = ni vendu ni rachetable
  minDungeon?: number;       // équipement : le Colporteur peut le proposer à partir de ce donjon (en plus du set de base)
  onCombatStart?: Effect[];  // équipement : appliqué à son porteur au début de chaque combat (objets maudits : `corrupt`)
}

/** Une pile d'objets (case d'inventaire, coffre, objets volés). */
export interface ItemStack {
  itemId: ItemId;
  qty: number;
}

// ─── Effets de statut ────────────────────────────────────────────
export type StatusKind = "dot" | "hot" | "modifier" | "stun" | "taunt" | "mark" | "charm"; // taunt : les ennemis doivent cibler ce personnage ; mark : ils le visent en priorité ; charm : il se bat pour l'autre camp

export interface StatusEffectData {   // la définition, dans statuses.json
  id: StatusId;              // "poison", "saignement", "rage"...
  name: string;
  kind: StatusKind;
  damageType?: DamageType;   // pour "dot"
  modifiers?: StatModifier[];// pour "modifier"
  stackable: boolean;
  maxStacks?: number;
  harmful: boolean;          // true = retiré par "cleanse"
  permanent?: boolean;       // ne s'écoule pas et ne se retire pas (règle de boss) ; dure tout le combat
  onPass?: Effect[];         // appliqués à son porteur quand il passe son tour (Torpeur : l'Éveil)
  // Une part des soins reçus par le porteur va à celui qui a posé le statut, qui reçoit aussi onSiphon (l'Insatiable)
  healSiphon?: { percent: number; onSiphon?: Effect[] };
  // Quand le porteur subit des dégâts d'un adversaire (portant `against`, s'il est donné), ces effets frappent l'attaquant (le Couronné)
  riposte?: { effects: Effect[]; against?: StatusId };
  onDamaged?: Effect[];      // appliqués à son porteur chaque fois qu'un coup le touche (pas les dégâts sur la durée) : le Furieux s'enrage
  description?: string;      // explication affichée au survol de l'unité qui le porte
}

export interface StatusEffect {       // l'instance, posée sur un personnage
  dataId: StatusId;          // renvoie à StatusEffectData
  turnsLeft: number;
  stacks: number;
  power: number;             // valeur calculée au moment où l'effet est posé (ex. 30 % de l'AP du lanceur)
  sourceId: string;          // qui l'a lancé
}

// ─── Compétences ─────────────────────────────────────────────────
export type Position = 1 | 2 | 3 | 4;   // 1 = devant, 4 = derrière

export interface SkillData {
  id: SkillId;
  name: string;
  description: string;       // texte d'ambiance affiché dans l'infobulle
  icon: string;
  manaCost: number;
  usableFrom: Position[];    // depuis quelles positions le lanceur peut l'utiliser
  targets: {
    side: "enemy" | "ally" | "self";
    positions: Position[];   // positions ciblables
    aoe: boolean;            // true = touche toutes les positions listées
  };
  effects: Effect[];
}

// ─── Personnages et monstres ─────────────────────────────────────
export type Role = "tank" | "dps" | "healer" | "mage";

export interface HeroData {    // la classe de héros, dans heroes.json
  id: string;
  name: string;              // nom de la classe : « Gardien »
  title: string;             // surnom de la classe : « le Rempart »
  role: Role;
  firstName: string;         // nom du héros de départ de la classe (ou de sa première recrue)
  lastName: string;          // « de Valcendre » pour un noble, « Maudrac » pour un roturier
  description: string;       // biographie de ce héros, affichée dans sa fiche
  firstNames: string[];      // réserve de prénoms pour les recrues suivantes
  sprite: string;
  baseStats: Stats;
  skills: SkillId[];
  growth: Partial<Stats>;    // gain fixe à chaque niveau au-delà du premier (DESIGN.md § 5)
  upgrades: SkillUpgrade[];  // réserve d'améliorations proposées aux passages de niveau
}

/** Amélioration de classe : une nouvelle compétence, ou la version améliorée d'une compétence connue (`replaces`). */
export interface SkillUpgrade {
  skill: SkillId;
  replaces?: SkillId;
  minLevel?: number;         // proposée à partir de ce niveau
}

export interface MonsterData { // dans monsters.json
  id: string;
  name: string;
  description?: string;      // texte d'ambiance affiché au survol en combat
  sprite: string;
  baseStats: Stats;
  skills: SkillId[];
  loot?: { itemId: ItemId; chance: number }[];
  tier: "normal" | "boss";
  sin?: string;              // péché dont il porte le thème ; ses donjons ne tirent que ses monstres
  positions: Position[];     // positions où il se bat : placement dans les rencontres
  threatCost: number;        // coût dans le budget de menace d'un combat
  gold?: { min: number; max: number };
  onTurnStart?: Effect[];    // effets appliqués au début de chacun de ses tours (mécaniques de boss)
  onHpBelow?: { percent: number; effects: Effect[] }; // une seule fois, quand ses PV passent sous ce % (sur lui-même)
  onCombatStart?: TriggeredEffects; // au début du combat (règle de boss : la Torpeur ralentit les héros)
  onRoundStart?: TriggeredEffects;  // au début de chaque round, avant les intentions (le Couronné marque le héros qui a fait le plus de dégâts)
  immovable?: boolean;       // ne peut être ni poussé ni tiré (boss)
}

/** Qui une règle de monstre vise : lui-même, ses alliés, ses adversaires, ou l'adversaire qui a fait le plus de dégâts au round précédent. */
export type RuleTarget = "self" | "allies" | "foes" | "topDamageFoe";

/** Effets d'une règle de monstre, appliqués à un moment donné du combat. */
export interface TriggeredEffects {
  target: RuleTarget;
  effects: Effect[];
}

/** Rencontre composée à la main, dans encounters.json ; son coût est la somme des threatCost de ses monstres. */
export interface EncounterData {
  id: string;
  sin: string;
  enemyIds: string[];        // dans l'ordre des positions (index 0 = position 1)
}

/** Noms de famille des recrues, dans heroes.json, communs à toutes les classes. */
export interface HeroNamePools {
  surnames: { common: string[]; noble: string[] };
  nobleChance: number;       // 0 à 1 : part des recrues qui reçoivent un nom noble (« de + lieu »)
}

// État de combat, séparé des stats
export interface CombatState {
  hp: number;
  mana: number;
  statuses: StatusEffect[];
  stolenItems: ItemStack[];  // objets volés pendant le combat, rendus à sa mort
  corruption: number;        // Corruption reçue pendant le combat, ajoutée à la jauge du héros à la fin
  lastSkillTaken?: SkillId;  // dernière compétence d'un adversaire qui l'a visé (le Miroir la rejoue)
}

// ─── Péchés ──────────────────────────────────────────────────────
export interface SinData {     // dans sins.json, dans l'ordre des donjons boss
  id: string;
  name: string;
  color: string;             // couleur dominante, ex. "#c9a227"
  bossId?: string;           // absent = boss pas encore conçu
}

// ─── Donjon ──────────────────────────────────────────────────────
export type RoomType = "monsters" | "loot" | "heal" | "companion" | "temptation" | "elite" | "boss";

// ─── Tentations et vices (DESIGN.md § 4 et § 11) ─────────────────
/**
 * Effet d'une tentation, appliqué hors combat à l'état du run.
 * `target` : "chosen" = le héros choisi par le joueur, "party" = tous les héros encore debout.
 */
export type RunEffect =
  | { type: "gold"; amount: number }
  | { type: "corruption"; amount: number; target: "chosen" | "party" }
  | { type: "hpPercent"; percent: number; target: "chosen" | "party" } // % des PV max ; une perte laisse au moins 1 PV
  | { type: "loot"; count: number; equipment?: boolean; pool?: ItemId[] } // objets tirés comme dans un coffre, ou au hasard dans `pool`
  | { type: "item"; itemId: ItemId; qty?: number }
  | { type: "combat"; enemyIds: string[] };                             // combat imprévu dans la salle

export interface TemptationOutcome {
  text: string;              // ce qui arrive, affiché après le choix
  effects: RunEffect[];
}

export interface TemptationChoice {
  label: string;
  outcome: TemptationOutcome;
  risk?: TemptationOutcome & { chance: number }; // remplace `outcome` avec cette chance (0 à 1)
}

/** Dans temptations.json. Le jeu ajoute toujours le choix « Passer son chemin ». */
export interface TemptationData {
  id: string;
  sin: string;               // n'apparaît que dans les donjons de ce péché
  title: string;
  text: string;
  choices: TemptationChoice[];
}

// ─── Jalons (méta-progression, DESIGN.md § 3) ────────────────────
export type MilestoneCondition =
  | { type: "dungeonsCleared"; count: number }
  | { type: "flawlessDungeons"; count: number } // donjons finis sans héros à terre
  | { type: "defeats"; count: number }
  | { type: "sinsDefeated"; count: number };

/** Amélioration permanente du hall ; les bonus de même type s'additionnent. */
export type HallBonus =
  | { type: "shopOffers"; amount: number }        // équipements en plus chez le Colporteur
  | { type: "defeatGoldKept"; percent: number }   // points de % d'or du run conservés en plus à la défaite
  | { type: "xpPercent"; percent: number };       // expérience gagnée en plus

/** Dans milestones.json. */
export interface MilestoneData {
  id: string;
  name: string;
  description: string;
  condition: MilestoneCondition;
  reward: HallBonus;
}

/** Vice permanent gagné quand la Corruption atteint le seuil ; dans vices.json. */
export interface ViceData {
  id: string;
  name: string;
  sin: string;
  description: string;
  modifiers: StatModifier[];
}

/** Réglages chiffrés du jeu, dans rules.json. */
export interface RulesData {
  manaRegenPerTurn: number;
  dungeonsPerSin: number;
  map: {
    floors: number;
    roomsPerFloor: { min: number; max: number };
    extraEdgeChance: number;  // chance qu'une salle reliée à 1 salle le soit à une 2e
    roomWeights: Record<"monsters" | "loot" | "heal" | "companion" | "temptation", number>;
  };
  threat: {
    base: number;
    perDungeon: number;
    perFloor: number;
    eliteMultiplier: number;
    maxEnemies: number;
    monsterStatsPerDungeon: number; // % de PV max, AD et AP en plus pour les monstres, par donjon au-delà du premier
    monsterStatsBySin?: number[];   // remplace ce % pour les donjons de chaque péché (dans l'ordre de sins.json) ; manquant = monsterStatsPerDungeon
    handmadeChance: number;   // chance (0 à 1) de tirer une rencontre composée à la main, si l'une tient dans le budget
  };
  healRoomPercent: number;
  progression: {
    maxLevel: number;
    xpForLevel: number[];     // expérience cumulée pour atteindre le niveau 2, 3… (index 0 = niveau 2)
    xp: { cleared: number; standingBonus: number; defeat: number }; // par héros de l'équipe, à la fin d'un donjon
    upgradeChoices: number;   // améliorations proposées à chaque niveau
    maxActiveSkills: number;
  };
  defeat: { goldKept: number }; // part de l'or du run rapportée au hall à la défaite (0 à 1)
  corruption: {
    max: number;              // seuil : un vice est gagné, puis la jauge repart de 0
    onFall: number;           // gagnée par un héros qui tombe à 0 PV en combat
    maxVices: number;         // au-delà, la jauge reste bloquée au seuil
    indulgence: { amount: number; basePrice: number; priceStep: number }; // au Colporteur : prix = base + step × indulgences déjà achetées
  };
  shop: {
    consumables: ItemId[];    // toujours en vente, sans limite
    baseEquipment: ItemId[];  // set de base du Colporteur ; les équipements à minDungeon atteint s'y ajoutent
    equipmentOffers: number;  // équipements tirés dans ce pool à chaque retour au hall, un exemplaire chacun
    sellRatio: number;        // part du prix rendue à la revente (0 à 1)
  };
  loot: {
    gold: { min: number; max: number };
    itemCount: { min: number; max: number };
    finalRoomEquipment: number; // équipements garantis en plus après la salle finale (élite ou boss)
  };
  start: {
    heroes: string[];
    hallChest: ItemStack[];
    runInventory: ItemStack[];
    gold: number;
  };
}