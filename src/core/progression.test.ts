import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { findHero, heroCharacter, newGame } from "./GameState";
import { activeSkills, catchUp, chooseUpgrade, grantXp, heroLevel, knownSkills, levelForXp, toggleActiveSkill, upgradeOffers } from "./progression";
import { recruitHero } from "./rooms";
import { failRun, finishDungeon, startRun } from "./run";
import { SaveManager, type StorageLike } from "./SaveManager";

const db = getDb();
const { xpForLevel, maxLevel, xp, maxActiveSkills, upgradeChoices } = db.rules.progression;

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

describe("progression des héros", () => {
  it("niveau déduit de l'expérience cumulée, plafonné", () => {
    expect(levelForXp(db, 0)).toBe(1);
    expect(levelForXp(db, xpForLevel[0] - 1)).toBe(1);
    expect(levelForXp(db, xpForLevel[0])).toBe(2);
    expect(levelForXp(db, xpForLevel[1])).toBe(3);
    expect(levelForXp(db, 1e9)).toBe(maxLevel);
  });

  it("passage de niveau : croissance de la classe et un choix d'amélioration en attente", () => {
    const s = newGame(db, 1);
    const uid = s.party[0];
    const before = heroCharacter(db, s, uid);
    const r = grantXp(db, s, uid, xpForLevel[1]);
    expect(r).toEqual({ heroUid: uid, xp: xpForLevel[1], levels: 2, level: 3 });
    expect(findHero(s, uid).pendingUpgrades).toBe(2);
    const after = heroCharacter(db, s, uid);
    const growth = db.hero(findHero(s, uid).heroId).growth;
    expect(after.getStat("maxHp")).toBe(before.getStat("maxHp") + 2 * (growth.maxHp ?? 0));
  });

  it("fin de donjon : expérience pour tous, davantage pour les héros restés debout", () => {
    const s = newGame(db, 2);
    startRun(db, s);
    const [a, b] = s.party;
    s.run!.heroes[b].hp = 0;
    const out = finishDungeon(db, s);
    expect(findHero(s, a).xp).toBe(xp.cleared + xp.standingBonus);
    expect(findHero(s, b).xp).toBe(xp.cleared);
    expect(out.levelUps.find((l) => l.heroUid === a)!.level).toBe(heroLevel(db, findHero(s, a)));
  });

  it("défaite : un peu d'expérience quand même", () => {
    const s = newGame(db, 3);
    startRun(db, s);
    failRun(db, s);
    expect(findHero(s, s.party[0]).xp).toBe(xp.defeat);
  });

  it("améliorations : choix entre plusieurs, déterministe, une version améliorée garde la place de l'ancienne", () => {
    const s = newGame(db, 4), t = newGame(db, 4);
    const uid = s.party[0];
    grantXp(db, s, uid, xpForLevel[0]);
    grantXp(db, t, uid, xpForLevel[0]);
    const offers = upgradeOffers(db, s, uid);
    expect(offers).toHaveLength(upgradeChoices);
    expect(upgradeOffers(db, t, uid)).toEqual(offers);
    const replacing = offers.find((o) => o.replaces);
    const pick = replacing ?? offers[0];
    const slotBefore = pick.replaces ? activeSkills(db, findHero(s, uid)).indexOf(pick.replaces) : -1;
    expect(chooseUpgrade(db, s, uid, pick.skill)).toBe(true);
    const h = findHero(s, uid);
    expect(knownSkills(db, h)).toContain(pick.skill);
    if (pick.replaces) {
      expect(knownSkills(db, h)).not.toContain(pick.replaces);
      expect(activeSkills(db, h)[slotBefore]).toBe(pick.skill);
    }
    expect(h.pendingUpgrades).toBe(0);
    expect(upgradeOffers(db, s, uid)).toEqual([]);
    expect(chooseUpgrade(db, s, uid, pick.skill)).toBe(false);
  });

  it("une amélioration à niveau minimum n'est pas proposée trop tôt", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = newGame(db, seed);
      const uid = s.party[0];
      grantXp(db, s, uid, xpForLevel[0]);
      const late = db.hero(findHero(s, uid).heroId).upgrades.filter((u) => (u.minLevel ?? 1) > 2).map((u) => u.skill);
      expect(upgradeOffers(db, s, uid).some((o) => late.includes(o.skill))).toBe(false);
    }
  });

  it("compétences actives : au plus le maximum, au moins une, pas pendant un run", () => {
    const s = newGame(db, 5);
    const uid = s.party[1]; // Lame : 4 compétences de départ
    const h = findHero(s, uid);
    const extra = db.hero(h.heroId).upgrades.find((u) => !u.replaces && !u.minLevel)!.skill;
    h.upgrades = [extra];
    expect(knownSkills(db, h)).toHaveLength(maxActiveSkills + 1);
    expect(activeSkills(db, h)).toHaveLength(maxActiveSkills);
    expect(toggleActiveSkill(db, s, uid, extra)).toBe(false); // plein
    const first = activeSkills(db, h)[0];
    expect(toggleActiveSkill(db, s, uid, first)).toBe(true);
    expect(toggleActiveSkill(db, s, uid, extra)).toBe(true);
    expect(activeSkills(db, h)).toContain(extra);
    expect(heroCharacter(db, s, uid).skillIds).toEqual(activeSkills(db, h));
    for (const id of activeSkills(db, h).slice(1)) toggleActiveSkill(db, s, uid, id);
    expect(toggleActiveSkill(db, s, uid, activeSkills(db, h)[0])).toBe(false);
    startRun(db, s);
    expect(toggleActiveSkill(db, s, uid, first)).toBe(false);
  });

  it("une recrue rejoint au niveau du héros le moins avancé", () => {
    const s = newGame(db, 6);
    for (const uid of s.party) grantXp(db, s, uid, 300);
    grantXp(db, s, s.party[0], 200);
    startRun(db, s);
    const uid = recruitHero(db, s, "arcaniste");
    expect(findHero(s, uid).xp).toBe(300);
    expect(findHero(s, uid).pendingUpgrades).toBe(levelForXp(db, 300) - 1);
    catchUp(db, s, uid); // sans effet une seconde fois
    expect(findHero(s, uid).xp).toBe(300);
  });

  it("expérience, améliorations et compétences actives sont sauvegardées", () => {
    const sm = new SaveManager(new MemoryStorage());
    const s = newGame(db, 7);
    const uid = s.party[0];
    grantXp(db, s, uid, xpForLevel[0]);
    chooseUpgrade(db, s, uid, upgradeOffers(db, s, uid)[0].skill);
    sm.save(s);
    expect(sm.load(db)).toEqual(s);
    findHero(s, uid).upgrades = ["competence_fantome"];
    sm.save(s);
    expect(sm.load(db)).toBeNull();
  });

  it("deux parties avec les mêmes héros de départ divergent par leurs améliorations", () => {
    const build = (seed: number) => {
      const s = newGame(db, seed);
      for (const uid of s.party) {
        grantXp(db, s, uid, xpForLevel[2]);
        for (let o = upgradeOffers(db, s, uid); o.length > 0; o = upgradeOffers(db, s, uid)) chooseUpgrade(db, s, uid, o[0].skill);
      }
      return s.party.map((uid) => knownSkills(db, findHero(s, uid)).join(","));
    };
    const builds = new Set([1, 2, 3, 4, 5, 6].map((seed) => build(seed).join("|")));
    expect(builds.size).toBeGreaterThan(1);
  });
});
