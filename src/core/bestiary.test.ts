import { describe, expect, it } from "vitest";
import { bestiaryGroups, recordSeen } from "./bestiary";
import { getDb } from "./db";
import { newGame } from "./GameState";
import { combatSetup, startRun } from "./run";

const db = getDb();

describe("bestiaire", () => {
  it("est vide tant qu'aucun monstre n'a été affronté, mais garde tous les péchés", () => {
    const groups = bestiaryGroups(db, newGame(db, 1));
    expect(groups.map((g) => g.sin?.id)).toEqual(db.sins.map((s) => s.id));
    expect(groups.every((g) => g.monsters.length === 0)).toBe(true);
  });

  it("inscrit les monstres d'un combat dès qu'il commence, une seule fois chacun", () => {
    const s = newGame(db, 1);
    startRun(db, s);
    combatSetup(db, s, "n1", ["gobelin_thesauriseur", "gobelin_thesauriseur", "percepteur_os"]);
    expect(s.bestiary).toEqual(["gobelin_thesauriseur", "percepteur_os"]);
  });

  it("range les monstres vus sous leur péché, le boss en dernier, les moins coûteux d'abord", () => {
    const s = newGame(db, 1);
    recordSeen(s, ["boss_avarice", "mimique", "gobelin_thesauriseur", "inconnu"]);
    const avarice = bestiaryGroups(db, s).find((g) => g.sin?.id === "avarice")!;
    expect(avarice.monsters.map((m) => m.id)).toEqual(["gobelin_thesauriseur", "mimique", "boss_avarice"]);
    expect(bestiaryGroups(db, s).flatMap((g) => g.monsters)).toHaveLength(3);
  });
});
