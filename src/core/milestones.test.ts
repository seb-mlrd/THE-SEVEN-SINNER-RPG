import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { newGame } from "./GameState";
import { checkMilestones, hallBonus, milestoneProgress } from "./milestones";
import { failRun, finishDungeon, startRun } from "./run";
import { shopStock } from "./shop";

const db = getDb();

describe("jalons", () => {
  it("une première défaite garde davantage d'or à la défaite suivante", () => {
    const s = newGame(db, 1);
    startRun(db, s);
    s.run!.gold = 100;
    const first = failRun(db, s);
    expect(first.goldKept).toBe(50);
    expect(first.milestones).toContain("cendres");
    startRun(db, s);
    s.run!.gold = 100;
    expect(failRun(db, s).goldKept).toBe(50 + hallBonus(db, s, "defeatGoldKept"));
  });

  it("un donjon fini sans héros à terre débloque le bonus d'expérience", () => {
    const s = newGame(db, 2);
    startRun(db, s);
    const out = finishDungeon(db, s);
    expect(out.milestones).toEqual(expect.arrayContaining(["premier_retour", "sans_un_mort"]));
    expect(hallBonus(db, s, "xpPercent")).toBe(20);
    expect(checkMilestones(db, s)).toEqual([]); // pas deux fois
  });

  it("un emplacement de plus chez le Colporteur", () => {
    const s = newGame(db, 3);
    const before = shopStock(db, s).filter((o) => o.kind === "equipment").length;
    s.milestones = ["premier_retour"];
    expect(shopStock(db, s).filter((o) => o.kind === "equipment").length).toBe(before + 1);
  });

  it("avancement affiché, plafonné au seuil", () => {
    const s = newGame(db, 4);
    s.records = { dungeonsCleared: 5, flawlessDungeons: 0, defeats: 0 };
    expect(milestoneProgress(s, { type: "dungeonsCleared", count: 3 })).toEqual({ value: 3, count: 3 });
    expect(milestoneProgress(s, { type: "sinsDefeated", count: 1 })).toEqual({ value: 0, count: 1 });
  });
});
