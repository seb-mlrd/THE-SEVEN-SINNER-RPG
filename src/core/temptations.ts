// Salles Tentation (DESIGN.md § 4) : choix décrits dans temptations.json, appliqués à l'état du run.
import { addCorruption, type CorruptionResult } from "./corruption";
import type { Db } from "./db";
import { heroCharacter, type GameState, type RunState } from "./GameState";
import { Rng, deriveSeed } from "./rng";
import { collectGold, lootableItem, standingHeroes } from "./rooms";
import { addStack } from "./stacks";
import type { ItemStack, RunEffect, TemptationChoice, TemptationOutcome } from "./types";

/** Tentation tirée parmi celles du péché ; null si le péché n'en a aucune. */
export function pickTemptation(db: Db, rng: Rng, sinId: string | undefined): string | null {
  const ids = [...db.temptations.values()].filter((t) => t.sin === sinId).map((t) => t.id);
  return ids.length > 0 ? rng.pick(ids) : null;
}

function outcomes(choice: TemptationChoice): TemptationOutcome[] {
  return choice.risk ? [choice.outcome, choice.risk] : [choice.outcome];
}

/** Le choix vise-t-il un héros à désigner (Corruption, perte de PV) ? */
export function needsHeroChoice(choice: TemptationChoice): boolean {
  return outcomes(choice).some((o) => o.effects.some((e) => (e.type === "corruption" || e.type === "hpPercent") && e.target === "chosen"));
}

export interface HpChange {
  heroUid: string;
  change: number; // négatif = perte
}

export interface TemptationResult {
  text: string;
  gold: number;                // déjà ajouté à l'or du run
  items: ItemStack[];          // à ranger dans l'inventaire de run par la scène
  corruption: CorruptionResult[];
  hp: HpChange[];
  enemyIds: string[] | null;   // combat imprévu à lancer
}

/**
 * Applique le choix `choiceIndex` d'une tentation (null = passer son chemin).
 * Le risque éventuel est tiré avec la seed de la salle : même run, même salle, même issue.
 */
export function resolveTemptation(
  db: Db, state: GameState, nodeId: string, temptationId: string, choiceIndex: number | null, heroUid?: string,
): TemptationResult {
  const run = state.run;
  if (!run) throw new Error("Aucun run en cours");
  const result: TemptationResult = { text: "", gold: 0, items: [], corruption: [], hp: [], enemyIds: null };
  if (choiceIndex === null) return result;
  const choice = db.temptation(temptationId).choices[choiceIndex];
  if (!choice) throw new Error(`Choix inconnu : ${temptationId}[${choiceIndex}]`);
  if (needsHeroChoice(choice) && (!heroUid || !standingHeroes(state).includes(heroUid))) throw new Error("Ce choix demande un héros encore debout");

  const rng = new Rng(deriveSeed(run.seed, nodeId, "temptation"));
  const outcome = choice.risk && rng.chance(choice.risk.chance) ? choice.risk : choice.outcome;
  result.text = outcome.text;
  for (const e of outcome.effects) applyRunEffect(db, state, run, rng, e, heroUid, result);
  return result;
}

function targets(state: GameState, target: "chosen" | "party", heroUid: string | undefined): string[] {
  return target === "chosen" ? [heroUid!] : standingHeroes(state);
}

function applyRunEffect(db: Db, state: GameState, run: RunState, rng: Rng, e: RunEffect, heroUid: string | undefined, out: TemptationResult): void {
  switch (e.type) {
    case "gold":
      collectGold(state, e.amount);
      out.gold += e.amount;
      return;
    case "corruption":
      for (const uid of targets(state, e.target, heroUid)) out.corruption.push(addCorruption(db, state, uid, e.amount));
      return;
    case "hpPercent":
      for (const uid of targets(state, e.target, heroUid)) {
        const rs = run.heroes[uid];
        const maxHp = heroCharacter(db, state, uid).getStat("maxHp");
        const hp = Math.max(1, Math.min(maxHp, rs.hp + Math.round((maxHp * e.percent) / 100)));
        out.hp.push({ heroUid: uid, change: hp - rs.hp });
        rs.hp = hp;
      }
      return;
    case "loot":
      for (let i = 0; i < e.count; i++) {
        addStack(out.items, e.pool?.length ? rng.pick(e.pool) : lootableItem(db, rng, run.dungeon, e.equipment ?? false), 1);
      }
      return;
    case "item":
      addStack(out.items, e.itemId, e.qty ?? 1);
      return;
    case "combat":
      out.enemyIds = [...e.enemyIds];
      return;
  }
}
