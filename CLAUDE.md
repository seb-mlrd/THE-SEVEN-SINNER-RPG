# CLAUDE.md — Règles du projet

Ce fichier est lu automatiquement à chaque session. Il prime sur tes habitudes par défaut.
Avant toute tâche, lis aussi **`DESIGN.md`** (le jeu : thème, règles, direction artistique) et **`PLAN.md`** (la feuille de route).

## Le projet en une phrase

RPG roguelike en 2D, combat tactique au tour par tour inspiré de *Darkest Dungeon*, carte à embranchements inspirée de *Slay the Spire*, univers dark fantasy structuré autour des **7 péchés capitaux**. Jeu web, solo, développé pour le plaisir.

## Stack (ne pas changer sans accord explicite)

- **TypeScript** en mode `strict`
- **Phaser 4** (dernière version stable sur npm)
- **Vite** pour le dev server et le build
- **Vitest** pour les tests
- Pas d'autre framework (pas de React, pas d'ECS externe, pas de moteur physique). Toute nouvelle dépendance doit être proposée et validée avant installation.

## Règle d'architecture n°1 : la logique n'importe jamais Phaser

```
src/
├── main.ts          # config Phaser + liste des scènes
├── data/            # contenu JSON uniquement, aucune logique
├── core/            # logique pure TypeScript — INTERDIT d'importer "phaser"
└── scenes/          # affichage Phaser — lit l'état, appelle core/, écoute l'EventBus
```

- `core/` doit pouvoir tourner et être testé dans Node, sans navigateur.
- Les scènes **n'appliquent jamais de règles de jeu** (pas de calcul de dégâts, pas de modification directe des PV). Elles appellent une méthode de `core/` et réagissent aux événements.
- La communication core → scènes passe par `core/events.ts` (EventBus typé), jamais par des appels directs.

## Règle n°2 : tout le contenu est en données

- Objets, héros, monstres, compétences, statuts et boss sont décrits dans `src/data/*.json`, typés par `src/core/types.ts`.
- Ajouter un objet, un monstre ou un statut ne doit **jamais** demander de nouveau code, seulement une entrée JSON. Si c'est impossible, étends le système générique (`Effect`, `StatModifier`, `StatusKind`) plutôt que d'écrire un cas particulier.
- Les mécaniques de boss sont décrites autant que possible avec ces mêmes briques (statuts, modificateurs, effets). Un hook de code dédié n'est autorisé que si une mécanique ne peut vraiment pas s'exprimer en données ; il est alors isolé dans `core/bosses/`.
- `src/core/types.ts` est la source de vérité. Toute modification de ce fichier doit être signalée dans le résumé de fin de tâche.

## Règle n°3 : aléatoire déterministe

- Aucun `Math.random()` dans `core/`. Tout tirage passe par `core/rng.ts` (générateur à seed, par exemple mulberry32).
- La seed du run est stockée dans `GameState` et dans la sauvegarde. Même seed = même donjon.

## Conventions de code

- Code et identifiants en **anglais** ; textes affichés au joueur en **français**. Tous les textes affichés sont centralisés dans `src/data/strings.fr.json` (pas de chaîne en dur dans les scènes).
- Un fichier = une responsabilité. Pas de fichier de plus de ~300 lignes sans raison.
- Pas de `any`. Préfère les unions discriminées (`type: "damage" | "heal" ...`) aux classes avec héritage.
- Les fonctions de règles de jeu sont pures quand c'est possible (entrée → sortie, pas d'effet de bord caché).
- Les ids JSON sont en `snake_case` (`potion_soin`, `boss_avarice`).

## Tests

- Chaque module de `core/` a son fichier `*.test.ts` à côté.
- Obligatoire : calcul des stats, inventaire (piles, limites, 8 cases), formule de dégâts, statuts (durée, cumul), ordre des tours, génération de carte (même seed = même carte, carte toujours traversable).
- `npm test` doit passer avant de déclarer une tâche terminée.

## Méthode de travail

- Suis `PLAN.md` **phase par phase**. Ne commence pas une phase avant que la précédente remplisse ses critères d'acceptation.
- À la fin de chaque phase : lance `npm run build` et `npm test`, coche les cases dans `PLAN.md`, puis **arrête-toi** et résume ce qui a été fait, ce qui reste et les décisions prises, pour validation.
- Si une règle de `DESIGN.md` est ambiguë ou manquante, **ne l'invente pas en silence** : choisis l'option la plus simple, note-la dans la section « Décisions à confirmer » de `DESIGN.md` et signale-la dans ton résumé.
- Ne t'écarte pas du thème (voir `DESIGN.md` § Direction artistique et § Ton) : pas d'humour décalé, pas d'éléments modernes ou science-fiction, pas de style cartoon coloré.
- Tant que la phase « Graphismes » n'est pas atteinte, utilise des **placeholders** (rectangles colorés + texte). N'intègre aucun asset externe sans en indiquer la source et la licence dans `assets/CREDITS.md`.

## Commandes

```bash
npm run dev     # serveur de dev Vite
npm run build   # build de production (doit passer sans erreur TypeScript)
npm test        # Vitest
npm run sim     # simulation d'équilibrage (options : npm run sim -- --help)
```
