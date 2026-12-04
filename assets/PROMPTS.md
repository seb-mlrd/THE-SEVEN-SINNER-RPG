# PROMPTS.md — Génération des personnages (PixelLab)

Registre de tous les prompts. Note ici les modifications faites et le résultat retenu, pour pouvoir régénérer ou faire des variantes plus tard.

---

## Réglages communs (Create Character)

| Réglage | Valeur |
|---|---|
| Character Type | Humanoid (Custom pour le Mimique) |
| Generation Mode | v3 |
| Camera View | Sidescroller |
| Sprite Size | 64px (boss : 64px puis agrandi ×2 dans le jeu, ou plus grand si l'offre le permet) |
| Detail | Highly detailed |
| Outline | contour noir ou sombre (même option pour tous) |
| Paperdoll base | décoché |

**Méthode :** le Gardien est la référence de style. Pour les autres personnages, utilise **Create from Reference** avec le Gardien. Si le résultat lui ressemble trop, passe en **Create from Text** avec le même prompt, sans la première ligne.

## Bloc de style (à garder à la fin de CHAQUE prompt)

```
Muted desaturated palette: dark browns, cold greys, deep red accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

Pour les monstres de l'Avarice, remplace « deep red accents » par **« tarnished gold accents »**.

## Ligne d'ouverture en mode référence

```
Same art style as the reference, but a completely different character:
```

## Animations : règles générales

- **Héros :** animer et exporter uniquement la direction **East**.
- **Monstres :** animer et exporter uniquement la direction **West**.
- **Idle :** Templates → Idle.
- **Coup reçu :** Templates → onglet Combat → Reactions (sinon Custom).
- **Mort :** Templates → Getting Up, joué **à l'envers** dans Phaser (sinon Custom).
- **Attaque ou sort :** Custom, avec **un seul geste** par description (sinon l'animation est coupée). Si l'arme sort du cadre, agrandis le canvas à 96×96.
- Les images brutes vont dans `assets/raw/<heroes|monsters|bosses>/<nom>/<animation>/`.

---

# HÉROS

## 1. Gardien (Tank) — ✅ FAIT (référence de style)

**Prompt :**
```
Dark fantasy heavily armored knight guardian, battered and dented steel plate armor
in cold grey tones, large tower shield with a faded holy emblem, short iron mace,
closed great helm with a narrow dark visor slit, tattered dark blood-red cloak,
broad sturdy silhouette, weary but unbreakable posture, idle combat stance.
Muted desaturated palette: dark browns, cold greys, deep red accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Description | Statut |
|---|---|---|---|
| Idle | Templates → Idle | — | [x] |
| Attaque | Custom | `swings his mace in a heavy overhead strike` | [x] |
| Coup reçu | Templates → Reactions | `staggers backwards from a heavy hit, flinches behind his shield` | [x] |
| Mort | Getting Up (à l'envers) | `falls to his knees then collapses forward, shield dropping` | [x] |

Retouche à faire : assombrir les reflets de l'armure (trop blancs).

## 2. Lame (DPS physique)

**Prompt :**
```
Same art style as the reference, but a completely different character:
a lean agile mercenary duelist, worn dark brown leather armor with a hood,
twin curved daggers held low, scarred face half hidden by a dark cloth mask,
slim light silhouette, crouched aggressive stance ready to strike,
dried blood on the blades, no shield, no plate armor.
Muted desaturated palette: dark browns, cold greys, deep red accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Description | Statut |
|---|---|---|---|
| Idle | Templates → Idle | — | [ ] |
| Attaque | Custom | `slashes forward with both daggers in a quick cross strike` | [ ] |
| Coup reçu | Templates → Reactions | `staggers back from a hit, arms raised to protect his face` | [ ] |
| Mort | Getting Up (à l'envers) | `drops his daggers, falls to his knees, then collapses on his side` | [ ] |

## 3. Prêtresse (Soigneuse)

**Prompt :**
```
Same art style as the reference, but a completely different character:
a solemn battle priestess, long grey robes with dark red trim,
holding a tall lantern staff emitting a faint pale golden light, prayer beads around her wrist,
face partially veiled, calm sorrowful expression, slender silhouette,
the lantern is the only warm light source on the sprite, no shield, no plate armor.
Muted desaturated palette: dark browns, cold greys, deep red accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Description | Statut |
|---|---|---|---|
| Idle | Templates → Idle | — | [ ] |
| Sort | Custom | `raises her lantern staff high, the lantern glows brighter, then lowers it` | [ ] |
| Coup reçu | Templates → Reactions | `flinches from a hit, shielding herself with her staff` | [ ] |
| Mort | Getting Up (à l'envers) | `drops her lantern staff, sinks to her knees, then collapses` | [ ] |

## 4. Arcaniste (Mage)

**Prompt :**
```
Same art style as the reference, but a completely different character:
a gaunt occult arcanist, ragged dark hooded robe covered in faded runes,
holding an open grimoire in one hand, sickly green magic flame floating above the other hand,
hollow sunken eyes, thin bony fingers, hunched thin silhouette,
unsettling forbidden-knowledge vibe, no shield, no plate armor.
Muted desaturated palette: dark browns, cold greys, deep red accents, sickly green magic.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Description | Statut |
|---|---|---|---|
| Idle | Templates → Idle | — | [ ] |
| Sort | Templates → Fireball, sinon Custom | `thrusts his hand forward, the green flame surges into a blast` | [ ] |
| Coup reçu | Templates → Reactions | `recoils from a hit, clutching his grimoire to his chest` | [ ] |
| Mort | Getting Up (à l'envers) | `his green flame dies out, he crumples to the ground, grimoire falling open` | [ ] |

---

# MONSTRES — Thème : Avarice (donjons 1 à 5)

Exporter en direction **West**. Animations minimales : idle, attaque, coup reçu. La mort est un fondu en transparence dans Phaser.

## 5. Gobelin thésauriseur

**Prompt :**
```
Same art style as the reference, but a completely different character:
a small hunched goblin hoarder carrying an overflowing sack of tarnished gold coins on his back,
rusty jagged knife, greedy glowing yellow eyes, ragged dirty clothes,
sharp crooked teeth, sneaky crouched posture.
Muted desaturated palette: dark browns, cold greys, tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Description | Statut |
|---|---|---|---|
| Idle | Templates → Idle | — | [ ] |
| Attaque | Custom | `lunges forward and stabs with his rusty knife` | [ ] |
| Coup reçu | Templates → Reactions | `flinches back, clutching his coin sack` | [ ] |

## 6. Squelette mineur

**Prompt :**
```
Same art style as the reference, but a completely different character:
a cursed skeleton tax collector, tarnished gold coins fused into its ribcage,
rusted heavy crossbow, tattered dark tax-collector robe with a ledger hanging at the belt,
broken chains around its arms, dull gold glow from its empty eye sockets, gaunt bony silhouette.
Muted desaturated palette: dark browns, cold greys, tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Description | Statut |
|---|---|---|---|
| Idle | Templates → Idle | — | [ ] |
| Attaque | Custom | `swings his rusted pickaxe in a wide arc` | [ ] |
| Coup reçu | Templates → Reactions | `rattles and staggers back, bones shaking` | [ ] |

## 7. Mimique (Character Type : Custom)

**Prompt :**
```
Same art style as the reference, but a completely different creature:
a treasure chest mimic, rotten dark wood and corroded gold bands,
open lid revealing a mouth full of jagged teeth and a long purple-grey tongue,
tarnished gold coins spilling out, small clawed wooden legs.
Muted desaturated palette: dark browns, cold greys, tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Description | Statut |
|---|---|---|---|
| Idle | Custom | `lid slowly opening and closing, tongue twitching` | [ ] |
| Attaque | Custom | `leaps forward and snaps its jaws shut` | [ ] |
| Coup reçu | Custom | `jolts back, lid slamming shut, coins spilling` | [ ] |

---

# BOSS

## 8. Le Thésaurier — Avarice (donjon 5)

Taille : la plus grande disponible. Si c'est 64px, il sera agrandi ×2 dans le jeu.

**Prompt :**
```
Same art style as the reference, but a completely different character:
a towering bloated noble merchant fused with his treasure, crown made of melted gold coins,
several grasping extra arms clutching jewels, keys and coin purses,
rich rotting velvet robes, tarnished gold coins embedded in his flesh,
massive imposing silhouette, menacing and grotesque, embodiment of the sin of Greed.
Muted desaturated palette: dark browns, cold greys, dominant tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Description | Statut |
|---|---|---|---|
| Idle | Templates → Idle ou Custom | `breathing heavily, arms slowly clutching his treasures` | [ ] |
| Attaque | Custom | `slams down with several of his arms at once` | [ ] |
| **Vol** (mécanique) | Custom | `reaches forward with a long grasping arm and pulls something back toward him` | [ ] |
| Coup reçu | Templates → Reactions | `recoils, coins spilling from his body` | [ ] |
| Mort | Custom | `collapses into a pile of gold coins` | [ ] |

L'animation de vol est prioritaire. Le coup reçu peut être remplacé par un flash rouge dans Phaser.

---

# À VENIR (après le MVP)

Les 6 autres péchés : leurs monstres thématiques et leurs boss. Couleur d'accent à utiliser à la place de l'or terni :

| Péché | Boss | Couleur d'accent |
|---|---|---|
| Paresse | La Torpeur | `muted blue-grey` |
| Gourmandise | L'Insatiable | `sickly orange` |
| Orgueil | Le Couronné | `deep royal purple` |
| Colère | Le Furieux | `burning crimson red` |
| Envie | Le Miroir | `poisonous dark green` |
| Luxure | La Charmeresse | `dark rose pink` |

---

## Journal des générations

| Date | Personnage | Mode | Modifications du prompt | Résultat |
|---|---|---|---|---|
| 2026-12-04 | Gardien | Text, v3 | — | ✅ retenu |
| | | | | |
