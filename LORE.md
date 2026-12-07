# LORE.md — Textes et lore à ajouter

Relevé fait le 2026-12-05 en jouant au MVP : titre → nouvelle partie → hall → carte → combat → repos → compagnon.
Tous les textes ci-dessous sont des propositions. Ils vont dans `src/data/strings.fr.json` (ou dans les JSON de données pour les descriptions), jamais en dur dans les scènes.

Ton à respecter (voir DESIGN.md § 2) : phrases courtes, sobres, solennelles. Pas d'humour, pas de référence moderne.

---

## 0. Ce qui existe déjà et fonctionne bien

À garder tel quel, c'est le bon ton :
- Accroche de l'écran titre : « Sept péchés rongent le monde. Aucun ne se laissera arracher sans résistance. »
- Victoire : « Les corps se taisent. On fouille ce qu'ils laissent. »
- Salle de repos : « Un autel froid » / « Une flamme pâle brûle encore. Les blessures se referment un peu. »
- Salle de compagnon : « Une silhouette dans l'ombre » / « Quelqu'un a survécu ici, seul. »
- Descriptions des compétences dans les infobulles (ex. Entaille profonde).

## 1. Corrections repérées

- [x] **Titre :** « The Seven Sinner » → « The Seven Sinners » (pluriel). Ou un titre français : « Les Sept Pécheurs ».
- [x] **Hall :** la fiche de la Lame affiche « Lame — Lame ». Il manque son titre, comme « Gardien — Rempart ». Remplacé par le système de noms (section 3) : « Corvin Maudrac — Lame, l'Écorcheur ».
- [x] **Carte :** la lettre « A » pour « Compagnon » n'est pas intuitive. Utiliser « ? » ou « C » (et « T » pour Trésor à la place de « C » pour Coffre).
- [x] **Sac sur la carte :** « Potion de so… ×3 » est tronqué. Raccourcir le nom affiché ou élargir la case.

---

## 2. Prologue (manquant) — affiché à « Nouvelle partie »

Aujourd'hui, « Nouvelle partie » mène directement au hall : le joueur ne sait ni où il est, ni pourquoi il se bat. Ajouter 4 écrans de texte, un clic pour passer au suivant, et un bouton « Passer ».

```
1. Il y eut un temps où le Royaume de Valombre ne connaissait que la faim ordinaire et les peines ordinaires.

2. Puis le Seigneur du Manoir ouvrit les sept portes. Par chacune, un péché entra dans le monde,
   prit chair, et creusa sous la terre un domaine à son image.

3. Les villes se vidèrent. Ceux qui restaient se rassemblèrent dans le dernier lieu que les péchés n'osaient approcher :
   le Hall des Pénitents, une chapelle en ruine au bord du gouffre.

4. Vous êtes de ceux qui descendent. Sept péchés gardent le chemin du Manoir.
   Aucun ne se laissera arracher sans résistance.
```

