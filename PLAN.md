# PLAN.md — Feuille de route

Travailler **une phase à la fois**. Quand une phase est terminée : `npm run build` et `npm test` passent, les cases sont cochées, et on s'arrête pour validation.

Objectif immédiat : le **MVP**, phases 0 à 8. Il contient 4 héros, 3 monstres, 1 donjon de 10 étages, le boss de l'Avarice, le hall et la sauvegarde, avec des placeholders graphiques.

---

## Phase 0 — Mise en place du projet
- [x] Projet Vite `vanilla-ts`, TypeScript `strict`, Phaser 4, Vitest
- [x] Arborescence `src/{data,core,scenes}`, `assets/`, `assets/CREDITS.md`
- [x] `src/main.ts` : jeu 640×360, `pixelArt: true`, agrandissement en nombres entiers et centré
- [x] Scènes vides : `BootScene`, `HallScene`, `MapScene`, `CombatScene`, `RoomScene`
- [x] Scripts `dev`, `build`, `test`
- [x] Règle ESLint (ou test) interdisant d'importer `phaser` dans `src/core/`

**Acceptation :** `npm run dev` affiche un écran « Hall » ; le build et les tests passent.

## Phase 1 — Types, données et utilitaires
- [x] `core/types.ts` (fourni, à reprendre tel quel puis à compléter si besoin)
- [x] `core/rng.ts` : générateur à seed (`next()`, `int(min,max)`, `pick()`, `weighted()`, `shuffle()`)
- [x] `core/events.ts` : EventBus typé (`on`, `off`, `emit`) avec une carte des événements
- [x] `core/db.ts` : charge et indexe les JSON par id, avec validation minimale (id en double, référence vers un id inexistant)
- [x] JSON de départ : `items.json` (au moins 8 équipements couvrant les 7 emplacements + 3 consommables), `statuses.json` (poison, saignement, régénération, étourdissement, rage, provocation), `skills.json` (3 à 4 par héros), `heroes.json` (les 4 rôles), `monsters.json` (3 monstres + le boss de l'Avarice), `strings.fr.json`

**Acceptation :** tests du générateur (même seed = même suite) et de la validation des données.

## Phase 2 — Personnages, stats et inventaire
- [x] `core/Character.ts` : instance de héros ou de monstre (`data`, `equipment`, `combat: CombatState`), `getStat()` selon la formule de `DESIGN.md` § 5 (équipement + statuts `modifier`)
- [x] `equip(item, slotKey)` / `unequip(slotKey)` avec vérification de compatibilité (`arm` → `arm1`/`arm2`)
- [x] `core/Inventory.ts` : 8 cases, `add()` renvoie ce qui n'a pas pu être rangé, `remove()`, `use(slot, target)` qui applique `onUse`, `isFull()`
- [x] Tests : ordre de calcul des modificateurs, emplacements de bras, piles et débordement, utilisation d'une potion

## Phase 3 — Moteur de combat (logique seule)
- [x] `core/combat/effects.ts` : `applyEffect(effect, source, target, ctx)` pour chaque variante de `Effect`
- [x] `core/combat/damage.ts` : formule de dégâts (`DESIGN.md` § 7)
- [x] `core/combat/statuses.ts` : poser un statut (cumul ou remplacement), traitement au début du tour, étourdissement
- [x] `core/combat/TurnQueue.ts` : ordre `speed + 1d4` par round
- [x] `core/combat/CombatManager.ts` : machine à états `START → ROUND_START → TURN_START → AWAIT_ACTION → RESOLVE → CHECK_END → ... → END`
- [x] Actions : compétence (vérifie `usableFrom`, cibles et mana), objet, échange de position, passer
- [x] Mort et réorganisation des positions, provocation, IA ennemie (`DESIGN.md` § 7)
- [x] Émission d'événements : `turn_started`, `damage`, `heal`, `status_applied`, `unit_died`, `combat_ended`…
- [x] Test d'intégration : simuler un combat complet 4 contre 3 avec une seed fixe ; le résultat doit être reproductible

**Acceptation :** un combat se joue entièrement depuis un test, sans Phaser.

## Phase 4 — Scène de combat (affichage)
- [x] Héros à gauche et ennemis à droite, chacun sur ses 4 positions (rectangles placeholders, nom, barres PV et mana, icônes de statuts)
- [x] Barre de compétences de l'unité active ; positions ciblables mises en évidence ; clic pour cibler
- [x] Bouton Inventaire (utiliser un objet), bouton Échanger, bouton Passer
- [x] Nombres de dégâts et de soins flottants, petit tremblement à l'impact, journal de combat
- [x] Les tours ennemis se jouent avec un court délai
- [x] La scène n'applique aucune règle : elle ne fait qu'appeler `CombatManager` et écouter l'EventBus

**Acceptation :** on peut jouer et gagner (ou perdre) un combat à la souris.

## Phase 5 — Carte du donjon
- [x] `core/dungeon/MapGenerator.ts` : graphe de 10 étages selon `DESIGN.md` § 4 (types pondérés, contraintes, salle finale)
- [x] `core/dungeon/encounters.ts` : génération des combats selon le budget de menace
- [x] Tests : même seed = même carte ; toute salle est accessible et mène à la fin ; les contraintes sont respectées
- [x] `MapScene` : affiche le graphe, la position actuelle et les salles accessibles ; un clic sur une salle accessible y entre

## Phase 6 — Salles hors combat
- [x] Loot : tirage, puis ajout à l'inventaire ; si l'inventaire est plein, choix de jeter ou remplacer
- [x] Soin : rend X % des PV et de la mana à toute l'équipe
- [x] Compagnon : recrute un héros si l'équipe en compte moins de 4 ; sinon, propose un bonus (soin complet ou objet)
- [x] Récompenses de combat (or, table de loot des monstres)
- [x] Retour sur la carte après chaque salle ; à la fin de la salle finale, retour au hall

## Phase 7 — Hall et état de partie
- [x] `core/GameState.ts` : héros possédés, équipe active (positions), coffre du hall, inventaire de run, or, numéro du donjon, seed, péchés vaincus
- [x] `HallScene` : fiche des héros avec 7 emplacements d'équipement, coffre, préparation de l'inventaire de run (8 cases), ordre de l'équipe, bouton « Partir »
- [x] Défaite : appliquer la règle de `DESIGN.md` § 3

## Phase 8 — Premier boss (Avarice) et sauvegarde
- [x] Donjon boss tous les 5 donjons : le 5e donjon a le Thésaurier en salle finale
- [x] Mécanique de l'Avarice (`DESIGN.md` § 8) en données si possible, sinon dans `core/bosses/greed.ts`
- [x] `core/SaveManager.ts` : sauvegarde dans `localStorage`, ids uniquement, `saveVersion`, sauvegarde automatique au hall et entre les salles, bouton « Continuer »
- [x] Tests : aller-retour sauvegarde puis chargement identique

**Acceptation du MVP :** depuis le hall, on équipe l'équipe, on traverse un donjon complet et on bat le Thésaurier. On recharge la page et on reprend la partie.

---

## Après le MVP

### Phase 9 — Graphismes et son
- [ ] Choisir la palette Lospec et la police ; remplacer les placeholders par des sprites (sources et licences dans `CREDITS.md`)
- [ ] Animations d'attaque, de dégâts et de mort ; transitions entre scènes ; musique d'ambiance et effets sonores

### Phase 10 — Contenu des péchés
- [ ] Les 6 autres boss et leurs mécaniques, des monstres thématiques par péché, la progression sur 35 donjons et l'équilibrage du budget de menace

### Phase 11 — Profondeur
- [ ] Critique, précision et esquive ; résistances ; boutique au hall ; améliorations permanentes ; nouveaux héros

### Phase 12 — Manoir final
- [ ] À concevoir
