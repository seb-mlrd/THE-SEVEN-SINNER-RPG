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

# MONSTRES — Thème : Avarice (donjons 1 à 3)

Exporter en direction **West** (les monstres regardent vers la gauche, vers les héros). Animations minimales : idle, attaque, coup reçu. La mort est un fondu en transparence dans Phaser.

## Écrire un bon prompt d'action

Les descriptions courtes donnent des mouvements flous ou incohérents. Un prompt d'action efficace décrit **un seul geste**, mais en détail, en 4 parties :

1. **Pose de départ** : comment le monstre se tient avant le geste.
2. **Préparation** (anticipation) : le mouvement de recul ou d'élan avant le coup.
3. **Le coup lui-même** : direction (vers la gauche), partie du corps qui bouge, arme utilisée.
4. **Retour** : retour à la pose de départ, pour que l'animation puisse s'enchaîner avec l'idle.

Ajoute toujours la ligne de **cohérence** à la fin :
```
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

Si l'arme ou le corps sort du cadre pendant le mouvement, agrandis le canvas à 96×96 avant de générer.

---

## 5. Gobelin thésauriseur — corps à corps, positions 1-2

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a small hunched goblin hoarder carrying an overflowing sack of tarnished gold coins on his back,
rusty jagged knife, greedy glowing yellow eyes, ragged dirty clothes,
sharp crooked teeth, sneaky crouched posture.
Muted desaturated palette: dark browns, cold greys, tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A small hunched goblin with a heavy coin sack on his back performs a quick sneaky stab.
He starts crouched low, holding his rusty knife close to his chest.
He pulls the knife back near his hip and leans his weight backwards for a short moment,
then springs forward to the left on his front foot and thrusts the knife straight ahead at chest height,
his arm fully extended, the coin sack swinging forward on his back from the momentum.
He then hops back to his original crouched position, knife close to his chest again.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A small hunched goblin with a coin sack on his back is struck by a blow from the left.
His head snaps back, his body jerks backwards to the right, eyes squeezed shut,
he clutches his coin sack protectively with his free hand so no coin falls,
then he regains his balance and returns to his crouched stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 6. Percepteur d'os — à distance, positions 3-4

Remplace l'ancien « Squelette mineur » (décision du 2026-12-04).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a cursed skeleton tax collector, tarnished gold coins fused into its ribcage,
rusted heavy crossbow held in both hands, tattered dark tax-collector robe with a ledger hanging at the belt,
broken chains around its arms, dull gold glow from its empty eye sockets, gaunt bony silhouette.
Muted desaturated palette: dark browns, cold greys, tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A skeleton in a tattered robe fires a heavy rusted crossbow.
He starts standing still, holding the crossbow low in both bony hands.
He raises the crossbow to shoulder height and aims straight to the left, his skull tilting down to look along the bolt,
he holds the aim for a brief moment, then pulls the trigger:
the bolt shoots out to the left, the crossbow kicks upward and his upper body recoils slightly backwards,
his robe and chains sway from the recoil.
He then lowers the crossbow back to his original resting position.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A skeleton in a tattered robe holding a crossbow is struck by a blow from the left.
His ribcage and skull rattle, his whole bony frame jolts backwards to the right,
a few loose bone fragments and a tarnished coin shake loose,
the chains on his arms swing wildly, then he steadies himself and returns to his standing pose, crossbow still in hand.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 7. Mimique — corps à corps, tank, position 1 (Character Type : Custom)

**Prompt du personnage :**
```
Same art style as the reference, but a completely different creature:
a treasure chest mimic, rotten dark wood and corroded gold bands,
open lid revealing a mouth full of jagged teeth and a long purple-grey tongue,
tarnished gold coins spilling out, small clawed wooden legs.
Muted desaturated palette: dark browns, cold greys, tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

Pas de template pour une créature non humanoïde : tout passe par Custom.

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A treasure chest mimic with clawed wooden legs breathes slowly in place.
Its lid lifts open slightly to reveal its jagged teeth, its tongue twitches and slides over the teeth,
then the lid slowly lowers again almost closed. The motion is slow, heavy and menacing, looping smoothly.
The chest body does not move from its spot.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, legs stay on the same ground line.
```

**Attaque :**
```
A treasure chest mimic with clawed wooden legs performs a biting lunge.
It starts sitting still with its lid almost closed.
It crouches down on its small legs and opens its lid wide, showing all its jagged teeth and its long tongue,
then it leaps forward to the left in a short low jump and snaps its lid shut hard like jaws biting,
a few tarnished coins fly out of its mouth from the impact.
It then hops back to its original spot and settles with its lid almost closed.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, legs stay on the same ground line.
```

**Coup reçu :**
```
A treasure chest mimic with clawed wooden legs is struck by a blow from the left.
Its lid slams shut, the whole chest jolts and slides backwards to the right,
its wood creaks and splinters slightly, a few tarnished coins spill out from under the lid,
its legs scramble to regain balance, then it settles back in place.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, legs stay on the same ground line.
```


## 8. Prêteur sur gages — soutien, positions 2-3

Il soigne et protège ses alliés (Remise de dette, Caution) ; il frappe peu, avec son registre.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a gaunt elderly pawnbroker, hunched in a long threadbare dark coat with tarnished gold buttons,
a heavy iron-bound ledger held open in one hand, a quill and a small brass scale hanging from his belt,
round cracked spectacles, thin greedy smile, ink-stained bony fingers, several pawned rings on every finger,
narrow stooped silhouette.
Muted desaturated palette: dark browns, cold greys, tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque (sort de soutien) | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

Une seule animation d'attaque sert à toutes ses compétences : soin, protection et coup de registre. Le geste doit donc rester neutre, comme un trait de plume dans le registre.

**Attaque :**
```
A hunched elderly pawnbroker holding an open iron-bound ledger performs a writing gesture.
He starts standing still, the ledger open in his left hand, the quill in his right hand.
He raises the quill high with a theatrical flourish, leaning slightly backwards,
then he strikes a long firm line across the open page of the ledger, a faint dull gold glow rising from the page,
and he snaps the ledger shut with a sharp motion, holding it out in front of him to the left.
He then lowers the ledger and returns to his original pose.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A hunched elderly pawnbroker holding an iron-bound ledger is struck by a blow from the left.
He staggers backwards to the right, his spectacles slip down his nose,
he hugs the ledger tightly against his chest to protect it, a few loose pages flutter out,
then he pushes his spectacles back up and returns to his standing pose.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 9. Huissier spectral — à l'arrière, pose des statuts, positions 3-4