(Le dernier écran reprend l'accroche du titre : ça boucle avec l'écran d'accueil.)

## 3. Le Hall

### Texte d'accueil (première visite)
```
Le Hall des Pénitents
Ici, les vivants pansent leurs plaies et comptent leurs morts.
Préparez vos héros. Le gouffre n'attend pas.
```

### Phrase d'ambiance aléatoire (sous le titre, à chaque retour au hall)
```
- Quelqu'un a ravivé le feu en votre absence.
- Les noms des disparus sont gravés sur le mur nord. La liste s'allonge.
- Un vieux moine prie sans relever la tête.
- Le vent remonte du gouffre. Il sent l'or et la pourriture.
```

### Aide au premier lancement (une seule fois, refermable)
```
Équipez vos héros en cliquant sur les objets du coffre.
Remplissez le sac : c'est tout ce que vous emporterez en bas.
L'ordre de l'équipe compte : la position 1 encaisse, la position 4 frappe de loin.
```

### Noms et descriptions des héros

Chaque héros a un **prénom et un nom de famille**, comme une fiche de personnage de JDR. La classe devient son rôle.

Règles d'affichage :
- **Combat, barre d'ordre des tours, journal :** le prénom seul (« Aldric »), pour tenir sur une ligne.
- **Fiche du hall :** le nom complet, puis la classe et le titre : « Aldric de Valcendre — Gardien, le Rempart ».
- **Mur des disparus et textes importants** (recrutement, mort) : le nom complet.

```
Aldric de Valcendre — Gardien, le Rempart
Dernier chevalier de la maison Valcendre, dont le château brûla la nuit où s'ouvrirent les portes.
Il a juré de protéger, et n'a plus personne d'autre que vous.

Corvin Maudrac — Lame, l'Écorcheur
Fils de personne, élevé dans les ruelles de Valombre. Mercenaire sans bannière :
il ne croit à aucun serment, mais il tient toujours ses contrats.

Séverine Aubelune — Prêtresse, la Lanterne
Dernière servante de la chapelle d'Aubelune, aujourd'hui éteinte.
Sa lanterne brûle d'une flamme qu'aucun péché n'a pu souffler.

Malachie Sombrecire — Arcaniste, l'Hérétique
Ancien archiviste, chassé de l'Ordre pour avoir lu ce qu'il ne fallait pas lire.
Ce savoir interdit est peut-être la seule arme qui reste.
```

Conventions :
- **« de + lieu »** pour les nobles (Aldric de Valcendre) : leur nom vient d'une terre, souvent perdue.
- **Nom composé en un mot** pour les roturiers (Maudrac, Aubelune, Sombrecire) : un surnom de famille, un métier ou un lieu d'origine.
- Prénoms aux sonorités anciennes, une initiale différente pour chacun des 4 héros de départ (A, C, S, M), pour les reconnaître d'un coup d'œil dans la barre d'ordre des tours.

### Réserves de noms pour les futures recrues (après le MVP)

Comme dans Darkest Dungeon, les héros recrutés plus tard reçoivent un prénom tiré dans la réserve de leur classe et un nom de famille tiré dans la réserve commune (avec la seed du run). Environ 1 recrue sur 4 est noble et reçoit un nom en « de ». Un héros mort laisse son nom complet sur le mur du hall.

**Prénoms par classe**
```
Gardien   : Aldric, Bertrand, Gauvain, Hugues, Thibault, Godefroy, Ysolde, Mathilde
Lame      : Corvin, Lucan, Rodrigue, Vesna, Isaure, Darius, Silas, Oriane
Prêtresse : Séverine, Agnès, Clémence, Bénédicte, Anselme, Héloïse, Ambroise, Solène
Arcaniste : Malachie, Évrard, Morgane, Cassius, Ophélie, Zéphyrin, Lysandre, Barnabé
```

**Noms de famille roturiers**
```
Maudrac, Aubelune, Sombrecire, Ferrecœur, Grisemoine, Brûlepierre, Noirval, Cendrier,
Vautrin, Corbeval, Mortelande, Pâlefeu, Gravelot, Haubert, Tranchefer, Lacombe
```

**Noms de famille nobles (« de + lieu »)**
```
de Valcendre, de Morvane, de Hautegrise, de Rochenoire, de Vermeil, de Sainte-Ombre,
de Bellefroide, de Corbières
```

### Textes d'ambiance des objets (une ligne sous les stats dans l'infobulle)
```
Casque de fer : « Cabossé, mais encore entier. Comme son dernier porteur, jusqu'à la fin. »
Épée rouillée : « La rouille n'empêche pas de trancher. Elle rend juste la blessure plus sale. »
Bracelet runique : « Les runes chauffent au contact de la peau. On s'y habitue. »
Potion de soin : « Amère, épaisse, efficace. »
Élixir de mana : « Il a le goût du métal et des nuits sans sommeil. »
```

### Bouton « Partir » — confirmation
```
Descendre dans le donjon 1 ?
Le péché qui règne en bas : l'Avarice.
[Descendre] [Rester]
```

## 4. La carte du donjon

### Introduction à l'entrée du donjon (un écran, une fois par donjon)
Remplacer « Donjon 1 » par un nom de lieu et ajouter une phrase :
```
Donjon 1 — Les Caves du Thésaurier
Le sol est jonché de pièces que personne n'ose ramasser.
```

Noms pour les 4 donjons de l'Avarice :
```
1. Les Caves du Thésaurier — Le sol est jonché de pièces que personne n'ose ramasser.
2. La Galerie des Créances — Sur les murs, des milliers de noms. Des dettes jamais payées.
3. Les Fosses du Percepteur — On entend gratter, au loin. Quelqu'un compte encore.
4. Le Coffre-Fort Englouti — Les portes sont scellées de l'intérieur.
5. (Boss) La Salle du Trésor — Tout ce qui a été pris est ici. Et il en veut plus.
```

### Aide de la carte (texte actuel à garder, compléter avec)
```
Un chemin choisi ne se reprend pas.
```

## 5. Combat

### Phrase d'entrée en combat (dans le journal, au round 1)
```
- Des ombres se détachent du mur.
- On vous attendait.
- Un bruit de pièces qui s'entrechoquent. Puis le silence.
```

### Descriptions des monstres (infobulle au survol)
```
Gobelin thésauriseur : « Il ne dépense jamais rien. Il prend. »
Percepteur d'os : « Il réclame une dette que personne ne se souvient avoir contractée. »
Mimique : « Le plus beau coffre de la salle. C'est toujours le plus beau. »
```

### Défaite (à vérifier : écran non vu pendant le parcours)
```
Défaite
Le gouffre garde ce qu'il prend.
Votre sac est perdu. Le hall se souviendra de vos noms.
```

## 6. Salles hors combat — variantes

Aujourd'hui, chaque type de salle a un seul texte. Ajouter des variantes, tirées au hasard avec la seed du run, pour éviter la répétition.

### Repos
```
Un autel froid — Une flamme pâle brûle encore. Les blessures se referment un peu. (existant)
Une source claire — L'eau est glacée, mais elle n'a pas le goût de l'or.
Une niche oubliée — Un recoin sec, à l'abri. On ferme les yeux un instant.
```

### Coffre (à vérifier : salle non vue pendant le parcours)
```
Un coffre entrouvert — Quelqu'un l'a forcé avant vous. Il n'a pas tout pris.
Un corps contre le mur — Il serre encore sa bourse. Il n'en a plus besoin.
Une cache sous les dalles — Une dalle sonne creux.
```

### Compagnon — une réplique par héros recruté
Aujourd'hui : « Arcaniste rejoint l'équipe. » sans autre texte. Remplacer par « Malachie Sombrecire, l'Arcaniste, rejoint l'équipe. » suivi de sa réplique :
```
Malachie (Arcaniste) : « Vous descendez ? Alors je viens. Je n'ai plus rien à perdre, et beaucoup à prouver. »
Séverine (Prêtresse) : « Ma lanterne éclaire mieux à plusieurs. »
Corvin (Lame) : « Vous payez en or ou en vengeance ? Les deux me vont. »
Aldric (Gardien) : « Je n'ai pas su protéger les miens. Laissez-moi essayer avec vous. »
```

## 7. Le boss : le Thésaurier (non vu pendant le parcours)

### Entrée
```
Une montagne d'or remue.
« Vous êtes venus me rendre ce que vous me devez ? »
```

### Quand il vole un objet (dans le journal)
```
Le Thésaurier arrache {objet} de votre sac. « À moi. »
```

### Mort
```
« Tout... était... à moi... »
Il s'effondre en une pluie de pièces ternes. Personne n'ose les ramasser.
L'Avarice est vaincue. Il en reste six.
```

## 8. Fin du donjon et retour au hall

```
Vous remontez du gouffre.
Le hall vous accueille avec du pain sec et des questions que vous ne voulez pas entendre.
```

---

## Prompt pour Claude Code

> Lis LORE.md. Applique d'abord les corrections de la section 1. Ensuite, ajoute les textes des sections 2 à 8 dans `src/data/strings.fr.json` (et les descriptions dans les JSON de héros, d'objets et de monstres), puis affiche-les aux endroits indiqués : prologue de 4 écrans avec bouton « Passer » à la nouvelle partie, texte d'accueil et phrase d'ambiance au hall, prénoms et noms de famille des héros (prénom seul en combat, dans la barre d'ordre des tours et dans le journal ; nom complet dans la fiche du hall et les textes de recrutement et de mort) avec les réserves de prénoms par classe et de noms de famille dans heroes.json, descriptions des héros dans leur fiche, ligne d'ambiance dans l'infobulle des objets, confirmation avant de partir, nom et intro de chaque donjon, descriptions des monstres au survol, variantes des salles tirées avec la seed du run, réplique du compagnon recruté, textes du boss et du retour au hall. Le nom du royaume (« Valombre »), celui du hall (« Hall des Pénitents ») et les noms des 4 héros de départ sont à ajouter dans DESIGN.md.
