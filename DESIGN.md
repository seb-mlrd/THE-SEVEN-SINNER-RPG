# DESIGN.md — Document de game design

Référence pour le thème, les règles et la direction artistique. En cas de doute, ce document fait foi. Les points marqués **[À confirmer]** sont des choix provisoires.

---

## 1. Vision

Le joueur dirige une équipe de 4 héros au maximum, qui part d'un **hall** de préparation pour conquérir des donjons de plus en plus difficiles. Tous les 3 donjons, un **donjon boss** incarne l'un des **7 péchés capitaux**. Après les 7 péchés, l'équipe atteint le **manoir du boss final**.

**Piliers :**
1. **Tension tactique** : chaque combat demande de réfléchir aux positions, aux ressources et aux statuts.
2. **Choix risqués** : la carte force à arbitrer entre danger et récompense.
3. **Identité des péchés** : chaque boss change les règles du jeu, il n'est pas juste « un monstre avec plus de PV ».
4. **Préparation** : ce qu'on emporte depuis le hall (équipement, 8 cases d'inventaire) compte vraiment.

## 2. Ton

Dark fantasy grave et oppressante. Le monde est corrompu par les péchés. Les textes sont courts, sobres, un peu solennels. Pas d'humour parodique, pas de références modernes.

### Univers (voir `LORE.md` pour tous les textes)

- **Le Royaume de Valombre** : le monde du jeu. Le Seigneur du Manoir y a ouvert sept portes ; par chacune, un péché a pris chair et creusé sous terre un domaine à son image.
- **Le Hall des Pénitents** : une chapelle en ruine au bord du gouffre, dernier refuge que les péchés n'osent approcher. C'est le hall du jeu.
- **Les héros de départ** (un par classe ; prénom seul en combat, nom complet au hall) :
  - Aldric de Valcendre — Gardien, le Rempart
  - Corvin Maudrac — Lame, l'Écorcheur
  - Séverine Aubelune — Prêtresse, la Lanterne
  - Malachie Sombrecire — Arcaniste, l'Hérétique (se recrute dans une salle Compagnon)
- Les recrues suivantes tirent un prénom dans la réserve de leur classe et un nom de famille commun ou noble (« de + lieu », 1 sur 4), dans `heroes.json`.

## 3. Structure d'une partie

```
Hall → Donjon 1 → Donjon 2 → DONJON BOSS (péché 1)
     → Donjon 4 → Donjon 5 → DONJON BOSS (péché 2) → ... → 7 péchés → MANOIR FINAL
```

