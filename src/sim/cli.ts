// `npm run sim` : lit les options, lance core/sim et met le rapport en forme (outil de développement, pas un écran du jeu).
import { getDb } from "../core/db";
import { simulate, type SimOptions, type SimReport } from "../core/sim/simulate";

const HELP = `Usage : npm run sim -- [options]
  --seeds N        campagnes par composition (défaut 50)
  --seed S         première seed (défaut 1)
  --dungeons D     donjons enchaînés par campagne (défaut : jusqu'au premier boss)
  --party a,b,c    une seule composition (ids de heroes.json) ; sans cette option,
                   l'équipe de départ des règles puis l'équipe complète à 4
  --accept         les héros prennent toujours le premier choix des tentations
                   (sinon ils passent leur chemin)`;

/** Point d'entrée appelé par scripts/sim.mjs ; renvoie le texte à afficher. */
export function main(args: string[]): string {
  if (args.includes("--help") || args.includes("-h")) return HELP;
  const db = getDb();
  const num = (flag: string, fallback: number) => {
    const i = args.indexOf(flag);
    const n = i >= 0 ? Number(args[i + 1]) : fallback;
    if (!Number.isInteger(n) || n < 1) throw new Error(`${flag} attend un entier ≥ 1`);
    return n;
  };
  const base = {
    seeds: num("--seeds", 50), firstSeed: num("--seed", 1), dungeons: num("--dungeons", db.rules.dungeonsPerSin),
    temptations: args.includes("--accept") ? "accept" as const : "pass" as const,
  };
  const partyArg = args.indexOf("--party");
  const parties = partyArg >= 0
    ? [args[partyArg + 1].split(",")]
    : [db.rules.start.heroes, [...new Set([...db.rules.start.heroes, ...db.heroes.keys()])].slice(0, 4)];
  for (const party of parties) for (const id of party) db.hero(id); // id inconnu : erreur claire

  const started = Date.now();
  const reports = parties.map((party) => simulate(db, { ...base, party } satisfies SimOptions));
  const out = reports.map((r) => format(db.rules.dungeonsPerSin, r));
  out.push(`(${reports.length * base.seeds} campagnes en ${((Date.now() - started) / 1000).toFixed(1)} s)`);
  return out.join("\n\n");
}

function format(dungeonsPerSin: number, r: SimReport): string {
  const o = r.options;
  const lines = [
    `Équipe : ${o.party!.join(", ")} — ${o.seeds} campagnes (seeds ${o.firstSeed} à ${o.firstSeed + o.seeds - 1}), tentations : ${o.temptations === "accept" ? "acceptées" : "refusées"}`,
    row(["Donjon", "Tentés", "Gagnés", "Victoire", "Or moyen", "Équip.", "Debout", "Rounds/combat", "Réserve", "Vices"]),
  ];
  for (const d of r.perDungeon) {
    if (d.attempts === 0) continue;
    const avg = (sum: number) => (d.wins > 0 ? (sum / d.wins).toFixed(1) : "—");
    const boss = d.dungeon % dungeonsPerSin === 0 ? " (boss)" : "";
    lines.push(row([
      `${d.dungeon}${boss}`, `${d.attempts}`, `${d.wins}`, `${Math.round((100 * d.wins) / d.attempts)} %`,
      avg(d.gold), avg(d.equipmentFound), avg(d.standing), d.combats > 0 ? (d.rounds / d.combats).toFixed(1) : "—",
      (d.reserve / d.attempts).toFixed(0), (d.vices / d.attempts).toFixed(2),
    ]));
  }
  lines.push(`Campagnes allées au bout : ${r.cleared}/${o.seeds} (${Math.round((100 * r.cleared) / o.seeds)} %)`);
  return lines.join("\n");
}

const WIDTHS = [11, 7, 7, 9, 9, 7, 7, 13, 8, 6];
function row(cells: string[]): string {
  return cells.map((c, i) => c.padStart(WIDTHS[i])).join(" ");
}
