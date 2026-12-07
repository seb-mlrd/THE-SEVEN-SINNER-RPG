// Niveaux des héros (DESIGN.md § 5) : expérience, croissance, améliorations de compétences, compétences actives.
// N'importe GameState que pour ses types : GameState s'appuie sur ce module pour construire les personnages.
import type { Db } from "./db";
import type { GameState, HeroInstance } from "./GameState";
import { Rng, deriveSeed } from "./rng";
import type { SkillId, SkillUpgrade } from "./types";

function hero(state: GameState, uid: string): HeroInstance {
  const h = state.heroes.find((x) => x.uid === uid);
  if (!h) throw new Error(`Héros inconnu : ${uid}`);
  return h;
}

/** Niveau atteint avec cette expérience cumulée. */
export function levelForXp(db: Db, xp: number): number {
  const { xpForLevel, maxLevel } = db.rules.progression;
  let level = 1;
  while (level < maxLevel && xp >= xpForLevel[level - 1]) level++;
  return level;
}

export function heroLevel(db: Db, h: HeroInstance): number {
  return levelForXp(db, h.xp ?? 0);
}

/** Expérience du niveau en cours et du suivant (null au niveau maximum), pour l'affichage. */
export function xpProgress(db: Db, h: HeroInstance): { xp: number; next: number | null } {
  const level = heroLevel(db, h);
  const { xpForLevel, maxLevel } = db.rules.progression;
  return { xp: h.xp ?? 0, next: level >= maxLevel ? null : xpForLevel[level - 1] };
}

/** Compétences connues : celles de la classe, modifiées par les améliorations choisies (remplacement ou ajout). */
export function knownSkills(db: Db, h: HeroInstance): SkillId[] {
  const known = [...db.hero(h.heroId).skills];
  for (const id of h.upgrades ?? []) {
    const up = db.hero(h.heroId).upgrades.find((u) => u.skill === id);
    const i = up?.replaces ? known.indexOf(up.replaces) : -1;
    if (i >= 0) known[i] = id;
    else known.push(id);
  }
  return known;
}

/** Compétences emportées en combat ; sans choix enregistré, les premières compétences connues. */
export function activeSkills(db: Db, h: HeroInstance): SkillId[] {
  const known = knownSkills(db, h);
  const max = db.rules.progression.maxActiveSkills;
  return (h.activeSkills ?? known).filter((id) => known.includes(id)).slice(0, max);
}

// ─── Expérience ─────────────────────────────────────────────────
export interface LevelUp {
  heroUid: string;
  xp: number;      // expérience gagnée
  levels: number;  // niveaux gagnés
  level: number;   // niveau atteint
}

/** Ajoute de l'expérience ; chaque niveau gagné ouvre un choix d'amélioration au hall. */
export function grantXp(db: Db, state: GameState, uid: string, amount: number): LevelUp {
  const h = hero(state, uid);
  const before = heroLevel(db, h);
  h.xp = (h.xp ?? 0) + Math.max(0, Math.round(amount));
  const level = heroLevel(db, h);
  if (level > before) h.pendingUpgrades = (h.pendingUpgrades ?? 0) + (level - before);
  return { heroUid: uid, xp: Math.round(amount), levels: level - before, level };
}

/** Une recrue rejoint au niveau du héros le moins avancé de l'équipe, avec ses choix d'amélioration en attente. */
export function catchUp(db: Db, state: GameState, uid: string): void {
  const others = state.heroes.filter((h) => h.uid !== uid && state.party.includes(h.uid));
  if (others.length === 0) return;
  const xp = Math.min(...others.map((h) => h.xp ?? 0));
  const h = hero(state, uid);
  if ((h.xp ?? 0) >= xp) return;
  h.xp = 0;
  grantXp(db, state, uid, xp);
}

// ─── Améliorations ──────────────────────────────────────────────
function eligible(db: Db, h: HeroInstance): SkillUpgrade[] {
  const known = knownSkills(db, h);
  const level = heroLevel(db, h);
  return db.hero(h.heroId).upgrades.filter((u) =>
    !known.includes(u.skill) && (u.minLevel ?? 1) <= level && (!u.replaces || known.includes(u.replaces)));
}

/**
 * Améliorations proposées pour le prochain choix en attente (vide sans choix en attente ou si la réserve est épuisée).
 * Le tirage dépend de la seed de la partie, du héros et du nombre d'améliorations déjà prises : recharger ne le change pas.
 */
export function upgradeOffers(db: Db, state: GameState, uid: string): SkillUpgrade[] {
  const h = hero(state, uid);
  if ((h.pendingUpgrades ?? 0) <= 0) return [];
  const pool = eligible(db, h);
  const rng = new Rng(deriveSeed(state.seed, "upgrade", uid, (h.upgrades ?? []).length));
  const offers: SkillUpgrade[] = [];
  while (offers.length < db.rules.progression.upgradeChoices && pool.length > 0) {
    offers.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
  }
  return offers;
}

/**
 * Prend une amélioration proposée. Une version améliorée prend la place de l'ancienne parmi les compétences actives ;
 * une nouvelle compétence devient active s'il reste une place.
 */
export function chooseUpgrade(db: Db, state: GameState, uid: string, skillId: SkillId): boolean {
  const h = hero(state, uid);
  const offer = upgradeOffers(db, state, uid).find((u) => u.skill === skillId);
  if (!offer) return false;
  const active = activeSkills(db, h);
  h.upgrades = [...(h.upgrades ?? []), skillId];
  h.pendingUpgrades = (h.pendingUpgrades ?? 1) - 1;
  const i = offer.replaces ? active.indexOf(offer.replaces) : -1;
  if (i >= 0) active[i] = skillId;
  else if (!offer.replaces && active.length < db.rules.progression.maxActiveSkills) active.push(skillId);
  h.activeSkills = active;
  return true;
}

/** Active ou retire une compétence connue ; au moins 1 et au plus maxActiveSkills compétences actives. */
export function toggleActiveSkill(db: Db, state: GameState, uid: string, skillId: SkillId): boolean {
  const h = hero(state, uid);
  if (state.run || !knownSkills(db, h).includes(skillId)) return false;
  const active = activeSkills(db, h);
  const i = active.indexOf(skillId);
  if (i >= 0) {
    if (active.length <= 1) return false;
    active.splice(i, 1);
  } else {
    if (active.length >= db.rules.progression.maxActiveSkills) return false;
    active.push(skillId);
  }
  h.activeSkills = active;
  return true;
}
