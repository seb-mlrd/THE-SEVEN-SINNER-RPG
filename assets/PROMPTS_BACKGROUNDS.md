# PROMPTS_BACKGROUNDS.md — Génération des fonds (Retro Diffusion)

Registre des prompts de décors. Note la seed et le résultat retenu pour chaque salle.

---

## Réglages communs

| Réglage | Valeur |
|---|---|
| Site | Retro Diffusion → **Generator** (pas la barre « Generate free » de l'accueil, ni l'assistant « Ask me ») |
| Modèle | **RD Core** (RD Pro uniquement pour la salle du boss si besoin) |
| Style | **Horror** (sinon essayer Platformer) |
| Taille | **320×180** (affiché ×2 dans le jeu → 640×360) |
| Quantité | 2 ou 3 par génération pour choisir |
| Palette (optionnel) | importer une image du Gardien via l'outil palette si disponible |

⚠️ Les générations gratuites sont visibles dans la galerie publique.

## Décision de cadrage

**Cadrage retenu : de profil (flat side-on), comme Darkest Dungeon.**
Tous les fonds doivent utiliser le **même cadrage**. Pour passer au cadrage en fuite, remplacer la première ligne de chaque prompt par :
```
angled side view of a dungeon corridor receding to the right,
```

## Bloc commun (à coller à la fin de CHAQUE prompt)

```
flat stone floor across the bottom third, foreground floor left completely empty,
props only against the back wall, heavy shadows, dark vignette on the edges,
low detail, grim oppressive gothic atmosphere, no characters, no text
```

## Critères de validation d'un fond

- [ ] Même cadrage que les autres fonds
- [ ] Sol plat et **vide** dans le tiers inférieur (aucun coffre ni tas de pièces au premier plan)
- [ ] Plus sombre et moins détaillé que les personnages
- [ ] Aucun personnage ni texte
- [ ] Test : le Gardien posé dessus dans Pixelorama (fond agrandi ×2 en « plus proche voisin ») reste bien lisible

---

# PÉCHÉ 1 — AVARICE (donjons 1 à 5)

Dossier : `assets/backgrounds/greed/`

## 1. Couloir de combat → `corridor.png`

Statut : [ ] à refaire (la version précédente a un coffre au premier plan à gauche)

```
flat side-on view of a dungeon wall, camera perpendicular to the wall, no vanishing point,
dark red stone brick wall, evenly spaced rusted iron torches with pale flames,
a few tarnished gold coins and closed treasure chests against the wall,
flat stone floor across the bottom third, foreground floor left completely empty,
props only against the back wall, heavy shadows, dark vignette on the edges,
low detail, grim oppressive gothic atmosphere, no characters, no text
```

Option : vérifier si le mur se raccorde horizontalement (pour le faire défiler entre les salles).

## 2. Salle de loot → `vault.png`

Statut : [ ]

```
flat side-on view of a dungeon vault wall, camera perpendicular to the wall, no vanishing point,
dark stone wall with iron-barred alcoves, a single large ornate iron-bound treasure chest
against the back wall in the center, faint warm golden glow from the chest,
flat stone floor across the bottom third, foreground floor left completely empty,
props only against the back wall, heavy shadows, dark vignette on the edges,
low detail, grim oppressive gothic atmosphere, no characters, no text
```

## 3. Salle de soin → `chapel.png`

Statut : [ ]

```
flat side-on view of a ruined chapel wall, camera perpendicular to the wall, no vanishing point,
cracked stone wall with a faded religious fresco, small stone altar against the wall,
a few melted candles giving the only warm soft light, broken stained glass window high above,
quiet and sacred mood amid the darkness,
flat stone floor across the bottom third, foreground floor left completely empty,
props only against the back wall, heavy shadows, dark vignette on the edges,
low detail, grim oppressive gothic atmosphere, no characters, no text
```

## 4. Salle de compagnon → `camp.png`

Statut : [ ]

```
flat side-on view of a dungeon alcove, camera perpendicular to the wall, no vanishing point,
rough stone wall, abandoned camp against the wall, dying campfire with low orange embers,
torn bedroll, a worn backpack and a rusty sword leaning on the wall, sense of a lost adventurer,
flat stone floor across the bottom third, foreground floor left completely empty,
props only against the back wall, heavy shadows, dark vignette on the edges,
low detail, grim oppressive gothic atmosphere, no characters, no text
```

## 5. Salle finale (combat d'élite) → `elite.png`

Statut : [ ]

```
flat side-on view of a large dungeon hall wall, camera perpendicular to the wall, no vanishing point,
massive dark red stone wall with tall carved pillars, heavy iron chains hanging,
a sealed iron gate in the center of the wall, ominous tarnished gold engravings,
flat stone floor across the bottom third, foreground floor left completely empty,
props only against the back wall, heavy shadows, dark vignette on the edges,
low detail, grim oppressive gothic atmosphere, no characters, no text
```

## 6. Salle du boss — Le Thésaurier → `boss.png`

Statut : [ ] — essayer RD Core d'abord, RD Pro si le résultat manque de démesure

```
flat side-on view of a vast treasure hoard chamber, camera perpendicular to the back wall, no vanishing point,
enormous mountains of tarnished gold coins piled against the back wall, cracked marble pillars,
golden goblets, jewels and broken crowns half buried in coins, thick ominous golden haze,
a decayed throne of gold in the background,
flat stone floor across the bottom third, foreground floor left completely empty,
props only against the back wall, heavy shadows, dark vignette on the edges,
low detail, grim oppressive gothic atmosphere, no characters, no text
```

Garder « piled against the back wall » : sans cette précision, les pièces envahissent le sol et le combat devient illisible.

---

# AUTRES PÉCHÉS (après le MVP)

Même structure (6 salles par péché). Remplacer les éléments propres à l'Avarice (or, coffres, pièces) par le thème du péché, et ajouter sa couleur d'accent à la fin du prompt :

| Péché | Dossier | Ambiance des décors | Accent |
|---|---|---|---|
| Paresse | `sloth/` | salles envahies de toiles d'araignée, lits pourris, brume stagnante | `muted blue-grey haze` |
| Gourmandise | `gluttony/` | cuisines et garde-mangers putrides, tables de festin renversées | `sickly orange glow` |
| Orgueil | `pride/` | galeries de miroirs brisés, statues à l'effigie d'un roi | `deep royal purple accents` |
| Colère | `wrath/` | salles brûlées, armes brisées plantées dans les murs, braises | `burning crimson glow` |
| Envie | `envy/` | portraits lacérés, masques au mur, lierre toxique | `poisonous dark green accents` |
| Luxure | `lust/` | boudoirs décadents, rideaux de velours déchirés, encens | `dark rose pink haze` |

---

## Journal des générations

| Date | Salle | Modèle / Style | Seed | Remarques | Retenu |
|---|---|---|---|---|---|
| 2026-12-04 | Couloir (de face) | RD Core / Horror | | sol dégagé, cadrage de face | alternative |
| 2026-12-04 | Couloir (de profil) | RD Core / Horror | | cadrage DD, coffre au premier plan à effacer | à refaire |
| 2026-12-04 | Couloir (en fuite) | RD Core / Horror | | très beau, sol dégagé | alternative |
| | | | | | |
