import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { addHero, heroCharacter, newGame } from "./GameState";
import { ensureHeroNames, fullName } from "./names";

const db = getDb();

describe("noms des héros", () => {
  it("les héros de départ portent leur nom", () => {
    const s = newGame(db, 1);
    expect(s.heroes.map(fullName)).toEqual(["Aldric de Valcendre", "Corvin Maudrac", "Séverine Aubelune"]);
    // en combat, le prénom seul
    expect(heroCharacter(db, s, s.party[0]).name).toBe("Aldric");
  });

  it("la première recrue d'une classe est son héros de départ", () => {
    const s = newGame(db, 1);
    expect(fullName(addHero(db, s, "arcaniste"))).toBe("Malachie Sombrecire");
  });

  it("les recrues suivantes tirent un nom dans les réserves, sans doublon", () => {
    const s = newGame(db, 42);
    const extra = [addHero(db, s, "lame"), addHero(db, s, "lame"), addHero(db, s, "gardien"), addHero(db, s, "pretresse")];
    const { surnames } = db.heroNames;
    for (const h of extra) {
      expect(db.hero(h.heroId).firstNames).toContain(h.firstName);
      expect([...surnames.common, ...surnames.noble]).toContain(h.lastName);
    }
    const names = s.heroes.map(fullName);
    expect(new Set(names).size).toBe(names.length);
    const firsts = s.heroes.filter((h) => h.heroId === "lame").map((h) => h.firstName);
    expect(new Set(firsts).size).toBe(firsts.length);
  });

  it("même seed = mêmes noms", () => {
    const a = newGame(db, 7), b = newGame(db, 7);
    for (const s of [a, b]) { addHero(db, s, "lame"); addHero(db, s, "lame"); }
    expect(a.heroes.map(fullName)).toEqual(b.heroes.map(fullName));
  });

  it("une partie sans noms (ancienne sauvegarde) en reçoit", () => {
    const s = newGame(db, 3);
    for (const h of s.heroes) { h.firstName = ""; h.lastName = ""; }
    ensureHeroNames(db, s);
    expect(s.heroes.map(fullName)).toEqual(["Aldric de Valcendre", "Corvin Maudrac", "Séverine Aubelune"]);
  });
});
