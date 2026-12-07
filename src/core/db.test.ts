import { describe, expect, it } from "vitest";
import { Db, defaultRawData, getDb, validateData, type RawData } from "./db";

const clone = (): RawData => structuredClone(defaultRawData);

describe("db", () => {
  it("les données du jeu sont valides", () => {
    expect(validateData(defaultRawData)).toEqual([]);
    const db = getDb();
    expect(db.hero("gardien").role).toBe("tank");
    expect(db.items.size).toBeGreaterThanOrEqual(11);
  });

  it("contenu minimal du MVP", () => {
    const db = getDb();
    const slots = new Set([...db.items.values()].map((i) => i.slot).filter(Boolean));
    expect(slots).toEqual(new Set(["helmet", "chest", "arm", "legs", "weapon", "shield"]));
    expect([...db.items.values()].filter((i) => i.slot).length).toBeGreaterThanOrEqual(8);
    expect([...db.items.values()].filter((i) => i.onUse).length).toBeGreaterThanOrEqual(3);
    for (const s of ["poison", "saignement", "regeneration", "etourdissement", "rage", "provocation"]) db.status(s);
    expect(new Set([...db.heroes.values()].map((h) => h.role))).toEqual(new Set(["tank", "dps", "healer", "mage"]));
    for (const h of db.heroes.values()) expect(h.skills.length).toBeGreaterThanOrEqual(3);
    expect([...db.monsters.values()].filter((m) => m.tier === "normal").length).toBeGreaterThanOrEqual(3);
    db.monster("boss_avarice");
  });

  it("détecte les ids en double", () => {
    const raw = clone();
    raw.items.push({ ...raw.items[0] });
    expect(validateData(raw).some((e) => e.includes("id en double"))).toBe(true);
    expect(() => new Db(raw)).toThrow();
  });

  it("détecte les références vers des ids inexistants", () => {
    const raw = clone();
    raw.heroes[0].skills.push("competence_fantome");
    raw.monsters[0].loot = [{ itemId: "objet_fantome", chance: 1 }];
    raw.skills[0].effects.push({ type: "applyStatus", statusId: "statut_fantome", turns: 1 });
    const errors = validateData(raw);
    expect(errors.some((e) => e.includes("competence_fantome"))).toBe(true);
    expect(errors.some((e) => e.includes("objet_fantome"))).toBe(true);
    expect(errors.some((e) => e.includes("statut_fantome"))).toBe(true);
  });

  it("tentations et vices : péché, objets et monstres référencés", () => {
    const raw = clone();
    raw.vices[0].sin = "inconnu";
    raw.temptations[0].sin = "inconnu";
    raw.temptations[1].choices[0].risk!.effects = [{ type: "combat", enemyIds: ["fantome"] }];
    const errors = validateData(raw);
    expect(errors.some((e) => e.includes("vice") && e.includes("inconnu"))).toBe(true);
    expect(errors.some((e) => e.includes("gisant_aux_pieces") && e.includes("péché"))).toBe(true);
    expect(errors.some((e) => e.includes("fantome"))).toBe(true);
  });

  it("un getter lève une erreur sur un id inconnu", () => {
    expect(() => getDb().item("nope")).toThrow();
  });
});