Un fantôme d'huissier, mort en saisissant les biens d'une veuve. Il affaiblit (Sommation) et fait brûler (Fièvre de l'or).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a translucent ghostly bailiff floating slightly above the ground, pale grey-blue spectral body fading into wisps below the waist,
an old-fashioned bailiff's coat and a tall crumpled hat, a long rolled seizure warrant sealed with tarnished gold wax in one hand,
a heavy iron key ring hanging from the other hand, hollow glowing dull gold eyes, grim emaciated face,
tall thin eerie silhouette.
Muted desaturated palette: cold greys, pale spectral blue-grey, dark browns, tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) : il flotte, le template marcherait mal | [ ] |
| Attaque (sort) | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A translucent ghostly bailiff floats in place, bobbing slowly up and down,
the wisps of his lower body drifting and curling, his key ring swaying gently,
his rolled warrant held against his chest. The motion is slow and eerie, looping smoothly.
He does not move from his spot.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view.
```

**Attaque :**
```
A translucent ghostly bailiff casts a curse by reading a warrant.
He starts floating still, the rolled warrant held against his chest.
He unrolls the long warrant with one sharp motion and holds it out in front of him to the left,
his glowing eyes flare brighter, a wave of dull gold dust and pale spectral mist blows off the page toward the left,
then he rolls the warrant back up and returns to his floating pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view.
```

**Coup reçu :**
```
A translucent ghostly bailiff is struck by a blow from the left.
His spectral body flickers and partially dissolves into mist, jolting backwards to the right,
his hat tilts and his key ring rattles, then his body reforms and he returns to his floating pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view.
```

---

# BOSS

## 10. Le Thésaurier — Avarice (donjon 3)

Taille : la plus grande disponible. Si c'est 64px, il sera agrandi ×2 dans le jeu. Canvas des animations : agrandir au maximum, ses bras dépassent facilement.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a towering bloated noble merchant fused with his treasure, crown made of melted gold coins,
several grasping extra arms clutching jewels, keys and coin purses,
rich rotting velvet robes, tarnished gold coins embedded in his flesh,
massive imposing silhouette, menacing and grotesque, embodiment of the sin of Greed.
Muted desaturated palette: dark browns, cold greys, dominant tarnished gold accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| **Vol** (mécanique) | Custom (prompt ci-dessous) — PRIORITAIRE ; joué par sa compétence Main avide (vol annoncé un tour à l'avance) | [ ] |
| Coup reçu | Custom, ou flash rouge dans Phaser | [ ] |
| Mort | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A towering bloated merchant boss with several extra arms breathes heavily in place.
His huge belly rises and falls slowly, his many arms slowly tighten their grip on the jewels and coin purses they hold,
fingers twitching greedily, his melted-coin crown catching a faint glint of light.
He does not move from his spot. The motion is slow, heavy and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Attaque :**
```
A towering bloated merchant boss with several extra arms performs a crushing slam.
He starts standing with his arms clutching his treasures.
He raises three of his extra arms high above his head, leaning his heavy body backwards,
then he brings all three arms crashing down together in front of him to the left, fists hitting the ground,
his whole body lurching forward with the weight of the blow, coins bursting from his flesh on impact.
He then slowly straightens back up and returns to his original stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Vol :**
```
A towering bloated merchant boss with several extra arms steals an item.
He starts standing with his arms clutching his treasures.
One of his extra arms stretches unnaturally long, reaching far out to the left, fingers spread wide and grasping,
the hand closes tightly around something, then the long arm pulls back toward his body,
and he clutches the stolen item against his chest with a satisfied greedy hunch of his shoulders.
He then returns to his original stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A towering bloated merchant boss with several extra arms is struck by a blow from the left.
His massive body recoils backwards to the right, his arms flail and nearly drop their treasures,
a burst of tarnished coins spills from a wound in his flesh, his crown tilts,
then he recovers his balance and returns to his stance, clutching his treasures tighter.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Mort :**
```
A towering bloated merchant boss with several extra arms dies.
His many arms let go of their jewels and coin purses one after another,
his body sags and sinks down as if melting, his flesh crumbles into a growing pile of tarnished gold coins,
his melted-coin crown falls and rolls on top of the pile, until only a heap of coins remains.
Keep the exact same character design, colors and details while he collapses.
Side view, everything stays on the same ground line.
```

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
| 2026-12-05 | Monstres et boss | — | prompts d'action détaillés (départ → préparation → coup → retour) | — |
| 2026-12-07 | Prêteur sur gages, Huissier spectral | — | prompts ajoutés (nouveaux monstres de l'Avarice, phase 14) | — |
| | | | | |
