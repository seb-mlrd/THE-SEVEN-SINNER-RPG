// Carte d'un donjon (DESIGN.md § 4) : graphe orienté de bas en haut, généré depuis une seed.
import { Rng } from "../rng";
import type { RoomType, RulesData } from "../types";

export interface MapNode {
  id: string;          // "f3_1" = étage 3, salle 1
  floor: number;       // 1 à floors
  index: number;       // position dans l'étage, de gauche à droite
  type: RoomType;
  next: string[];      // salles de l'étage suivant
}

export interface DungeonMap {
  seed: number;
  floors: MapNode[][]; // floors[0] = étage 1
  startId: string;
  endId: string;
}

type RandomRoom = keyof RulesData["map"]["roomWeights"];

export function nodeId(floor: number, index: number): string {
  return `f${floor}_${index}`;
}

/**
 * Génère la carte. Garanties :
 * - étage 1 : 1 salle de départ (combat) ; étages intermédiaires : min à max salles ; dernier étage : 1 salle finale ;
 * - chaque salle mène à 1 ou 2 salles de l'étage suivant (sauf la salle de départ, reliée à tout l'étage 2) ;
 * - toute salle a au moins un prédécesseur, donc est accessible, et mène à la salle finale ;
 * - pas deux salles de soin consécutives, au moins une salle de soin avant le dernier étage.
 */
export function generateMap(seed: number, rules: RulesData["map"], finalType: "elite" | "boss"): DungeonMap {
  const rng = new Rng(seed);
  const floors: MapNode[][] = [];
  for (let f = 1; f <= rules.floors; f++) {
    const count = f === 1 || f === rules.floors ? 1 : rng.int(rules.roomsPerFloor.min, rules.roomsPerFloor.max);
    floors.push(Array.from({ length: count }, (_, i) => ({ id: nodeId(f, i), floor: f, index: i, type: "monsters" as RoomType, next: [] })));
  }

  for (let f = 0; f < floors.length - 1; f++) connect(floors[f], floors[f + 1], f === 0, rules.extraEdgeChance, rng);

  assignTypes(floors, rules, rng);
  floors[floors.length - 1][0].type = finalType;

  return { seed, floors, startId: floors[0][0].id, endId: floors[floors.length - 1][0].id };
}

/** Relie deux étages voisins : chaque salle du bas a 1 ou 2 sorties, chaque salle du haut au moins une entrée. */
function connect(lower: MapNode[], upper: MapNode[], isStart: boolean, extraChance: number, rng: Rng): void {
  const link = (a: MapNode, b: MapNode) => { if (!a.next.includes(b.id)) a.next.push(b.id); };
  if (isStart) {
    for (const b of upper) link(lower[0], b);
    return;
  }
  const n = lower.length, m = upper.length;
  // Base sans croisement : chaque salle du bas vise la salle du haut « en face ».
  lower.forEach((a, i) => link(a, upper[n === 1 ? 0 : Math.round((i * (m - 1)) / (n - 1))]));
  // Les salles du haut sans entrée reçoivent un lien depuis une voisine du bas qui n'a encore qu'une sortie.
  for (const b of upper) {
    if (lower.some((a) => a.next.includes(b.id))) continue;
    const candidates = lower.filter((a) => a.next.length < 2);
    const close = candidates.sort((x, y) => Math.abs(x.index / Math.max(1, n - 1) - b.index / Math.max(1, m - 1))
      - Math.abs(y.index / Math.max(1, n - 1) - b.index / Math.max(1, m - 1)));
    link(close[0], b);
  }
  // Liens supplémentaires vers une salle voisine, pour créer des choix.
  for (const a of lower) {
    if (a.next.length >= 2 || !rng.chance(extraChance)) continue;
    const current = upper.findIndex((b) => b.id === a.next[0]);
    const options = [current - 1, current + 1].filter((j) => j >= 0 && j < m && !a.next.includes(upper[j].id));
    if (options.length > 0) link(a, upper[rng.pick(options)]);
  }
}

function assignTypes(floors: MapNode[][], rules: RulesData["map"], rng: Rng): void {
  const parents = new Map<string, MapNode[]>();
  for (const floor of floors) for (const node of floor) for (const id of node.next) {
    const list = parents.get(id) ?? [];
    list.push(node);
    parents.set(id, list);
  }
  const middle = floors.slice(1, -1).flat();
  for (const node of middle) {
    const afterHeal = (parents.get(node.id) ?? []).some((p) => p.type === "heal");
    const entries = (Object.keys(rules.roomWeights) as RandomRoom[])
      .filter((t) => !(t === "heal" && afterHeal))
      .map((t) => ({ value: t, weight: rules.roomWeights[t] }));
    node.type = rng.weighted(entries);
  }
  if (!middle.some((n) => n.type === "heal")) {
    // Aucune salle de soin tirée : on en place une là où ça ne crée pas deux soins de suite (aucun n'existe encore).
    const candidates = middle.filter((n) => n.type !== "companion");
    rng.pick(candidates.length > 0 ? candidates : middle).type = "heal";
  }
}

export function findNode(map: DungeonMap, id: string): MapNode {
  for (const floor of map.floors) for (const n of floor) if (n.id === id) return n;
  throw new Error(`Salle inconnue : ${id}`);
}
