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

Ordre de priorité décidé après l'analyse du MVP : d'abord des combats lisibles et tactiques, puis une économie qui a du sens, puis l'identité des péchés (Tentations, Corruption), enfin la progression des héros. Le contenu des 6 autres péchés vient après, quand ces systèmes sont réglés.

### Phase 9 — Graphismes et son (en cours)
- [ ] Choisir la palette Lospec et la police ; remplacer les placeholders par des sprites (sources et licences dans `CREDITS.md`)
- [ ] Animations d'attaque, de dégâts et de mort ; transitions entre scènes ; musique d'ambiance et effets sonores — fait : transitions en fondu, effets sonores de remplacement synthétisés (remplaçables par des fichiers via `assets/audio/manifest.json`, clé `sfx`) ; reste : animation de mort des monstres, sprites des nouveaux monstres, vrais effets sonores
- [x] Ressenti des coups : courte pause à l'impact, couleurs distinctes pour les dégâts physiques, magiques et de statut
- [x] Dette technique : découper `CombatScene.ts` (plus de 300 lignes) en sortant la barre d'actions et la gestion des événements

**Acceptation :** plus aucun placeholder en combat, sur la carte et au hall ; chaque action de combat a une animation et un son.

### Phase 10 — Combat lisible et tactique
Commencée avant la fin de la phase 9, à la demande explicite (exception à l'ordre des phases) : la phase 9 reste ouverte en parallèle.

- [x] **Intentions ennemies** (`DESIGN.md` § 7) : chaque ennemi choisit son action au début du round ; elle est affichée au-dessus de lui (type d'action et cible) et jouée telle quelle à son tour, sauf si elle devient impossible
- [x] **Déplacements** : nouveaux effets `push` et `pull` dans l'union `Effect` (`types.ts`), appliqués dans `effects.ts`, avec leurs tests
- [x] Ajouter au moins une compétence de déplacement par héros concerné (Gardien : tirer ; Lame : repousser) et une chez l'ennemi — Saisie (Gardien), Coup de botte (Lame, remplace Couteau lancé), Bousculade (Gobelin)
- [x] IA : prise en compte des intentions et des déplacements (un ennemi déplacé hors de ses positions avance au lieu d'agir)
- [x] Tests : une intention annoncée est bien celle qui est jouée (`intents.test.ts`) ; une poussée réorganise correctement les deux lignes (`displace.test.ts`)

**Acceptation :** en combat, le joueur voit ce que chaque ennemi va faire, et peut l'empêcher en tuant, étourdissant ou déplaçant l'ennemi.

### Phase 11 — Économie et équilibrage
- [x] **Boutique au hall** (`DESIGN.md` § 9) : stock tiré avec la seed à chaque retour au hall, prix dans les données (`price` sur les objets) — `core/shop.ts`, `ShopScene` (le service contre la Corruption attend la phase 12)
- [x] **Récompenses de combat revues** : loot garanti sur l'élite finale, or des monstres réévalué (`rules.json`, `monsters.json`)
- [x] **Script de simulation** (`npm run sim`, Node, sans Phaser) : joue N seeds avec l'IA côté héros et sort le taux de victoire par donjon et par composition d'équipe — `core/sim/simulate.ts`, `src/sim/cli.ts`, `scripts/sim.mjs`
- [x] Réglage du budget de menace et des récompenses à l'aide du script — cible : 80 % de campagnes réussies pour l'équipe de départ (`DESIGN.md` § 12)

**Acceptation :** l'or a un usage ; le script donne des chiffres reproductibles et l'équilibrage des donjons de l'Avarice est noté dans `DESIGN.md`.

### Phase 12 — Tentations et Corruption
- [x] **Salles Tentation** (`DESIGN.md` § 4) : nouveau type de salle, choix décrits en données (`temptations.json`) avec des `Effect` génériques ; au moins 3 tentations de l'Avarice
- [x] **Corruption** (`DESIGN.md` § 11) : jauge par héros, sauvegardée ; sources (tentations, héros à terre, certains coups ennemis)
- [x] **Vices** : au seuil, le héros gagne un vice tiré parmi ceux du péché en cours (`vices.json`, statuts permanents à base de `StatModifier`)
- [x] Moyen de réduire la Corruption au hall (contre de l'or)
- [x] Tests : seuil et tirage du vice, sauvegarde de la Corruption, choix de tentation appliqués

**Acceptation :** un run traverse au moins une Tentation ; accepter a un coût visible qui suit le héros après le donjon.

### Phase 13 — Progression des héros et objets
- [x] **Niveaux** (`DESIGN.md` § 5) : expérience gagnée par donjon ; à chaque niveau, choix entre 2 améliorations (nouvelle compétence ou version améliorée d'une compétence)
- [x] **Objets à contrepartie** et **objets maudits** du péché (`DESIGN.md` § 6) : au moins 6 nouveaux objets, uniquement en données
- [x] **Méta-progression à la défaite** (`DESIGN.md` § 3) : une partie de l'or est conservée et des déblocages permanents au hall
- [x] Tests : gain d'expérience et passage de niveau, conservation partielle de l'or

**Acceptation :** deux runs avec les mêmes héros de départ peuvent mener à des équipes nettement différentes.

### Phase 14 — Contenu des péchés
- [x] **3 donjons par péché** (décidé, `DESIGN.md` § 3) : `dungeonsPerSin` à 3 dans `rules.json`, noms et intros des donjons de l'Avarice réduits à 3, migration des sauvegardes (`saveVersion`) pour un numéro de donjon déjà au-delà, tests de `encounters` et `run` adaptés
- [x] Par péché : au moins un monstre de soutien (soigne ou protège) et un monstre de l'arrière qui pose des statuts, en plus des monstres de base — fait pour l'Avarice ; les autres péchés suivent avec leur boss
- [x] Le Thésaurier revu (`DESIGN.md` § 8) : vol annoncé un tour à l'avance, appel de 2 Gobelins sous 50 % de PV ; déclencheur générique `onHpBelow` et effet `summon`, en données
- [x] Quelques rencontres composées à la main, mêlées au tirage par budget de menace
- [x] Les 6 autres boss et leurs mécaniques, leurs monstres, leurs tentations et leurs vices, et l'équilibrage du budget de menace sur toute la progression
  - [x] Paresse : la Torpeur (statut permanent, Éveil en passant son tour, sommeil réparateur sous 50 %), 5 monstres, 4 rencontres, 3 tentations, 3 vices, 2 objets maudits ; équilibrée au simulateur
  - [x] Gourmandise : l'Insatiable (Faim qui aspire les soins, Gavé qui la fait grandir, Engloutir qui dévore les consommables annoncés, Larves sous 50 %), 5 monstres, 4 rencontres, 3 tentations, 3 vices, 2 objets maudits ; renfort des monstres réglable par péché ; équilibrée au simulateur
  - [x] Orgueil : le Couronné (marque chaque round le héros qui a fait le plus de dégâts ; les ennemis le visent ; riposte contre lui), 5 monstres, 4 rencontres, 3 tentations, 3 vices, 2 objets maudits ; équilibré au simulateur
  - [x] Colère : le Furieux (chaque coup reçu lui donne +8 % d'AD, jusqu'à 8 piles ; il faut frapper fort mais rarement), 5 monstres, 4 rencontres, 3 tentations, 3 vices, 2 objets maudits ; équilibré au simulateur
  - [x] Envie : le Miroir (prend chaque round les bienfaits de l'équipe ; son Reflet rejoue la dernière compétence qu'on lui a lancée), 5 monstres, 4 rencontres, 3 tentations, 3 vices, 2 objets maudits ; équilibré au simulateur
  - [x] Luxure : la Charmeresse (son Baiser charme un héros, qui se bat pour elle pendant 2 tours ; une purification le libère), 5 monstres, 4 rencontres, 3 tentations, 3 vices, 2 objets maudits ; équilibrée au simulateur

### Phase 15 — Profondeur
- [ ] Critique, précision et esquive ; résistances aux statuts ; nouveaux héros

### Phase 16 — Manoir final
- [ ] À concevoir