- 7 × 3 = 21 donjons, puis le manoir.
- Entre deux donjons, retour au hall (équiper, réorganiser l'inventaire, soigner).
- Ordre des péchés : fixe pour le MVP. **[À confirmer]** ordre aléatoire par run plus tard.

### Mort et méta-progression — [À confirmer]
Choix provisoire pour le MVP : si toute l'équipe meurt, le run est perdu, l'inventaire du run est perdu et on revient au hall. L'or et les objets déjà rapportés au hall sont conservés. La progression (numéro du prochain donjon) recule au dernier boss vaincu.

**Proposition après le MVP [À confirmer]** : une défaite doit laisser quelque chose, sinon recommencer jusqu'à 4 donjons décourage. À la défaite, **50 % de l'or du run** est rapporté au hall. Des jalons (premier boss vaincu, premier donjon terminé sans héros à terre, etc.) débloquent des **améliorations permanentes du hall** : un emplacement de boutique en plus, une recrue disponible au hall, une case de coffre supplémentaire.

### Durée de la progression — décidé
**3 donjons par péché** (2 normaux et le donjon boss), soit 21 donjons puis le manoir. Les donjons gardent 10 étages. Raison : 5 donjons par péché, avec 3 à 5 types de monstres, faisaient environ 40 combats contre les mêmes ennemis avant chaque boss.

Appliqué (phase 14) : `dungeonsPerSin` vaut 3. Les donjons de l'Avarice sont les Caves du Thésaurier, la Galerie des Créances et la Salle du Trésor. Les sauvegardes d'avant (version 1) sont converties : chaque donjon garde son péché, les donjons 1-2 deviennent le 1er, 3-4 le 2e, et le donjon boss reste le boss.

## 4. Carte d'un donjon (style Slay the Spire)

- **10 étages** organisés en graphe orienté de bas en haut.
- Étage 1 : 1 salle de départ. Étages 2 à 9 : 2 ou 3 salles chacun. Étage 10 : 1 salle finale (combat d'élite, ou le boss dans un donjon boss).
- Chaque salle est reliée à 1 ou 2 salles de l'étage suivant. Les chemins peuvent se croiser mais jamais revenir en arrière. Toute salle doit être accessible et mener à la salle finale.
- Le joueur voit toute la carte et le type de chaque salle dès l'entrée.

### Types de salles

| Type | Effet | Poids indicatif |
|---|---|---|
| Monstres | Combat contre 1 à 4 ennemis, loot à la victoire | 50 % |
| Loot | Coffre : or et/ou objets | 20 % |
| Soin | Soigne l'équipe (PV et mana) de X % | 15 % |
| Compagnon | Recrute un héros si l'équipe en compte moins de 4 ; sinon, propose un bonus | 15 % |
| Tentation *(après le MVP)* | Un choix propre au péché : gros gain contre un coût (voir ci-dessous) | — |

Avec les Tentations, poids proposés **[À confirmer]** : Monstres 45 %, Trésor 15 %, Soin 15 %, Compagnon 10 %, Tentation 15 %.

Contraintes : pas deux salles de soin consécutives sur un même chemin, au moins une salle de soin accessible avant l'étage 10.

### Salles Tentation (après le MVP) — [À confirmer]
Elles servent le pilier 2 (choix risqués) et le pilier 3 (identité des péchés). Le joueur lit un texte court et choisit entre 2 ou 3 options, dont toujours « Passer son chemin ». Accepter rapporte beaucoup (or, objet rare, soin complet) contre un coût : Corruption (§ 11), malus pour quelques combats, perte de PV ou d'objet, ou combat imprévu. Chaque option est une liste d'`Effect` génériques dans `temptations.json` ; une tentation n'apparaît que dans les donjons de son péché.

Exemples pour l'Avarice :
- **Le gisant aux pièces** : prendre l'or (+60 or, +25 Corruption pour un héros choisi) ou passer.
- **Le coffre scellé** : l'ouvrir (un objet maudit, ou une Mimique 1 fois sur 3) ou passer.
- **La balance du changeur** : donner 30 % de ses PV max (un héros) contre un équipement tiré au hasard, ou passer.

### Difficulté
Chaque combat dispose d'un **budget de menace** qui augmente avec le numéro du donjon et l'étage. Chaque monstre a un coût. Le générateur tire des monstres jusqu'à épuiser le budget, avec 4 ennemis au maximum.

## 5. Personnages

### Équipe
4 héros au maximum, placés en **positions 1 à 4** (1 = à l'avant, 4 = à l'arrière). On choisit l'ordre au hall et on peut le modifier entre deux combats.

### Rôles (MVP)

| Héros (provisoire) | Rôle | Position idéale | Profil |
|---|---|---|---|
| Gardien | Tank | 1 | PV et défense élevés, provocation |
| Lame | DPS physique | 1–2 | AD élevée, saignement |
| Prêtresse | Soigneur | 3–4 | AP, soins, purification |
| Arcaniste | Mage | 3–4 | AP élevée, dégâts de zone, poison ou brûlure |

### Stats

| Stat | Rôle |
|---|---|
| maxHp / hp | Points de vie (0 = mort) |
| maxMana / mana | Ressource dépensée par les compétences |
| ad | Attack Damage : dégâts physiques |
| ap | Ability Power : puissance des sorts et des soins |
| defense | Réduit les dégâts physiques |
| magicRes | Réduit les dégâts magiques |
| speed | Ordre des tours |

Après le MVP : critique, précision et esquive, résistances aux statuts.

Ressource des sorts : la **mana**. **[À confirmer]** On pourra ajouter des temps de recharge sur certaines compétences.

### Calcul des stats
`stat finale = (base + somme des bonus fixes) × (1 + somme des pourcentages / 100)`
Sources des modificateurs : équipement porté et statuts de type `modifier` actifs.

### Niveaux (après le MVP) — [À confirmer]
Sans progression des héros, un Gardien reste le même Gardien pendant toute la partie. Proposition :
- Chaque héros gagne de l'expérience à la fin d'un donjon (davantage s'il est resté debout). Niveau maximum : 10.
- À chaque niveau : un petit gain de stats fixe propre à la classe (`growth` dans `heroes.json`), puis **un choix entre 2 améliorations** tirées dans la réserve de la classe : une nouvelle compétence, ou une version améliorée d'une compétence connue (ratio, coût, statut ajouté).
- Un héros a au plus 4 compétences actives, choisies au hall.

## 6. Équipement et inventaire

### Emplacements d'équipement (par héros)
`helmet` (casque), `chest` (plastron), `arm1` et `arm2` (gantelets ou bracelets, orientés AP), `legs` (pantalon), `weapon` (arme), `shield` (bouclier).
Un objet de type `arm` peut aller dans `arm1` ou `arm2`.

### Inventaire de run
- **8 cases** partagées par l'équipe, emportées dans le donjon.
- Les objets peuvent s'empiler jusqu'à leur `maxStack` **par case**. Un objet peut occuper plusieurs cases. **[À confirmer]** On pourra passer à une limite globale par objet.
- Les équipements ont `maxStack = 1`.
- Quand l'inventaire est plein, le loot propose de jeter ou remplacer un objet.

### Objets à contrepartie et objets maudits (après le MVP) — [À confirmer]
Les objets du MVP ne donnent que des bonus fixes : le meilleur choix est toujours évident. Proposition :
- **Objets à contrepartie** : un bonus fort et un malus (par exemple « Lame de l'usurier » : +5 AD, −3 défense). Uniquement avec des `StatModifier` négatifs.
- **Objets maudits** propres à chaque péché, trouvés surtout dans les Tentations : très puissants, mais ils donnent de la Corruption (§ 11) à leur porteur à chaque combat. Exemple pour l'Avarice : « Bourse sans fond », +25 % d'or gagné, +5 Corruption par combat.
- Chaque objet reçoit un `price` pour la boutique (§ 9).

## 7. Combat

- **Tour par tour**. Au début de chaque round, l'ordre des tours est calculé : `speed + 1d4`, du plus haut au plus bas, ennemis et héros mélangés.
- Au début du tour d'une unité : application de ses statuts (dégâts et soins sur la durée), décompte de leur durée, puis vérification de l'étourdissement (une unité étourdie passe son tour).
- Pendant son tour, une unité peut : **utiliser une compétence**, **utiliser un objet** de l'inventaire (héros seulement), **changer de position** avec un allié voisin, ou **passer**.
- Chaque compétence précise les positions depuis lesquelles on peut l'utiliser (`usableFrom`), les positions ciblables (`targets`), si elle touche une zone (`aoe`) et son coût en mana.
- Quand une unité meurt, les unités derrière elle avancent d'une position.
- Fin du combat quand un camp est entièrement mort.

### Formule de dégâts
```
brut     = stat_de_scaling × ratio
réduction = defense (physique) ou magicRes (magique)
dégâts   = round(brut × 100 / (100 + réduction)), minimum 1
```

### Statuts
`dot` (dégâts sur la durée : poison, saignement, brûlure), `hot` (régénération), `modifier` (bonus ou malus de stats), `stun` (passe son tour).
La puissance d'un statut est calculée **au moment où il est posé**. Les statuts cumulables s'additionnent jusqu'à `maxStacks` ; sinon, un nouveau statut identique remplace l'ancien et sa durée repart à zéro.

### IA ennemie (MVP)
Elle choisit au hasard parmi les compétences utilisables, en préférant les cibles à PV bas. Elle cible le héros qui a posé une provocation, s'il y en a un.

### Intentions ennemies (après le MVP) — [À confirmer]
Une IA au hasard est imprévisible : le joueur ne peut rien anticiper. Proposition :
- Au début de chaque round, après le calcul de l'ordre des tours, chaque ennemi choisit son action (compétence et cible) avec l'IA habituelle.
- Cette **intention** est affichée au-dessus de lui : une icône (attaque, zone, statut, soin, déplacement) et la cible visée.
- À son tour, l'ennemi joue son intention. Si elle n'est plus possible (cible morte, ennemi déplacé hors de `usableFrom`, provocation posée entre-temps), il choisit de nouveau.
- Le tirage passe par la RNG du combat : même seed, mêmes intentions.

Le joueur peut ainsi contrer une intention : tuer l'ennemi, l'étourdir, le déplacer, ou provoquer pour détourner un coup.

### Déplacements (après le MVP) — [À confirmer]
Pour que les positions comptent (pilier 1), deux nouveaux effets :
- `push` : recule la cible de N positions ; les unités dépassées avancent d'une case.
- `pull` : avance la cible de N positions ; les unités dépassées reculent d'une case.

Une unité ne sort jamais des positions 1 à 4. Les boss sont immobiles (`immovable`). Exemple : tirer un Squelette mineur à l'avant le prive de son arbalète ; repousser la Mimique hors de la position 1 l'empêche de mordre.

## 8. Les 7 péchés — boss

Chaque boss impose une **règle** qui modifie le combat. Les 2 donjons avant un boss annoncent son thème : monstres liés, statuts associés, nom et ambiance des salles.

| Péché | Boss (nom provisoire) | Mécanique |
|---|---|---|
| Avarice | Le Thésaurier | Vole un objet de l'inventaire à chaque tour ; le tuer rend les objets volés. **Boss du MVP.** |
| Paresse | La Torpeur | Toute l'équipe subit −30 % de vitesse ; les héros qui passent leur tour gagnent un bonus. |
| Gourmandise | L'Insatiable | Dévore les potions et les soins (vole les soins reçus, consomme des objets) et grandit à chaque fois. |
| Orgueil | Le Couronné | Punit le héros qui a fait le plus de dégâts au tour précédent (riposte, marque). |
| Colère | Le Furieux | Gagne de l'AD à chaque coup reçu ; il faut le frapper fort mais rarement. |
| Envie | Le Miroir | Copie les buffs de l'équipe et imite la dernière compétence utilisée contre lui. |
| Luxure | La Charmeresse | Charme un héros, qui se bat pour le boss pendant 2 tours. |

Le boss final et le manoir ne sont pas encore conçus (hors périmètre pour l'instant).

**Le Thésaurier revu (après le MVP) [À confirmer]** : voler un objet à chaque tour, sans prévenir, punit sans laisser de réponse. Proposition :
- Le vol devient une **intention** (§ 7) : il annonce l'objet qu'il convoite et le vole à son tour. Le joueur peut l'utiliser avant.
- Sous 50 % de PV, il appelle 2 Gobelins thésauriseurs : nouveau déclencheur générique `onHpBelow` et nouvel effet `summon`, en données.
- Tout est toujours rendu à sa mort.

### Monstres de l'Avarice (donjons du premier péché)

Les donjons d'un péché ne tirent que les monstres de ce péché. Tant qu'un péché n'a pas de monstres, ses donjons utilisent tous les monstres normaux.

| Monstre | Rôle | Positions | Profil |
|---|---|---|---|
| Gobelin thésauriseur | Corps à corps | 1–2 | Rapide et fragile ; frappe avec sa bourse lestée, coups bas qui font saigner. Laisse plus d'or que les autres. |
| Mimique | Corps à corps | 1 | Coffre vivant à gros PV, lent ; morsure puissante, son couvercle peut étourdir. |
| Squelette mineur | Distance (arbalète) | 3–4 | Squelette qui prélève son dû à coups de carreaux ; coup de crosse faible s'il est poussé devant. |
| Prêteur sur gages | Soutien | 2–3 | Soigne un allié (Remise de dette) ou le protège (Caution : statut Rempart, +30 % défense, +20 % résistance magique) ; registre au corps à corps. |
| Huissier spectral | Arrière, statuts | 3–4 | Sommation : dégâts magiques et Affaibli (−25 % AD et AP) ; Fièvre de l'or : Brûlure. |

Le Prêteur sur gages et l'Huissier spectral (phase 14) donnent une vraie question de cible : le soigneur derrière le Gobelin, ou l'Huissier à l'arrière qui affaiblit. Chaque autre péché aura aussi son monstre de soutien et son monstre de l'arrière.

### La Paresse (donjons 4 à 6) — phase 14 [À confirmer]

**La Torpeur** (boss du donjon 6) :
- Dès le début du combat, toute l'équipe reçoit le statut **Torpeur** : −30 % de vitesse, **permanent**. Il ne s'écoule pas, et la purification ne le retire pas : c'est la règle du combat.
- **Passer son tour** sous Torpeur donne l'**Éveil** : +50 % d'AD et d'AP, +100 % de vitesse pendant 2 tours, et +10 de mana. Le bouton « Passer » devient « Passer (Éveil) ». Le joueur choisit donc entre agir tout de suite, ralenti, ou perdre un tour pour frapper fort deux fois.
- Compétences : Écrasement lent (physique, positions 1-2), Bâillement (magique sur toute l'équipe, peut engourdir, 5 de Corruption), Berceuse funèbre (magique sur une cible, peut étourdir).
- Sous 50 % de PV, elle **se rendort à moitié** : Régénération et Rempart sur elle-même. Il faut alors la finir vite.
- Briques génériques ajoutées : `permanent` et `onPass` sur les statuts ; `onCombatStart` sur les monstres (cible : lui-même, ses alliés ou l'équipe adverse).

| Monstre | Rôle | Positions | Profil |
|---|---|---|---|
| Somnambule | Corps à corps | 1–2 | Lent, assez solide ; Étreinte molle, Affaissement qui peut engourdir (−40 % de vitesse). |
| Limace de suie | Corps à corps | 1–2 | Très lente, bonne défense ; Bave de suie (poison), Reptation (engourdit souvent). |
| Frère berceur | Soutien | 2–3 | Berceuse (Régénération sur un allié), Couverture (Rempart) ; coup de cierge faible. |
| Fileuse de brume | Arrière, statuts | 3–4 | Brume soporifique (engourdit le premier rang), Fil de sommeil (peut étourdir n'importe qui) ; griffe faible si on la pousse devant. |
| Gisant éveillé | Tank (rencontre « élite ») | 1 | Statue de marbre : gros PV, grosse défense, vitesse 1 ; Poing de pierre, Pesanteur (zone, engourdit). |

Tentations : le lit de plumes, la cloche muette, le sablier arrêté (se reposer soigne, mais corrompt). Vices : Indolent, Somnolent, Apathique. Objets maudits : Linceul du dormeur, Oreiller de plomb (tirés dans le sablier).

### La Gourmandise (donjons 7 à 9) — phase 14 [À confirmer]

**L'Insatiable** (boss du donjon 9) :
- Dès le début du combat, toute l'équipe reçoit la **Faim** (permanente, non purifiable) : l'Insatiable aspire **40 %** de chaque soin reçu par un héros (compétence, potion ou régénération), et gagne une pile de **Gavé** à chaque fois.
- **Gavé** : +6 % d'AD et d'AP, +4 % de PV max par pile, 6 piles au plus, pour tout le combat. Soigner pendant ce combat coûte donc deux fois : il faut frapper fort plutôt que tenir.
- **Engloutir** : elle avale le **consommable le plus cher** du sac (perdu pour de bon, jamais rendu), se soigne de 15 PV et gagne une pile de Gavé. C'est annoncé un tour à l'avance (« Dévorera : … ») : on peut boire la potion avant. Sans consommable, elle ne le tente pas.
- Autres compétences : Morsure vorace (physique, positions 1-2), Haleine putride (magique sur toute l'équipe, peut donner la Nausée, 5 de Corruption).
- Sous 50 % de PV, deux **Larves gloutonnes** sortent de ses plis.
- Briques génériques ajoutées : `healSiphon` sur les statuts (part des soins détournée vers le poseur, effets `onSiphon`), effet `devourItem` (avec `onDevour` sur le dévoreur).

| Monstre | Rôle | Positions | Profil |
|---|---|---|---|
| Goinfre | Corps à corps | 1–2 | Coup de panse (peut repousser), Morsure goulue (saignement). |
| Larve gloutonne | Corps à corps | 1–2 | Rapide et fragile ; Succion (poison). Renfort de l'Insatiable. |
| Cuisinier damné | Soutien | 2–3 | Ragoût infâme (soin), Festin (Rage sur un allié) ; coup de louche faible. |
| Essaim de mouches | Arrière, statuts | 3–4 | Nuée bourdonnante (zone, Nausée : −20 % défense et résistance magique), Piqûre infectée (poison). |
| Panse ambulante | Tank | 1 | Gros PV, vitesse 1 ; Écrasement ventru, Régurgitation (zone, Nausée). |

Tentations : le banquet abandonné, le garde-manger scellé, le chaudron. Vices : Glouton, Vorace, Repu. Objets maudits : Ceinture de l'ogre, Coupe du festin (tirés dans le chaudron).

### L'Orgueil (donjons 10 à 12) — phase 14 [À confirmer]

**Le Couronné** (boss du donjon 12) :
- Au **début de chaque round**, il **marque** le héros qui a fait le plus de dégâts au round précédent (statuts compris ; personne au round 1, ni si aucun héros n'a frappé).
- **Marqué** (1 round) : les ennemis le visent **en priorité** (l'IA choisit d'abord une cible marquée, puis les PV les plus bas) et il encaisse plus (−20 % de défense et de résistance magique).
- **Superbe** (permanent, sur le Couronné) : il **riposte** à chaque coup que lui porte un héros marqué (40 % de son AD). Une riposte n'en déclenche jamais une autre.
- Le joueur répartit donc ses dégâts, ou fait changer de rôle le héros marqué pour un round : protéger, soigner, échanger de place, plutôt que frapper.
- Compétences : Sentence (physique, positions 1-2), Décret (magique sur toute l'équipe, peut affaiblir, 5 de Corruption), Génuflexion (magique sur une cible, peut étourdir).
- Sous 50 % de PV, l'orgueil blessé : Rage et Rempart sur lui-même.
- Briques génériques ajoutées : déclencheur `onRoundStart` sur les monstres ; cible de règle `topDamageFoe` ; statut de type `mark` ; `riposte` sur les statuts (avec `against` : seulement contre un attaquant qui porte ce statut).

| Monstre | Rôle | Positions | Profil |
|---|---|---|---|
| Chevalier vaniteux | Corps à corps | 1–2 | Estoc dédaigneux ; Garde hautaine (Rempart sur lui-même). |
| Duelliste déchu | Corps à corps, rapide | 1–2 | Fente (saignement, jusqu'à la position 3), Botte secrète (gros coup depuis la position 1). |
| Héraut couronné | Soutien | 2–3 | Fanfare (Rage sur un allié), Éloge (soin) ; coup de hampe faible. |
| Juge d'argent | Arrière, statuts | 3–4 | Condamnation (Marqué : tous les ennemis le visent), Mépris (zone, Affaibli). |
| Statue de gloire | Tank | 1 | Très grosse défense, vitesse 1 ; Coup de socle, Éclat de marbre (zone, peut étourdir). |

Tentations : le trône vide, la galerie des portraits, la statue du vainqueur. Vices : Vaniteux, Hautain, Orgueilleux. Objets maudits : Couronne usurpée, Miroir de poche (tirés sur le trône vide).

### La Colère (donjons 13 à 15) — phase 14 [À confirmer]

**Le Furieux** (boss du donjon 15) :
- **Fureur** (permanent, posé au début du combat) : chaque coup qui le touche lui donne une pile de **Colère montante** (+8 % d'AD par pile, 8 piles au plus, pour tout le combat). Une attaque de zone compte une fois par cible touchée ; les dégâts sur la durée (brûlure, saignement, poison) ne comptent pas.
- Le joueur doit donc frapper **fort mais rarement** : regrouper ses dégâts sur peu de gros coups, préférer les dégâts sur la durée, et éviter les petites attaques multiples.
- Compétences : Déferlement (gros coup physique), Carnage (zone, 5 de Corruption), Provocation brutale (coup léger qui peut rendre **Emporté** : +20 % d'attaque, −30 % de défense).
- Sous 50 % de PV : Rage (4 tours). Inamovible.
- Brique générique ajoutée : `onDamaged` sur les statuts (effets appliqués au porteur à chaque coup reçu de plus de 0 dégât).

| Monstre | Rôle | Positions | Profil |
|---|---|---|---|
| Écorché furieux | Corps à corps | 1–2 | Coup rageur ; Hurlement (Rage sur lui-même). |
| Molosse enragé | Corps à corps, rapide | 1–2 | Morsure sauvage (saignement), Croc déchirant. |
| Prêtre de la rage | Soutien | 2–3 | Sermon ardent (Rage sur un allié), Cautérisation (soin) ; coup d'encensoir faible. |
| Incendiaire | Arrière, statuts | 3–4 | Brandon (brûlure), Invective (Emporté) ; coup de torche. |
| Colosse de braise | Tank | 1 | Gros PV, vitesse 2 ; Poing brûlant (brûlure), Onde de choc (zone, peut repousser). |

Tentations : l'arène sanglante, la forge des rancœurs, le tambour de guerre. Vices : Irascible, Brutal, Rancunier. Objets maudits : Gantelet de rage, Masque de fureur.

### L'Envie (donjons 16 à 18) — phase 14 [À confirmer]

**Le Miroir** (boss du donjon 18) :
- **Reflet** (permanent, posé au début du combat, pour l'infobulle) : il rappelle ses deux règles.
- Au **début de chaque round**, il **prend les bienfaits** que porte l'équipe : chaque statut bénéfique d'un héros qu'il n'a pas déjà, avec sa durée restante et ses piles. Le héros garde le sien. Ni les règles de boss (permanents), ni les provocations, ni les marques.
- **Reflet** (compétence) : il rejoue sur un héros la **dernière compétence qu'un héros lui a lancée**, avec ses propres stats. S'il n'a encore rien reçu, il frappe de son éclat (dégâts magiques).
- Le joueur doit donc choisir ses bienfaits (poser Rage ou Rempart juste avant de frapper, pas pour tout le combat), et finir par une compétence faible ou sans danger avant le tour du Miroir.
- Autres compétences : Éclats (zone, 5 de Corruption), Regard jaloux (peut rendre **Jaloux** : −15 % d'attaque et de puissance).
- Sous 50 % de PV : Rage (4 tours). Inamovible.
- Briques génériques ajoutées : effets `copyBuffs` (le lanceur prend les bienfaits de la cible) et `mimic` (rejoue la dernière compétence reçue d'un adversaire, `otherwise` sinon) ; l'état de combat retient `lastSkillTaken`. Le Contrefait et le Guetteur s'en servent aussi.

| Monstre | Rôle | Positions | Profil |
|---|---|---|---|
| Envieux défiguré | Corps à corps | 1–2 | Griffure envieuse (Jalousie), Coup amer. |
| Contrefait | Corps à corps | 1–2 | Contrefaçon (rejoue la dernière compétence reçue), Coup en traître (saignement). |
| Commère | Soutien | 2–3 | Murmure perfide (Jalousie), Consolation hypocrite (soin) ; coup de canne faible. |
| Guetteur | Arrière, statuts | 3–4 | Regard d'envie (prend les bienfaits de la cible), Œil venimeux (poison). |
| Colosse de bile | Tank | 1 | Gros PV, vitesse 2 ; Poing aigre, Crachat de bile (zone, poison). |

Tentations : le jardin du voisin, la galerie des visages, la lettre anonyme. Vices : Jaloux, Médisant, Insatisfait. Objets maudits : Bague volée, Visage d'emprunt (tirés dans la galerie des visages).

### La Luxure (donjons 19 à 21) — phase 14 [À confirmer]

**La Charmeresse** (boss du donjon 21) :
- **Baiser** (15 de mana) : elle **charme** un héros pendant 2 tours.
- **Charmé** : le héros se bat pour l'ennemi. Ses tours sont joués par l'IA : ses attaques visent ses alliés (jamais lui-même), ses soins vont aux ennemis. Les ennemis ne le visent plus. Comme l'étourdissement, le charme est lu au début de son tour, avant le décompte : 2 tours, ce sont 2 tours joués pour l'ennemi. Une **purification** le libère.
- Le joueur protège donc ses soigneurs (une purification à portée), et peut éloigner ou laisser souffrir le héros charmé plutôt que de le frapper.
- Autres compétences : Caresse d'épines (dégâts magiques), Parfum enivrant (zone, peut donner **Langueur** : −25 % de vitesse, −15 % de défense ; 5 de Corruption).
- Sous 50 % de PV : Rage (4 tours). Inamovible.
- Brique générique ajoutée : statut de type `charm`. Le ciblage lit le camp pour lequel une unité se bat (`fightsFor`), pas sa ligne. La Courtisane masquée peut aussi charmer (Œillade : 40 %, 1 tour).

| Monstre | Rôle | Positions | Profil |
|---|---|---|---|
| Amant transi | Corps à corps | 1–2 | Étreinte désespérée, Baiser amer (Langueur). |
| Courtisane masquée | Corps à corps, rapide | 1–2 | Dague de jarretière (saignement), Œillade (peut charmer 1 tour). |
| Entremetteuse | Soutien | 2–3 | Philtre (soin), Ivresse (Rage sur un allié) ; coup d'éventail faible. |
| Sirène des bains | Arrière, statuts | 3–4 | Chant langoureux (zone, Langueur), Appel des bains (tire d'une case). |
| Gardien du boudoir | Tank | 1 | Grosse défense, vitesse 2 ; Masse dorée, Garde jalouse (Provocation sur lui-même). |

Tentations : le boudoir entrouvert, les bains de musc, la lettre parfumée. Vices : Lascif, Volage, Possessif. Objets maudits : Ruban de soie, Masque de velours (tirés dans les bains de musc).

## 9. Hall

- Voir et équiper ses héros (glisser-déposer ou clic depuis le coffre du hall).
- Organiser l'ordre de l'équipe (positions 1 à 4).
- Préparer l'inventaire de run (8 cases) depuis le coffre du hall.
- Lancer le prochain donjon (affiche le numéro et le péché à venir).
- Après le MVP : boutique, recrutement, améliorations permanentes.

### Boutique (après le MVP) — [À confirmer]
Dans le MVP, l'or s'accumule sans usage. Proposition :
- 6 emplacements : 3 consommables toujours en vente, 3 équipements tirés avec la seed à chaque retour au hall.
- Prix dans les données (`price` dans `items.json`). Revente au hall à 50 % du prix.
- Service : réduire la Corruption d'un héros (§ 11) contre de l'or, à un prix qui augmente à chaque achat.

## 10. Direction artistique

- **Pixel art dark fantasy**, palette sombre et désaturée : bruns, gris froids, rouges sang, avec des accents dorés pour le loot et une couleur dominante propre à chaque péché.
- **Une palette unique** pour tout le jeu, choisie sur Lospec (à fixer en phase Graphismes), avec un maximum de 32 couleurs.
- **Résolution interne 640×360**, agrandie en nombres entiers (`pixelArt: true`, `roundPixels: true`). Aucun lissage.
- Tailles : héros et monstres en 64×64, boss en 96×96 ou 128×128, icônes d'objets et de statuts en 32×32, tuiles en 16×16.
- Vue de combat **de côté** : héros à gauche (position 1 au centre), ennemis à droite, comme dans Darkest Dungeon.
- Une police pixel lisible pour l'interface, une autre plus gothique réservée aux titres.
- Couleurs de péché (indicatives) : Orgueil violet, Avarice or, Luxure rose sombre, Envie vert, Gourmandise orange, Colère rouge, Paresse bleu-gris.
- Avant la phase Graphismes : uniquement des placeholders (rectangles de couleur selon le rôle, texte du nom, barres PV et mana).

## 11. Corruption et vices (après le MVP) — [À confirmer]

La mécanique propre au jeu : les péchés rongent les héros. Elle relie la carte (Tentations), les combats et les péchés, et donne des conséquences durables sans mort définitive.

- Chaque héros a une jauge de **Corruption** de 0 à 100, conservée entre les donjons et dans la sauvegarde.
- **Sources** : accepter certaines tentations (§ 4), porter un objet maudit (§ 6), tomber à 0 PV (+15), certaines compétences ennemies du péché.
- **À 100** : le héros gagne un **vice** tiré parmi ceux du péché du donjon en cours, puis la jauge retombe à 0.
- Un **vice** est un statut permanent fait de `StatModifier`, avec un malus et un petit bonus. Exemple pour l'Avarice : « Cupide », +20 % d'or rapporté, −10 % de PV max. Il est décrit dans `vices.json`.
- Un héros a au plus **2 vices** ; au-delà, sa jauge reste bloquée à 100. Les vices ne s'effacent pas.
- Au hall, la boutique (§ 9) peut réduire la Corruption contre de l'or.

- **Implémentation (phase 12)** : voir § 12, « Corruption et vices ».

## 12. Décisions à confirmer

Claude Code ajoute ici chaque choix qu'il a dû faire sans indication.

- [ ] Méta-progression à la mort (voir § 3)
- [ ] Limite de pile par case ou globale (voir § 6)
- [ ] Temps de recharge en plus de la mana (voir § 5)
- [ ] Ordre des péchés fixe ou aléatoire (voir § 3)

Propositions issues de l'analyse du MVP (phases 10 à 14 de `PLAN.md`) :

- [x] **Durée de la progression** : 3 donjons par péché, 10 étages chacun (§ 3) — validé
- [ ] **Méta-progression** : 50 % de l'or conservé à la défaite, améliorations permanentes du hall débloquées par des jalons (§ 3)
  - Implémentée (phase 13). Choix faits :
    - À la défaite, 50 % de l'or du run (arrondi à l'inférieur) rejoint le hall. Les héros gagnent aussi un peu d'expérience (40).
    - Les jalons sont décrits dans `milestones.json` : une condition (donjons finis, donjons finis sans héros à terre, défaites, péchés vaincus) et un bonus de hall permanent (équipement de plus chez le Colporteur, % d'or gardé à la défaite, % d'expérience). Il y a 5 jalons : Premier retour (+1 équipement), Ce qui reste des cendres (1re défaite : +25 % d'or gardé), Sans un mort (+20 % d'expérience), Vétérans (3 donjons : +10 % d'expérience), Le premier péché (+1 équipement).
    - Pas de recrue au hall ni de case de coffre en plus : le coffre est déjà illimité, et recruter au hall demande un écran à part. Ces bonus restent possibles plus tard, comme nouveaux types de `HallBonus`.
    - Les jalons se consultent depuis le bouton « Jalons » du hall ; un jalon atteint est annoncé dans le compte rendu de retour.
- [ ] **Salles Tentation** et nouveaux poids des salles (§ 4)
  - Implémentées (phase 12), avec les poids proposés (Monstres 45, Trésor 15, Soin 15, Compagnon 10, Tentation 15). Choix faits :
    - Les choix sont décrits dans `temptations.json` avec un type d'effet à part, `RunEffect` (or, Corruption, % de PV, objets tirés, objet précis, combat imprévu), et non avec les `Effect` de combat : ces effets s'appliquent hors combat, à l'état du run, sans lanceur ni cible en combat.
    - Un choix qui coûte de la Corruption ou des PV demande de désigner un héros encore debout. Le coût est visible au survol du choix ; un risque n'annonce que sa chance (« Un risque : 33 % »), pas son issue.
    - Le risque est tiré avec la seed de la salle : recharger ne change pas l'issue.
    - Un péché sans tentation écrite transforme la salle en coffre.
    - Le combat imprévu (la Mimique du coffre scellé) se joue dans la salle, et ses récompenses suivent la règle d'un combat ordinaire.
    - Le joueur garde l'objet du coffre scellé et de la balance dans son sac ; il n'y a pas encore d'objet maudit (phase 13), le coffre donne donc un équipement tiré au hasard, plus 10 de Corruption.
- [ ] **Niveaux** : niveau max 10, choix entre 2 améliorations par niveau, 4 compétences actives au plus (§ 5)
  - Implémentés (phase 13). Chiffres dans `rules.json` (`progression`), provisoires. Choix faits :
    - Expérience à la fin d'un donjon : 100 par héros de l'équipe, +50 s'il est resté debout ; 40 à la défaite. Seuils cumulés 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700 (niveau 10 vers le 18e donjon).
    - Le niveau se déduit de l'expérience. Chaque niveau au-delà du premier ajoute la croissance de la classe (`growth`), par exemple +5 PV, +1 AD, +2 défense, +1 résistance magique pour le Gardien.
    - Le choix d'amélioration se fait au hall, dans l'écran « Compétences » ouvert depuis la fiche du héros (le bouton est signalé quand un choix attend). Les 2 améliorations proposées sont tirées avec la seed de la partie, du héros et du nombre d'améliorations déjà prises : recharger ne les change pas. Celle qui n'est pas prise peut revenir au niveau suivant.
    - Réserve de 5 améliorations par classe (`upgrades` dans `heroes.json`) : 3 versions améliorées de compétences de départ et 2 nouvelles compétences, dont une à partir du niveau 3. Elle s'épuise vers le niveau 6 ; les niveaux suivants ne donnent que la croissance de stats tant que la réserve n'est pas agrandie.
    - Une version améliorée remplace l'ancienne compétence, à la même place parmi les compétences actives. Une nouvelle compétence devient active s'il reste une place, sinon le joueur choisit au hall laquelle retirer (4 actives au plus, 1 au moins, jamais pendant un run).
    - **Couteau lancé revient** comme nouvelle compétence de la Lame (3 mana, depuis 2-4).
    - Une recrue rejoint au niveau du héros le moins avancé de l'équipe, avec ses choix d'amélioration en attente.
    - **Montée en puissance des monstres** (nouvelle règle, `threat.monsterStatsPerDungeon`, revue en phase 14 : 18 %) : +9 % de PV max, AD et AP par donjon au-delà du premier, boss compris. Sans elle, les niveaux rendaient la campagne trop facile (97 % de réussite dans la simulation). Avec elle : 78 % (équipe de départ), 88 % (équipe à 4), et 76 % / 87 % en acceptant les tentations.
- [ ] **Objets à contrepartie et objets maudits**, prix des objets (§ 6)
  - Implémentés (phase 13), en données uniquement. Choix faits :
    - 4 objets à contrepartie, vendus par le Colporteur à partir du donjon 2 ou 3 et trouvables en coffre : Lame de l'usurier (+6 AD, −4 défense), Heaume avide (+14 PV, −2 vitesse), Bracelet de sang (+5 AP, −6 PV), Cuirasse de plomb (+9 défense, −2 vitesse).
    - 3 objets maudits de l'Avarice, jamais vendus ni tirés au hasard dans les coffres : Couronne du thésaurier, Anneau doré, Écu de l'avare. Ils donnent leur Corruption par un champ générique d'équipement, `onCombatStart` (effets appliqués au porteur au début de chaque combat), avec l'effet `corrupt` : +4 ou +5 par combat. Ils se revendent.
    - On les trouve dans le coffre scellé (tentation), qui donne désormais un objet maudit tiré dans une liste (`pool` de l'effet `loot`) et 5 de Corruption, ou la Mimique une fois sur 3.
    - « +25 % d'or gagné » (Bourse sans fond) n'existe pas : il n'y a pas de stat d'or.
- [ ] **Intentions ennemies** : choisies au début du round, nouveau choix si l'intention devient impossible (§ 7)
  - Implémenté (phase 10). Choix faits : une intention jouée, ou perdue (étourdissement, mort), disparaît aussitôt. La cible et les dégâts prévus sont recalculés à chaque affichage (buffs, morts) ; une compétence de zone affiche « → N cibles ». Le badge au-dessus de l'ennemi montre la famille d'action (Frappe, Frappe de zone, Maléfice, Soin, Renfort, Avance, Attend), les dégâts prévus et la cible. Au survol, l'infobulle détaille la compétence et les cibles sont encadrées. Les héros joués par l'IA (simulation) n'annoncent rien.
- [ ] **Déplacements** `push` et `pull`, boss immobiles (§ 7)
  - Implémenté (phase 10). Choix faits : les effets `push` et `pull` ont une `distance` et une `chance` facultative. Le déplacement est borné aux unités présentes dans la ligne : une unité seule ne bouge pas. Hors combat, il n'a aucun effet. Les boss sont marqués `immovable` dans `monsters.json`, et un déplacement raté ou bloqué s'écrit dans le journal. Les positions reprennent l'ordre de l'équipe au combat suivant, comme après un échange.
  - Contenu ajouté, chiffres provisoires : **Saisie** (Gardien, 5 mana, depuis 1-2, vise 2-4 : 50 % de l'AD et tire de 2 cases) et **Bousculade** (Gobelin thésauriseur, depuis 1-2, vise 1-2 : 50 % de l'AD et repousse d'1 case).
  - **Coup de botte** (Lame, 4 mana, depuis 1-2, vise 1-2 : 60 % de l'AD et repousse d'1 case) **remplace Couteau lancé** (décidé). Conséquence : la Lame n'a plus d'attaque depuis les positions 3-4 ; reléguée à l'arrière, elle ne peut que lancer Fureur ou échanger sa place. Couteau lancé pourra revenir comme amélioration au choix avec les niveaux (§ 5).
- [ ] **Thésaurier revu** : vol annoncé, appel de Gobelins sous 50 % de PV (§ 8)
  - Implémenté (phase 14). Choix faits :
    - Le vol n'est plus automatique à chaque tour : c'est une compétence, **Main avide** (40 % de l'AD et vol), choisie par l'IA comme les autres et annoncée en intention (« Convoite : Épée rouillée »). Le Thésaurier ne vole pas quand le sac est vide.
    - **Règle de convoitise** : le voleur prend toujours l'objet le plus cher du sac (le premier en cas d'égalité), une unité. C'est ce qui permet d'annoncer l'objet ; le joueur peut l'utiliser ou le laisser. Cette règle vaut pour tout `stealItem`.
    - Sous 50 % de PV, une fois par combat, il appelle 2 Gobelins thésauriseurs : déclencheur générique `onHpBelow` (monstres) et effet `summon`, en données. Les renforts arrivent à l'arrière de la ligne, sans dépasser 4 ennemis, avec les mêmes renforts de donjon ; ils agissent au round suivant et leur butin compte.
- [ ] **Monstres de soutien et de l'arrière** pour chaque péché (§ 8)
  - Avarice faite (phase 14) : Prêteur sur gages et Huissier spectral, chiffres provisoires ; deux statuts ajoutés, Affaibli et Brûlure.
- [ ] **Rencontres composées à la main** (phase 14) : `encounters.json`, 5 pour l'Avarice. Quand une salle tire ses monstres, une rencontre écrite du péché qui tient dans le budget de menace est choisie 3 fois sur 10 (`threat.handmadeChance`) ; sinon le tirage habituel. Les grosses rencontres n'apparaissent donc qu'aux budgets élevés (fin de donjon, élites, donjons suivants).
- [ ] **Route du péché au hall** : sous le titre du hall, les donjons du péché en cours jusqu'au boss (finis cochés, le prochain encadré à la couleur du péché, le boss marqué). Au survol, le nom et la phrase d'entrée du donjon. Les donjons sont désignés par leur numéro pour tenir sur une ligne.
- [ ] **Ressenti et son (phase 9)** : chiffres de dégâts rouges (physiques), violets (magiques), ocre (statuts) ; pause d'impact de 60 ms, 110 ms et secousse plus forte pour un coup qui retire au moins 20 % des PV max. Fondu au noir de 180 ms entre les écrans (les clics sont ignorés pendant le fondu). Effets sonores de remplacement synthétisés avec Web Audio, sans fichier : un fichier déclaré dans `assets/audio/manifest.json` (`sfx`) les remplace.
- [ ] **Réglage pour 3 donjons par péché** (phase 14) : la progression d'un péché tient désormais en 3 donjons au lieu de 5. Budget de menace +2,5 par donjon (au lieu de 1,2), monstres +18 % de PV, AD et AP par donjon (au lieu de 9 %). Simulation (500 campagnes jusqu'au Thésaurier) : 80 % de réussite pour l'équipe de départ (99 %, 97 %, 83 % par donjon), 89 % à 4 héros, 79 % en acceptant les tentations. Le premier donjon est très facile (99 %). Ces réglages devront être revus sur toute la progression quand les autres péchés existeront : les monstres gagnent 18 % par donjon de façon linéaire, les héros gagnent des niveaux de plus en plus lentement.
- [ ] **Corruption et vices** (§ 11)
  - Implémentés (phase 12). Chiffres dans `rules.json` (`corruption`), provisoires. Choix faits :
    - Au seuil (100), le surplus est perdu : la jauge repart de 0. Le vice est tiré parmi ceux du péché du donjon en cours que le héros n'a pas encore ; le tirage dépend de la seed de la partie, du héros et de son nombre de vices.
    - Sans vice possible (2 vices déjà, ou péché sans vice écrit), la jauge reste bloquée à 100.
    - Un vice ne modifie que des stats (`StatModifier`) : « +20 % d'or rapporté » n'existe pas comme stat. Les 3 vices de l'Avarice : **Cupide** (+15 % AD, −10 % PV max), **Avare** (+3 défense, −2 vitesse), **Usurier** (+3 AP, −8 PV max).
    - Sources en place : tentations, chute à 0 PV en combat (+15, appliqué à la fin du combat, victoire ou défaite), et l'effet de combat `corrupt` : la Pluie d'or fondu du Thésaurier donne +5 à chaque héros touché.
    - La Corruption reçue en combat est notée dans le journal, puis ajoutée à la jauge à la fin du combat ; le compte rendu de la salle (ou de la défaite) l'annonce.
    - Indulgences chez le Colporteur : −25 de Corruption pour un héros, prix 30 or puis +10 à chaque indulgence achetée (compteur global, jamais remis à zéro). Seuls les héros corrompus sont listés.
    - La jauge s'affiche sur la fiche du hall (vices et règle au survol) et sur la carte (« Corr. N » quand elle n'est pas nulle).
    - Simulation (`npm run sim -- --accept`, 500 campagnes, équipe de départ) : 79 % de campagnes réussies en passant les tentations, 77 % en les acceptant. Accepter rapporte environ +25 or et +0,6 équipement par donjon. En répartissant la Corruption, aucun héros n'atteint de vice en 5 donjons ; en la concentrant sur un héros, l'équipe a 0,36 vice en moyenne au boss.
- [ ] **Boutique** : 6 emplacements, revente à 50 %, service contre la Corruption (§ 9)
  - Implémentée (phase 11), sous le nom de « Colporteur », dans un écran à part ouvert depuis le hall. Choix faits :
    - Le stock d'équipement change quand un run commence, donc à chaque retour du gouffre, victoire ou défaite. Il est tiré selon `lootWeight`, sans doublon.
    - Le tirage se fait dans un **pool** (décidé). Il contient le set de base du Colporteur (`shop.baseEquipment` dans `rules.json`, aujourd'hui les 8 équipements du MVP), plus les équipements dont le `minDungeon` est atteint par le prochain donjon. Le pool grandit donc avec la progression. Un équipement qui n'est ni dans le set de base ni marqué `minDungeon` n'est jamais vendu (loot seulement), mais il se revend s'il a un prix.
    - Chaque équipement ne s'achète qu'une fois par passage au hall ; les consommables, sans limite. Les achats du passage sont sauvegardés (`shop` dans `GameState`), donc recharger ne renouvelle pas le stock.
    - Les achats vont au coffre du hall. On ne revend que depuis le coffre (pas l'équipement porté ni le sac), à 50 % du prix arrondi à l'inférieur.
    - Prix provisoires : potion 20, élixir 15, onguent 18 ; équipements de 45 à 70 (bâton d'ossements). Un donjon rapporte environ 100 à 150 or : à régler avec le script de simulation.
    - Le service contre la Corruption viendra avec la phase 12.
- [ ] **Récompenses de combat** (phase 11). Choix faits :
  - La salle finale (élite ou boss) donne **1 équipement garanti** en plus du butin des monstres (`loot.finalRoomEquipment` dans `rules.json`). Il est tiré selon `lootWeight` parmi les équipements.
  - `minDungeon` s'applique à **tout le butin** (coffres, tables de loot des monstres, bonus du Compagnon) : un objet de fin de partie ne tombe jamais avant son donjon.
  - Or des monstres, provisoire : Gobelin thésauriseur 8-14 (5-10 avant), il reste celui qui « laisse le plus d'or » par point de menace ; Mimique 12-22 (10-20), avec Jambières de mailles à 20 % (10 %) ; Squelette mineur 4-8 (3-6).
  - Première mesure, faite avant le script de simulation (donjon 1, 40 seeds, première salle accessible) : sur les donjons réussis, **111 → 138 or** en moyenne (88 à 192) et **1,5 → 2,6 équipements**, soit 2 à 3 achats chez le Colporteur. Le taux de victoire de l'IA ne change pas (30/40).
- [ ] **Corruption et vices** : jauge de 0 à 100, 2 vices au plus, vices permanents (§ 11)

Choix faits pendant le MVP (phases 0 à 8) :

- [ ] **Arrondi des stats** : la stat finale est arrondie à l'entier le plus proche (§ 5).
- [ ] **Régénération de mana** : +2 mana au début du tour de chaque unité (`rules.json`). Chaque héros a une compétence à 0 mana.
- [ ] **Cumul d'un statut** : une nouvelle pile remet la durée au maximum et la puissance devient celle du dernier lanceur.
- [ ] **Dégâts sur la durée** : réduits par la défense ou la résistance magique de la cible, avec la formule de dégâts habituelle.
- [ ] **Étourdissement** : l'unité vérifie l'étourdissement *avant* le décompte, sinon un étourdissement d'un tour n'aurait aucun effet.
- [ ] **Provocation** : nouveau type de statut `taunt` (+20 % de défense). Il s'applique aux deux camps : une compétence ennemie à cible unique doit viser un provocateur s'il est à portée. Les compétences de zone l'ignorent.
- [ ] **IA ennemie** : elle évite les soins quand personne n'est blessé et les buffs déjà actifs. Si elle n'a aucune compétence utilisable, elle avance d'une case, sinon elle passe son tour.
- [ ] **Salle de départ** : c'est un combat. Elle est reliée à *toutes* les salles de l'étage 2 (jusqu'à 3, exception à la règle « 1 ou 2 »).
- [ ] **« Au moins une salle de soin avant l'étage 10 »** : interprété comme au moins une salle de soin sur la carte, pas forcément sur chaque chemin.
- [ ] **Salle finale d'élite** : pas de monstre d'élite dédié. C'est un combat normal avec un budget de menace × 1,5.
- [ ] **Héros à 0 PV pendant un run** : il reste « à terre » jusqu'à la fin du run. Les salles de soin ne le relèvent pas, et il revient au hall avec tous ses PV. Pas de mort définitive.
- [ ] **Équipe de départ** : Gardien, Lame et Prêtresse. L'Arcaniste se recrute dans une salle Compagnon : la classe pas encore possédée en priorité, sinon un doublon.
- [ ] **Salle Compagnon avec une équipe pleine** : choix entre un soin complet et un objet tiré au hasard.
- [ ] **Or** : l'or gagné pendant un run n'est ajouté au hall qu'à la fin du donjon, et il est perdu en cas de défaite. L'inventaire de run est conservé après une victoire.
- [ ] **Sauvegarde** : uniquement au hall et à l'arrivée sur la carte. Recharger en plein combat ramène sur la carte avant la salle, dont le contenu est identique car il dépend de la seed.
- [ ] **Vol de l'Avarice** : effet générique `stealItem` dans `onTurnStart` du boss. Il vole 1 objet par tour, et tout est rendu à sa mort. Aucun code dans `core/bosses/`.
- [ ] **Donjons boss sans boss conçu** (donjon 10 et suivants) : la salle finale est une élite.
- [ ] **Équilibrage** : provisoire. Une simulation où l'IA joue les héros, sans objets, perd souvent sur les élites des donjons 2 à 4. Un joueur équipé devrait s'en sortir mieux.
- [ ] **Chiffres des monstres de l'Avarice** (provisoires) : Gobelin thésauriseur 26 PV, AD 9, vitesse 6, menace 2 ; Mimique 55 PV, AD 11, défense 12, vitesse 2, menace 4 ; Squelette mineur 22 PV, AD 10, vitesse 5, menace 2. Compétences : « Coup de bourse » et « Coup bas » (saignement 50 %) ; « Morsure du coffre » et « Couvercle brutal » (étourdissement 30 %) ; « Carreau d'arbalète » (positions 3–4, cible 1–4) et « Coup de crosse » (positions 1–2).
- [ ] **Noms des recrues** : la première recrue d'une classe est son héros de départ (Malachie Sombrecire pour l'Arcaniste). Les suivantes tirent leur nom avec la seed de la partie et leur uid, en évitant les prénoms et noms déjà portés. Seuls les héros de départ ont une biographie.
- [ ] **Biographie au hall** : affichée sous le sac, au centre du bas de l'écran (la fiche n'a pas la place).
- [ ] **Accueil et aide du hall** : réunis dans une seule fenêtre, montrée à la première visite, refermable.
- [ ] **Comptes rendus** (fin de donjon, défaite) : une fenêtre à l'arrivée au hall, au lieu d'une ligne de texte. La défaite ne rappelle plus que la progression recule.
- [ ] **Intro du donjon** : une fenêtre à la première ouverture de la carte du run ; rien n'est affiché pour un donjon sans nom écrit (donjons 6 et suivants).
- [ ] **Lettres de la carte** : T pour Trésor (salle de loot, renommée « Trésor »), C pour Compagnon.
- [ ] **Derniers mots du boss** : affichés comme description de l'écran de victoire ; « L'Avarice est vaincue. Il en reste six. » apparaît dans le compte rendu du hall.
- [ ] **Titre** : « The Seven Sinners » (anglais conservé).
- [ ] **Placement dans les rencontres** : chaque monstre déclare ses positions. Le générateur ne tire pas un monstre s'il n'a plus de place à ses positions (donc un seul Mimique par combat, au plus deux monstres de corps à corps strict), puis range les monstres de l'avant vers l'arrière.
- [ ] **Musique** : l'écran titre joue la musique du hall. Après le jingle de victoire, l'écran de récompenses reprend la musique du donjon ; après celui de défaite, le hall reprend sa musique. La carte et les salles hors combat partagent la musique du donjon. La musique d'un boss est liée à son id dans `assets/audio/manifest.json`.
- [ ] **Simulation d'équilibrage** (`npm run sim`, phase 11). Ce que joue le simulateur :
  - des campagnes complètes (donjons 1 à 5 par défaut), avec un chemin tiré avec la seed sur la carte ;
  - des héros joués par l'IA des ennemis (compétence utile au hasard), plus une potion quand un héros passe sous 35 % de PV ;
  - entre deux donjons, une IA de hall : elle équipe les emplacements vides, achète au Colporteur ce qui les remplit, et part avec 4 potions.

  C'est un joueur **médiocre** : il ne place pas ses héros, n'utilise pas les déplacements à dessein, et n'échange jamais un objet contre un meilleur. Un joueur réel devrait faire mieux.

  Résultats sur 300 campagnes (seeds 1 à 300), avec les règles actuelles :

  | Équipe de départ | Donjon 1 | Donjons 2 à 4 | Thésaurier | Campagne complète |
  |---|---|---|---|---|
  | Gardien, Lame, Prêtresse | 98 % | 99 à 100 % | 97 % | 93 % |
  | Les 4 classes | 100 % | 100 % | 97 % | 97 % |
  | Lame, Arcaniste | 54 % | 95 à 98 % | 86 % | 42 % |

  - Les combats durent 3 à 4 rounds en moyenne, 4,2 contre le Thésaurier.
  - L'or rapporté par donjon réussi monte de 152 (donjon 1) à 278 (donjon boss), et l'on trouve environ 4 équipements par donjon.
  - **Constat** : même ce joueur médiocre gagne presque toujours. La difficulté ne monte presque pas d'un donjon à l'autre, et le Thésaurier n'est pas plus dur qu'une élite. L'or dépasse vite les prix du Colporteur. Le réglage du budget de menace, du Thésaurier et des prix est à faire (dernier point de la phase 11).
- [ ] **Réglage de la difficulté** (phase 11), avec `npm run sim`. **Cible décidée : 80 %** de campagnes réussies (donjons 1 à 5) pour l'équipe de départ jouée par le simulateur.
  - Budget de menace : `perDungeon` passe de 0,75 à **1,2** (base 3, `perFloor` 0,5 inchangés).
  - Le Thésaurier : PV 240 → **330**, AD 14 → **17**, AP 12 → **14**.
  - Prix et or : inchangés. L'IA de hall dépense presque tout son or ; elle garde en moyenne 142 or avant le boss, sur environ 740 gagnés.
  - Pourquoi ces valeurs : monter seulement la menace rendait les donjons 3 et 4 trop durs, et les PV du boss ne changeaient presque rien (ses défaites venaient des étages d'avant). Le couple retenu donne une montée progressive et un boss qui compte. Les rencontres plafonnent vers le donjon 4 (4 ennemis, une Mimique, 2 tireurs) : au-delà, il faudra faire grandir les monstres eux-mêmes.

  Résultats sur 500 campagnes :

  | Équipe | D1 | D2 | D3 | D4 | Thésaurier | Campagne |
  |---|---|---|---|---|---|---|
  | Gardien, Lame, Prêtresse | 98 % | 99 % | 99 % | 95 % | 88 % | **80 %** |
  | Les 4 classes | 100 % | 100 % | 100 % | 97 % | 89 % | 85 % |

  Les combats durent 3,5 rounds au donjon 1, et 4,9 contre le Thésaurier.

  **À refaire** quand on passera à 3 donjons par péché (phase 14) : le Thésaurier arrivera au donjon 3, avec moins de matériel.

- [ ] **Bestiaire** (hall) : un monstre y est inscrit dès qu'un combat contre lui **commence** (même perdu ou abandonné), y compris quand il est appelé en renfort. Les 7 péchés restent affichés, même sans monstre vu. Les statistiques montrées sont celles du premier donjon. Les sauvegardes antérieures partent d'un bestiaire vide.

- [ ] **Menu** (hall et carte) : Bestiaire, Jalons, volume de la musique et des effets (10 crans chacun), Écran titre (la partie est sauvegardée avant ; « Continuer » la reprend). Les volumes sont une préférence de l'appareil, gardée hors de la sauvegarde de partie. Au hall, la barre du bas ne garde que Colporteur et Partir.

- [ ] **Équilibrage de la Paresse** (`npm run sim -- --dungeons 6 --seeds 200`). Le simulateur passe désormais son tour quand cela rapporte un statut que le héros n'a pas (l'Éveil). Résultats, équipe de départ / équipe à 4 : donjons 4 et 5 à 93-94 %, la Torpeur à 77-78 %. Le Thésaurier reste à 81-88 %. Le simulateur ne rejoue pas après une défaite : la part de campagnes complètes (53-60 %) sous-estime donc le joueur, qui garde son niveau et ses jalons.

- [ ] **Carte du gouffre** (menu, hall et carte) : les 7 péchés en colonnes, leurs 3 donjons descendant vers leur boss, puis le Manoir. Donjons purgés, prochain donjon (qui pulse), à venir. Un péché pas encore atteint garde ses secrets : nom de son boss en « ??? », donjons sans nom ni description. La porte du Manoir s'ouvre quand les 21 donjons sont finis (le Manoir lui-même reste à concevoir).

- [ ] **Équilibrage de la Gourmandise et courbe des monstres** (`npm run sim -- --dungeons 9 --seeds 300`). Avec +18 % de stats par donjon sans fin, les donjons 7 et 8 tombaient à 36-56 % même avec d'autres monstres : les héros ne suivent plus. Nouveau réglage `threat.monsterStatsBySin` : le taux de renfort par donjon est donné par péché (18, 18, puis 6 pour la Gourmandise ; les péchés suivants reprennent 18 tant qu'ils ne sont pas réglés). Résultats, équipe de départ / équipe à 4 : donjon 7 à 89-90 %, donjon 8 à 82-84 %, l'Insatiable à 78-79 %. Le simulateur n'achète rien au Colporteur (plus de 600 or inutilisés au donjon 9) : un joueur réel est plus fort. **À revoir** quand les 7 péchés seront écrits : la courbe complète jusqu'au donjon 21.

- [ ] **Équilibrage de l'Orgueil** (`npm run sim -- --dungeons 12 --seeds 300`). Renfort des monstres à 6 % par donjon, comme la Gourmandise (`monsterStatsBySin` : 18, 18, 6, 6). Résultats, équipe de départ / équipe à 4 : donjon 10 à 84-87 %, donjon 11 à 92-97 %, le Couronné à 76 %. Le simulateur ne sait pas jouer la marque (le héros marqué continue de frapper et prend chaque riposte) : un joueur qui la contourne fera mieux.

- [ ] **Équilibrage de la Colère** (`npm run sim -- --dungeons 15 --seeds 600`). Les monstres de la Colère ont déjà de fortes stats de base : le renfort par donjon est mis à **0 %** pour ce péché (`monsterStatsBySin` : 18, 18, 6, 6, 0) ; le passer de 6 à 0 ne change que de quelques points. Le Furieux a 430 PV. Résultats, équipe de départ / équipe à 4 : donjon 13 à 81-83 %, donjon 14 à 84 %, le Furieux à 79-80 %. Les donjons normaux restent un peu sous la cible de 85 % ; le simulateur n'achète rien et frappe sans tenir compte de la Fureur, un joueur réel fera mieux.

- [ ] **Un coup fait toujours au moins 1 dégât** : la Fureur se déclenche donc à chaque coup qui touche, même très faible. Aucune attaque à 0 dégât n'existe aujourd'hui.

- [ ] **Équilibrage de l'Envie** (`npm run sim -- --dungeons 18 --seeds 1200`). Renfort des monstres à 0 % par donjon, comme la Colère (`monsterStatsBySin` : 18, 18, 6, 6, 0, 0). Le Miroir : 440 PV, 13 d'AD et d'AP. Résultats, équipe de départ / équipe à 4 : donjon 16 à 77-80 %, donjon 17 à 83-84 %, donjon 18 (le Miroir) à 77-79 %. La ligne du boss compte tout le donjon : les stats du Miroir y pèsent peu, ses salles normales beaucoup. Le simulateur pose ses bienfaits sans tenir compte du Miroir et lui lance ses plus gros coups : un joueur qui en tient compte fera mieux.

- [ ] **Intention du Reflet** : l'intention annoncée montre la compétence Reflet sans chiffre de dégâts, car la compétence rejouée peut changer avant son tour. À voir si l'on affiche la compétence retenue au moment de l'annonce.

- [ ] **Équilibrage de la Luxure** (`npm run sim -- --dungeons 21 --seeds 1200`). Avec 0 % de renfort, comme l'Envie, la Luxure était trop facile (donjon 21 à 91-93 %) : le dernier péché doit être le plus dur. Renfort à **6 %** pour ce péché (`monsterStatsBySin` : 18, 18, 6, 6, 0, 0, 6). La Charmeresse : 470 PV, 15 d'AP, Baiser à 15 de mana. Résultats, équipe de départ / équipe à 4 : donjon 19 à 86-91 %, donjon 20 à 84-86 %, donjon 21 (la Charmeresse) à 75-79 %. Le simulateur ne purifie pas exprès un héros charmé : un joueur qui le fait fera mieux.

- [ ] **Charme : ce que fait le héros charmé**. Option la plus simple retenue : l'IA ennemie joue son tour avec ses propres compétences (elle n'utilise pas les objets du sac). Il ne frappe jamais lui-même, et les ennemis ne le visent pas. Un coup d'un allié ne le libère pas ; seule une purification le fait.

- [ ] **Tests des péchés vides** : les 7 péchés ont maintenant leur contenu. Les tests du repli (péché sans monstres, sans tentations, sans vices) utilisent un id de péché inconnu ou le Manoir (donjon 22).
