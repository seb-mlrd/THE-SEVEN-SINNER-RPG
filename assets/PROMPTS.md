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

# MONSTRES — Thème : Paresse (donjons 4 à 6)

Couleur d'accent : **`muted blue-grey`** à la place de l'or terni. Ambiance : cloître abandonné, dortoirs poussiéreux, brume, sommeil sans fin. Les poses restent lourdes et lentes, même en attaque.

## 11. Somnambule — corps à corps, positions 1-2

Il marche les yeux clos et s'effondre sur sa victime (Étreinte molle, Affaissement, qui engourdit).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a gaunt sleepwalking man in a long torn grey nightshirt, eyes closed, head lolling to one side,
arms hanging limply forward, bare dirty feet, thin dusty hair, a frayed blanket draped over one shoulder,
slack expressionless face, slouched shambling silhouette.
Muted desaturated palette: cold greys, dusty whites, muted blue-grey accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) : il oscille, le template respirerait trop vif | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A gaunt sleepwalking man in a torn nightshirt sways slowly in place with his eyes closed,
his head lolling gently from side to side, his limp arms swinging slightly, his blanket slipping on his shoulder.
He does not move from his spot. The motion is slow, drowsy and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Attaque :**
```
A gaunt sleepwalking man with closed eyes lunges in a heavy collapse.
He starts standing limply, arms hanging forward.
He tilts slowly forward to the left as if falling asleep on his feet,
then his whole body drops heavily onto the space in front of him, limp arms wrapping around it,
and he slowly pushes himself back up and returns to his swaying pose, eyes still closed.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A gaunt sleepwalking man with closed eyes is struck by a blow from the left.
His body jerks backwards to the right like a puppet, his head snaps back,
he does not open his eyes, then he slowly sways back into his drowsy standing pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 12. Limace de suie — corps à corps, positions 1-2 (Character Type : Custom)

Une limace énorme nourrie de cendres froides. Elle empoisonne (Bave de suie) et fait trébucher (Reptation, qui engourdit).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different creature:
a huge black slug as large as a crouching man, its glistening body coated in soot and cold ash,
a trail of dark slime beneath it, two drooping eye stalks, a wide toothless mouth dripping black ooze,
fragments of broken roof tiles and burnt wood stuck in its back, low and long silhouette.
Muted desaturated palette: charcoal blacks, ash greys, muted blue-grey highlights on the slime.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A huge soot-covered slug pulses slowly in place, its body swelling and contracting,
its drooping eye stalks swaying, a drop of black slime falling from its mouth.
It does not move from its spot. The motion is slow and looping smoothly.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, body stays on the same ground line.
```

**Attaque :**
```
A huge soot-covered slug spits and lunges.
It starts resting low on the ground.
It rears the front half of its body up, its mouth opening wide,
then it slams forward to the left and spits a thick stream of black ooze in front of it,
and it slowly sinks back down into its resting pose.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, body stays on the same ground line.
```

**Coup reçu :**
```
A huge soot-covered slug is struck by a blow from the left.
Its soft body caves in where it is hit and ripples backwards to the right, a puff of ash bursting off its back,
its eye stalks retract, then its body slowly swells back to shape and returns to its resting pose.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, body stays on the same ground line.
```

## 13. Frère berceur — soutien, positions 2-3

Un moine qui veille sur le sommeil des autres. Il soigne (Berceuse, régénération) et protège (Couverture) ; il frappe peu, avec un cierge éteint.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
an old heavy-lidded monk in a long dusty grey habit with a deep hood, a rope belt with a small hand bell,
a tall unlit church candle held like a staff in one hand, a folded grey wool blanket over his other arm,
half-closed sleepy eyes, soft round face, calm and unsettling, stooped silhouette.
Muted desaturated palette: dusty greys, faded browns, muted blue-grey accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque (sort de soutien) | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

Une seule animation d'attaque sert à ses trois compétences : le geste reste neutre, une bénédiction lente.

**Attaque :**
```
An old sleepy monk holding a tall unlit candle performs a slow blessing.
He starts standing still, the candle in one hand, the folded blanket over the other arm.
He raises the candle slowly and sways it from side to side as if rocking a cradle,
a faint pale blue-grey mist drifting from the wick toward the left,
then he lowers the candle and returns to his original pose, eyes half-closed.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
An old sleepy monk is struck by a blow from the left.
He staggers backwards to the right, his hood slips, the small bell at his belt rings,
he clutches his candle to keep his balance, then calmly straightens his hood and returns to his standing pose.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 14. Fileuse de brume — à l'arrière, pose des statuts, positions 3-4

Elle tisse le brouillard entre les lits. Elle engourdit le premier rang (Brume soporifique) et endort une cible (Fil de sommeil, qui étourdit).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a tall emaciated woman in a long tattered grey veil and layered gauze robes, her face hidden behind the veil except for pale lips,
long thin fingers holding a spindle from which pale threads of mist unravel,
wisps of fog trailing from the hem of her robes, very long fingernails, eerie elegant silhouette.
Muted desaturated palette: pale greys, ivory, muted blue-grey mist.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque (sort) | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A tall veiled woman slowly spins a spindle in place, pale threads of mist unwinding and drifting around her,
her veil and gauze robes stirring softly as if in a slow breeze.
She does not move from her spot. The motion is slow, hypnotic and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Attaque :**
```
A tall veiled woman casts a spell of sleep with her spindle.
She starts standing still, holding her spindle in front of her.
She lifts the spindle high and spins it quickly, gathering a thick coil of pale mist threads,
then she flicks her long fingers forward to the left and the threads shoot out in a drifting web of blue-grey fog,
and she lowers the spindle and returns to her original pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A tall veiled woman is struck by a blow from the left.
She bends backwards to the right, her veil whips around her face, the mist threads snap and scatter,
then she slowly gathers the threads back onto her spindle and returns to her standing pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 15. Gisant éveillé — corps à corps, tank, position 1

Un chevalier de marbre levé de son tombeau, arrêté à mi-chemin. Très résistant, très lent (Poing de pierre, Pesanteur qui engourdit le premier rang).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a heavy marble statue of a knight from a tomb effigy, come half to life, cracked grey stone armor,
hands still partly joined as if in prayer, a stone sword fused to his chest, a lion carved at his feet broken off,
dust and moss in the cracks, blank carved eyes, massive slow and imposing silhouette.
Muted desaturated palette: cold marble greys, dark moss green-grey, muted blue-grey shadows.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) : une statue ne respire pas | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A heavy marble knight statue stands almost perfectly still,
a faint trickle of dust falls from the cracks of his armor, his head turns very slightly with a grinding motion.
He does not move from his spot. The motion is minimal, heavy and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Attaque :**
```
A heavy marble knight statue performs a slow crushing punch.
He starts standing still, hands joined in front of his chest.
He slowly separates his stone hands with a cracking of marble and raises one fist high,
then he brings the fist down heavily in front of him to the left, a cloud of dust bursting on impact,
and he slowly returns his hands together to his original pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A heavy marble knight statue is struck by a blow from the left.
He barely moves, a chip of marble flies off his shoulder to the right, new cracks spread across his armor,
dust pours from the cracks, then he settles back into his still pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

---

# BOSS — Paresse

## 16. La Torpeur — Paresse (donjon 6)

Taille : la plus grande disponible. Une forme énorme, à demi allongée, qui ne se lève jamais complètement. Canvas des animations : agrandir au maximum.

Sa règle : toute l'équipe est ralentie (−30 % de vitesse) ; un héros qui passe son tour s'éveille (+50 % d'attaque et de puissance). Sous 50 % de PV, elle se rendort et ses plaies se referment.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
an immense pale sleeping giantess half-reclining on a decaying stone bed, wrapped in heavy grey shrouds thick with dust and cobwebs,
long tangled grey hair spilling to the floor, heavy closed eyelids, a slack sorrowful face,
enormous limp arms resting on the bed, several sleeping figures tangled in her shrouds,
a cracked bronze church bell hanging from the headboard, massive low and sprawling silhouette, embodiment of the sin of Sloth.
Muted desaturated palette: dusty greys, pale ivory skin, dominant muted blue-grey accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) : Écrasement lent | [ ] |
| **Bâillement** (sort) | Custom (prompt ci-dessous) — joué par Bâillement et Berceuse funèbre | [ ] |
| Coup reçu | Custom, ou flash rouge dans Phaser | [ ] |
| Mort | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
An immense sleeping giantess half-reclining on a stone bed breathes slowly and deeply,
her chest rising and falling under the dusty shrouds, a strand of hair stirring with each breath,
the sleeping figures in her shrouds shifting slightly, the cracked bell swaying faintly.
She does not move from her spot. The motion is very slow, heavy and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, the bed stays on the same ground line.
```

**Attaque :**
```
An immense sleeping giantess performs a slow crushing blow without waking.
She starts reclining still, her enormous arm resting on the bed.
She slowly lifts the enormous limp arm, dust and cobwebs falling from it,
then lets it fall heavily in front of her to the left, crushing the ground with a burst of dust,
and she slowly drags the arm back onto the bed and returns to her sleeping pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, the bed stays on the same ground line.
```

**Bâillement :**
```
An immense sleeping giantess yawns.
She starts reclining still with her eyes closed.
She slowly tilts her head back and opens her mouth in an enormous yawn,
a heavy wave of pale blue-grey mist rolls out of her mouth toward the left and spreads along the ground,
then she closes her mouth, her head sinks back down and she returns to her sleeping pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, the bed stays on the same ground line.
```

**Mort :**
```
An immense sleeping giantess dies.
Her breathing slows and stops, her enormous arm slides off the bed,
her body slowly deflates and sinks into the shrouds, which collapse into a heap of dust and grey cloth,
the sleeping figures crumble to dust, and the cracked bell falls and lies on top of the heap.
Keep the exact same character design, colors and details while she collapses.
Side view, everything stays on the same ground line.
```

---

# MONSTRES — Thème : Gourmandise (donjons 7 à 9)

Couleur d'accent : **`sickly orange`** à la place de l'or terni. Ambiance : cuisines souterraines, réfectoires pourrissants, chair, graisse, mouches. Rien de comique : la faim est une torture, pas une farce.

## 17. Goinfre — corps à corps, positions 1-2

Il fonce ventre en avant (Coup de panse, qui peut repousser) et mord sans mâcher (Morsure goulue, saignement).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a grotesquely obese man in a torn stained butcher's apron, bare greasy arms, a distended belly straining his rags,
a stained napkin still tied around his thick neck, broken teeth, small hungry eyes in a swollen face,
bits of food and grime on his chin, heavy hunched silhouette.
Muted desaturated palette: dirty browns, pale greasy skin, dark reds, sickly orange accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A grotesquely obese man in a butcher's apron charges belly-first.
He starts standing heavily, arms hanging at his sides.
He leans back, gathering his weight, then he lunges forward to the left and slams his huge belly into the space in front of him,
his jaws snapping shut in a wide bite at the same moment,
and he waddles back and returns to his original stance, chewing.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A grotesquely obese man in a butcher's apron is struck by a blow from the left.
His huge belly ripples, he staggers backwards to the right, wheezing, his napkin flaps,
then he steadies himself with a grunt and returns to his standing pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 18. Larve gloutonne — corps à corps, positions 1-2 (Character Type : Custom)

Rapide et fragile ; elle suce et empoisonne (Succion). L'Insatiable en appelle deux sous 50 % de PV.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different creature:
a pale bloated maggot the size of a large dog, translucent wrinkled skin showing dark organs inside,
a round lamprey-like mouth ringed with tiny teeth, short stubby legs along its belly,
glistening with slime, low and plump silhouette.
Muted desaturated palette: sickly pale yellows, greyish whites, dark reds, sickly orange accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A pale bloated maggot pulses in place, its body contracting and swelling,
its round toothed mouth opening and closing slowly, its stubby legs twitching.
It does not move from its spot. The motion is slow and looping smoothly.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, body stays on the same ground line.
```

**Attaque :**
```
A pale bloated maggot lunges to bite.
It starts resting low on the ground.
It rears up its front end, its round mouth opening wide to show rings of tiny teeth,
then it lunges forward to the left and latches onto the space in front of it, its body pulsing as it sucks,
and it lets go and slides back into its resting pose.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, body stays on the same ground line.
```

**Coup reçu :**
```
A pale bloated maggot is struck by a blow from the left.
Its soft body squashes and recoils backwards to the right, a spurt of slime flying off,
then it swells back to shape and returns to its resting pose.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, body stays on the same ground line.
```

## 19. Cuisinier damné — soutien, positions 2-3

Il nourrit ses alliés : il les soigne (Ragoût infâme) et les met en rage (Festin) ; il frappe peu, avec sa louche.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a gaunt undead cook in a filthy stained apron and a collapsed chef's hat, grey sunken skin,
a large iron ladle in one hand, a small steaming cauldron hanging from a chain in the other,
knives and hooks at his belt, a grim fixed smile, tall stooped silhouette.
Muted desaturated palette: greasy browns, cold greys, dark reds, sickly orange steam accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque (sort de soutien) | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

Une seule animation d'attaque pour ses trois compétences : le geste reste neutre, une louche servie.

**Attaque :**
```
A gaunt undead cook serves a ladle of stew.
He starts standing still, the ladle in one hand and the small cauldron hanging from the other.
He dips the ladle into the steaming cauldron, lifts it high with a flourish,
then he swings it forward to the left, flinging a thick splash of stew and sickly orange steam in front of him,
and he lowers the ladle and returns to his original pose.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A gaunt undead cook is struck by a blow from the left.
He staggers backwards to the right, his collapsed hat slides over one eye, the cauldron swings on its chain and slops over,
then he straightens his hat and returns to his standing pose.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 20. Essaim de mouches — à l'arrière, pose des statuts, positions 3-4 (Character Type : Custom)

Un nuage de mouches à forme vaguement humaine. Il donne la nausée au premier rang (Nuée bourdonnante) et empoisonne (Piqûre infectée).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different creature:
a dense swarm of black carrion flies forming the vague shape of a hunched man leaning over a plate,
the silhouette constantly shifting, a few larger bloated flies visible at its edges,
a faint rotten haze around it, no solid body, eerie flickering silhouette.
Muted desaturated palette: blacks, dark greys, dirty greens, faint sickly orange haze.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) : un essaim ne respire pas | [ ] |
| Attaque (sort) | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A swarm of black flies shaped like a hunched man hovers in place,
the flies constantly buzzing and shifting while the overall shape stays the same, a few flies drifting away and returning.
It does not move from its spot. The motion is restless and looping smoothly.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view.
```

**Attaque :**
```
A swarm of black flies shaped like a hunched man attacks.
It starts hovering in its hunched shape.
The shape stretches and leans forward, then a thick stream of flies bursts out toward the left in a buzzing cloud with a faint sickly orange haze,
and the flies swirl back and the swarm reforms into its hunched shape.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view.
```

**Coup reçu :**
```
A swarm of black flies shaped like a hunched man is struck by a blow from the left.
The swarm scatters outward to the right in a burst of flies, losing its shape for a moment,
then the flies gather back together and the swarm reforms into its hunched shape.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view.
```

## 21. Panse ambulante — corps à corps, tank, position 1

Un ventre énorme sur des jambes, cousu d'autres ventres. Gros PV, très lent (Écrasement ventru, Régurgitation qui donne la nausée).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different creature:
a huge walking stomach on two thick stumpy legs, its body made of several bloated bellies crudely stitched together with rope,
a wide mouth split across the top of the belly, small useless arms, swollen veins and stretched grey skin,
massive heavy silhouette.
Muted desaturated palette: grey and purplish flesh, dark reds, dirty browns, sickly orange accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A huge walking stomach on stumpy legs heaves slowly in place, its stitched bellies rising and falling,
its wide mouth opening slightly with each breath, its small arms twitching.
It does not move from its spot. The motion is slow, heavy and looping smoothly.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, feet stay on the same ground line.
```

**Attaque :**
```
A huge walking stomach on stumpy legs performs a crushing belly slam.
It starts standing heavily.
It rocks backwards on its stumpy legs, then throws its whole bloated body forward to the left,
crashing down onto the ground in front of it with a burst of dust,
and it slowly rocks back upright and returns to its original stance.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A huge walking stomach on stumpy legs is struck by a blow from the left.
Its bloated body wobbles and ripples backwards to the right, a stitch tears open slightly,
then it settles and returns to its standing pose.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, feet stay on the same ground line.
```

---

# BOSS — Gourmandise

## 22. L'Insatiable — Gourmandise (donjon 9)

Taille : la plus grande disponible. Canvas des animations : agrandir au maximum.

Sa règle : elle aspire une part de chaque soin reçu par l'équipe, et grandit à chaque fois ; elle dévore les consommables du sac (annoncé un tour à l'avance). Sous 50 % de PV, deux Larves gloutonnes sortent de ses plis.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a colossal bloated queen sprawled on a throne made of gnawed bones and broken plates,
her body an enormous mass of pale folded flesh spilling over the throne, a tarnished crown sunk into her swollen head,
a huge gaping mouth with too many teeth, long thin greedy arms reaching out with grasping fingers,
rotting royal robes torn by her size, scraps of food and bones around her, massive grotesque silhouette, embodiment of the sin of Gluttony.
Muted desaturated palette: pale greyish flesh, dark reds, dirty browns, dominant sickly orange accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) : Morsure vorace | [ ] |
| **Engloutir** (mécanique) | Custom (prompt ci-dessous) — joué par Engloutir (dévore un objet du sac, annoncé un tour à l'avance) ; sert aussi d'animation « vol » | [ ] |
| Coup reçu | Custom, ou flash rouge dans Phaser | [ ] |
| Mort | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A colossal bloated queen sprawled on a throne of bones breathes heavily in place,
her huge folds of flesh rising and falling, her gaping mouth chewing slowly on nothing,
her long thin fingers drumming impatiently on the bones of the throne.
She does not move from her spot. The motion is slow, heavy and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, the throne stays on the same ground line.
```

**Attaque :**
```
A colossal bloated queen on a throne of bones performs a devouring bite.
She starts sprawled on her throne, mouth closed.
She leans her enormous head forward to the left, her mouth opening impossibly wide,
then her jaws snap shut on the space in front of her with a violent crunch,
and she pulls her head back and returns to her sprawled pose, chewing.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, the throne stays on the same ground line.
```

**Engloutir :**
```
A colossal bloated queen on a throne of bones snatches and swallows an item.
She starts sprawled on her throne.
One of her long thin arms shoots out far to the left, fingers spread and grasping,
the hand closes on a small glass vial, then the arm pulls back to her face,
and she tips the vial into her gaping mouth and swallows it whole, her body swelling slightly with satisfaction.
She then returns to her sprawled pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, the throne stays on the same ground line.
```

**Mort :**
```
A colossal bloated queen on a throne of bones dies.
Her long arms fall limp, her enormous body sags and deflates fold by fold,
her mass slumps off the throne and spills onto the ground, the tarnished crown rolls from her head,
until only a heap of grey flesh and broken bones remains beside the empty throne.
Keep the exact same character design, colors and details while she collapses.
Side view, everything stays on the same ground line.
```

---

# MONSTRES — Thème : Orgueil (donjons 10 à 12)

Couleur d'accent : **`deep royal purple`** à la place de l'or terni. Ambiance : galeries de miroirs, cours de palais mortes, statues, blasons, dorures écaillées. Les poses sont droites, hautaines, théâtrales.

## 23. Chevalier vaniteux — corps à corps, positions 1-2

Il frappe avec dédain (Estoc dédaigneux) et se protège derrière son écu armorié (Garde hautaine : Rempart sur lui-même).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a knight in ornate polished plate armor engraved with his own coat of arms, a tall plumed helmet with the visor raised,
a proud pale face with a sneer, a long thin sword held elegantly, a large heraldic shield with a purple and silver crest,
a flowing purple cape, upright arrogant silhouette.
Muted desaturated palette: cold steel greys, tarnished silver, dark purples, deep royal purple accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
An arrogant knight in ornate plate armor performs a disdainful thrust.
He starts standing upright, shield raised, sword held low.
He lifts his chin, draws the sword back with a slow elegant flourish,
then he thrusts it straight forward to the left in one precise motion,
and he withdraws the sword with a little flick and returns to his proud stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
An arrogant knight in ornate plate armor is struck by a blow from the left.
He steps back to the right behind his shield, his plume shaking, an outraged expression on his face,
then he straightens his armor with a disdainful gesture and returns to his proud stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 24. Duelliste déchu — corps à corps, rapide, positions 1-2

Rapide et fragile ; il ouvre la chair (Fente, saignement) et garde un coup pour la fin (Botte secrète).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a gaunt dead duelist in a once-elegant slashed doublet and a wide feathered hat, pale grey skin, a thin mustache,
a long rapier in one hand and a parrying dagger in the other, a fatal wound still visible through his doublet,
lean graceful silhouette in a fencing stance.
Muted desaturated palette: faded blacks, cold greys, dark reds, deep royal purple accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) : garde d'escrime | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A gaunt dead duelist stands in a fencing guard, rapier pointed forward, dagger held back,
shifting his weight lightly from one foot to the other, the tip of his rapier making small circles.
He does not move from his spot. The motion is light, tense and looping smoothly.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Attaque :**
```
A gaunt dead duelist performs a fencing lunge.
He starts in his fencing guard.
He springs forward in a long low lunge to the left, his rapier extended in a straight line, his back arm raised for balance,
the blade flicking in a quick slash at the end of the lunge,
then he recovers back into his fencing guard.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A gaunt dead duelist is struck by a blow from the left.
He twists and steps back to the right, his hat tipping, his dagger raised too late,
then he snaps back into his fencing guard with a cold glare.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 25. Héraut couronné — soutien, positions 2-3

Il galvanise ses alliés (Fanfare : Rage) et les soigne de ses louanges (Éloge) ; il frappe peu, avec la hampe de sa bannière.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
an undead herald in a faded tabard embroidered with a crown, a tall narrow paper crown on his skull-like head,
a long banner pole with a tattered purple banner in one hand, a dented brass horn hanging at his side,
hollow eyes, jaw open as if still proclaiming, tall thin solemn silhouette.
Muted desaturated palette: faded purples, tarnished brass, bone white, dark greys, deep royal purple accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque (sort de soutien) | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

Une seule animation d'attaque pour ses trois compétences : il lève sa bannière et sonne du cor.

**Attaque :**
```
An undead herald raises his banner and blows his horn.
He starts standing still, the banner pole in one hand.
He plants the banner pole firmly, lifts the dented brass horn to his jaw and blows,
the tattered banner whips in a gust, a faint deep purple glow spreading toward the left,
then he lowers the horn and returns to his original pose.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
An undead herald is struck by a blow from the left.
He reels backwards to the right, his paper crown crumples, his banner sways,
then he steadies the banner, straightens his crown and returns to his solemn pose.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 26. Juge d'argent — à l'arrière, pose des statuts, positions 3-4

Il désigne un coupable (Condamnation : Marqué, que tous les ennemis visent) et écrase le premier rang de son mépris (Affaibli).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a tall gaunt judge in long black and deep purple robes with a high ermine collar, a silver mask with a cold expressionless face,
a powdered wig, a long silver gavel in one hand and a scroll of sentences in the other,
rigid imposing silhouette.
Muted desaturated palette: blacks, tarnished silver, ivory, deep royal purple accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque (sort) | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A masked judge pronounces a sentence.
He starts standing rigidly, the gavel in one hand and the scroll in the other.
He raises the silver gavel high above his head,
then he points it forward to the left like an accusing finger, a cold deep purple light flashing from his silver mask,
and he lowers the gavel and returns to his rigid pose.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A masked judge is struck by a blow from the left.
He staggers backwards to the right, his silver mask tilts, his scroll unrolls and flutters,
then he straightens his mask with a slow cold gesture and returns to his rigid pose.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 27. Statue de gloire — corps à corps, tank, position 1

Une statue de héros oublié, animée par son propre orgueil. Grosse défense, très lente (Coup de socle, Éclat de marbre qui peut étourdir).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a heroic marble statue of a nameless champion striking a triumphant pose, one arm raised holding a laurel wreath,
a cracked marble cloak, gilded details flaking off, standing on a heavy square pedestal that it drags along,
blank white eyes, chipped nose, massive rigid silhouette.
Muted desaturated palette: white and grey marble, flaking gold leaf, dark shadows, deep royal purple accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) : une statue ne respire pas | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A heroic marble statue holds its triumphant pose almost perfectly still,
a flake of gold leaf drifts down from its cloak, its raised arm trembles very slightly with a grinding sound.
It does not move from its spot. The motion is minimal and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, the pedestal stays on the same ground line.
```

**Attaque :**
```
A heroic marble statue performs a crushing blow.
It starts in its triumphant pose.
It slowly leans its whole body forward to the left, lifting the front of its heavy pedestal,
then slams the pedestal down onto the ground in front of it with a burst of marble shards and dust,
and it slowly straightens back into its triumphant pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, the pedestal stays on the same ground line.
```

**Coup reçu :**
```
A heroic marble statue is struck by a blow from the left.
It barely moves, a chip of marble flies off to the right, a new crack runs across its face,
then it settles back into its triumphant pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, the pedestal stays on the same ground line.
```

---

# BOSS — Orgueil

## 28. Le Couronné — Orgueil (donjon 12)

Taille : la plus grande disponible. Canvas des animations : agrandir au maximum.

Sa règle : à chaque round, il marque le héros qui a fait le plus de dégâts au round précédent ; les ennemis visent ce héros en priorité, et le Couronné riposte à chacun de ses coups. Sous 50 % de PV, il entre en rage et se protège.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a tall gaunt self-crowned king in magnificent but decaying royal regalia, a towering spiked crown too large for his head,
a long ermine-trimmed deep purple mantle trailing behind him, a heavy jeweled longsword held point-down before him,
a cold beautiful face frozen in contempt, rings on every finger, a broken mirror shard hanging from a chain at his chest,
majestic imposing silhouette, embodiment of the sin of Pride.
Muted desaturated palette: tarnished gold, ivory, cold greys, dominant deep royal purple accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) : Sentence | [ ] |
| **Riposte** (mécanique) | Custom (prompt ci-dessous) — jouée quand il riposte contre un héros marqué | [ ] |
| Coup reçu | Custom, ou flash rouge dans Phaser | [ ] |
| Mort | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A tall self-crowned king stands majestically in place, both hands resting on the pommel of his sword planted point-down,
his chin raised, his mantle stirring slightly, his cold eyes slowly scanning from side to side with contempt.
He does not move from his spot. The motion is slow, regal and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Attaque :**
```
A tall self-crowned king delivers a sentence with his sword.
He starts standing with both hands on the pommel of his planted sword.
He lifts the heavy sword high above his head with both hands, his mantle sweeping behind him,
then brings it down in a slow, crushing vertical cut in front of him to the left,
and he plants the sword point-down again and returns to his majestic stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Riposte :**
```
A tall self-crowned king ripostes with contempt.
He starts standing with both hands on the pommel of his planted sword.
Without moving his feet, he snaps the sword up and lashes out in one fast horizontal backhand cut toward the left,
a flash of deep purple light following the blade,
then he immediately plants the sword back down and resumes his majestic stance, chin raised.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Mort :**
```
A tall self-crowned king dies.
He staggers, his sword slips from his hands and falls, he drops to his knees,
his towering crown slides from his head and rolls on the ground, revealing it was only painted iron,
and he collapses face-down onto his trailing mantle and lies still.
Keep the exact same character design, colors and details while he collapses.
Side view, everything stays on the same ground line.
```

---

# MONSTRES — Thème : Colère (donjons 13 à 15)

Couleur d'accent : **`burning crimson red`** à la place de l'or terni. Ambiance : fosses de combat, forges, braises, fumée, chaînes, sable taché de sang. Les poses sont tendues, penchées en avant, prêtes à frapper.

## 29. Écorché furieux — corps à corps, positions 1-2

Un combattant de fosse à la peau arrachée. Il frappe sans réfléchir (Coup rageur) et s'enrage lui-même (Hurlement : Rage).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a gaunt pit fighter whose skin has been flayed in strips, raw red muscle showing on his arms and chest,
crude iron shackles still hanging from his wrists with broken chains, a jagged cleaver in one hand,
bared teeth, bulging furious eyes, hunched forward aggressive silhouette.
Muted desaturated palette: dried blood browns, ash greys, rusted iron, burning crimson red accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A flayed pit fighter performs a furious cleaver blow.
He starts hunched forward, the cleaver held low, chains swinging from his wrists.
He raises the cleaver high above his head with a scream,
then he brings it down hard in front of him to the left, his whole body following the blow,
and he straightens back into his hunched stance, panting.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A flayed pit fighter is struck by a blow from the left.
He staggers back to the right, then immediately lunges his head forward with a roar of rage,
and returns to his hunched stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 30. Molosse enragé — corps à corps, rapide, positions 1-2 (Character Type : Custom)

Un chien de combat rapide et fragile ; il mord pour faire saigner (Morsure sauvage) ou déchirer (Croc déchirant).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different creature:
a huge emaciated war mastiff with a spiked iron collar and a broken chain, patches of fur torn away showing scars,
foam dripping from its jaws, red glowing eyes, hackles raised, low crouching four-legged silhouette.
Muted desaturated palette: dirty greys, dark browns, rusted iron, burning crimson red accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom : grogne en place, flancs qui se soulèvent | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A huge war mastiff performs a savage bite.
It starts crouched low, growling, its chain dragging on the ground.
It springs forward to the left with its jaws wide open,
snaps them shut violently and shakes its head from side to side,
then it jumps back to its crouching position.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, paws stay on the same ground line.
```

**Coup reçu :**
```
A huge war mastiff is struck by a blow from the left.
It yelps and skids back to the right, then lowers its head and growls even louder,
and returns to its crouching position.
Keep the exact same creature design, proportions, colors and details in every frame.
The creature faces left the whole time. Side view, paws stay on the same ground line.
```

## 31. Prêtre de la rage — soutien, positions 2-3

Il prêche la vengeance (Sermon ardent : Rage sur un allié), referme les plaies au fer rouge (Cautérisation : soin) ; coup d'encensoir faible.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a fanatical priest in a scorched black cassock, a red stole embroidered with flames, a shaved scarred head,
an iron censer on a chain spewing thick red smoke in one hand, a branding iron glowing at his belt,
mouth open mid-sermon, one fist raised, zealous upright silhouette.
Muted desaturated palette: charred blacks, ash greys, dull bronze, burning crimson red accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) : coup d'encensoir | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A fanatical priest swings his censer.
He starts standing upright, the smoking censer hanging from its chain.
He whirls the censer in a wide circle above his head, trailing red smoke,
then he slams it forward to the left on the end of its chain,
and he pulls it back and returns to his preaching stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A fanatical priest is struck by a blow from the left.
He reels back to the right, clutching his chest, his censer swinging wildly,
then he raises his fist again and returns to his preaching stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 32. Incendiaire — à l'arrière, pose des statuts, positions 3-4

Il met le feu (Brandon : brûlure) et attise la colère des héros (Invective : Emporté, +20 % d'attaque mais −30 % de défense).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a thin hooded arsonist in a soot-covered rag coat, a burn-scarred face half hidden by a scarf,
a flaming torch in one hand and a clay pot of burning pitch in the other, bottles of oil hanging from his belt,
a wild grin, wiry crouched silhouette.
Muted desaturated palette: soot blacks, ash greys, dirty browns, burning crimson red and ember accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A hooded arsonist throws a pot of burning pitch.
He starts crouched, the torch in one hand and the clay pot in the other.
He lights the pot with the torch, it bursts into flame,
then he hurls it in a high arc to the left,
and he steps back and returns to his crouched stance, grinning.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A hooded arsonist is struck by a blow from the left.
He stumbles back to the right, nearly dropping his torch, sparks scattering,
then he catches it and returns to his crouched stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 33. Colosse de braise — corps à corps, tank, position 1

Un géant de fonte et de charbon, lent et massif (Poing brûlant : brûlure, Onde de choc : zone, peut repousser).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a towering brute made of cracked black cast iron and coal, glowing embers visible through the cracks in his body,
huge anvil-like fists, a furnace grate where his chest should be, smoke rising from his shoulders,
a small head sunk between enormous shoulders, massive heavy silhouette.
Muted desaturated palette: black iron, charcoal greys, ash, glowing burning crimson red embers.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom : braises qui pulsent, fumée qui monte | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A towering iron and coal brute performs a burning punch.
He starts standing heavily, embers pulsing in his cracks.
He slowly draws one huge fist back, it glows brighter and brighter,
then he swings it forward to the left in a crushing punch with a burst of sparks,
and he slowly returns to his heavy stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A towering iron and coal brute is struck by a blow from the left.
He barely moves, a shower of sparks and ash bursts from his cracks,
then the embers flare up angrily and he settles back into his heavy stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

---

# BOSS — Colère

## 34. Le Furieux — Colère (donjon 15)

Taille : la plus grande disponible. Canvas des animations : agrandir au maximum.

Sa règle : chaque coup qu'il reçoit lui donne une pile de Colère montante (+8 % d'attaque, jusqu'à 8 piles, pour tout le combat). Il faut le frapper fort mais rarement. Sous 50 % de PV, il entre en rage.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a gigantic berserker warlord, his bare torso covered in old scars and fresh wounds that never closed,
a broken iron helm fused to his skull, a burning crimson glow in his eyes and in the cracks of his skin,
an enormous jagged two-handed axe dragging behind him, broken chains and trophies of past enemies hanging from his belt,
veins swollen, smoke rising from his shoulders, hulking forward-leaning silhouette, embodiment of the sin of Wrath.
Muted desaturated palette: ash greys, scorched blacks, dried blood browns, dominant burning crimson red accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) : Déferlement | [ ] |
| **Enragement** (mécanique) | Custom (prompt ci-dessous) — jouée quand il gagne une pile de Colère montante | [ ] |
| Coup reçu | Custom, ou flash rouge dans Phaser | [ ] |
| Mort | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A gigantic berserker warlord stands in place, breathing heavily, his shoulders rising and falling,
his huge axe resting on the ground beside him, smoke curling from his shoulders, his glowing eyes fixed ahead.
He does not move from his spot. The motion is heavy, tense and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Attaque :**
```
A gigantic berserker warlord unleashes a devastating axe blow.
He starts standing, breathing heavily, the axe resting beside him.
He heaves the huge axe up over his shoulder with both hands, roaring,
then brings it down in a wide, crushing diagonal swing in front of him to the left, sparks flying where it hits the ground,
and he drags the axe back and returns to his heavy stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Enragement :**
```
A gigantic berserker warlord grows angrier.
He starts standing, breathing heavily.
He throws his head back and roars, his veins swelling, the crimson glow in his eyes and cracks flaring brighter,
a burst of embers and smoke rising around him,
then he lowers his head and returns to his heavy stance, glowing slightly brighter than before.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Mort :**
```
A gigantic berserker warlord dies.
He staggers, still trying to raise his axe, then it slips from his hands and falls,
he drops to one knee, the crimson glow in his eyes and cracks slowly fading to grey ash,
and he collapses forward and lies still, smoke rising from his body.
Keep the exact same character design, colors and details while he collapses.
Side view, everything stays on the same ground line.
```

---

# MONSTRES — Thème : Envie (donjons 16 à 18)

Couleur d'accent : **`poisonous dark green`** à la place de l'or terni. Ambiance : jardins derrière des murs trop hauts, fenêtres éclairées vues de dehors, galeries de portraits sans visage, masques de peau, reflets déformés. Les poses sont tordues, penchées vers l'autre, les regards en coin.

## 35. Envieux défiguré — corps à corps, positions 1-2

Il s'est arraché le visage à force de vouloir celui d'un autre. Il griffe pour rendre jaloux (Griffure envieuse : Jalousie) et frappe avec rancœur (Coup amer).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a hunched gaunt man in ragged once-fine clothes stolen from someone else, too large for him,
his face torn and scratched away by his own nails, long cracked fingernails like claws,
one bulging jealous eye staring sideways, leaning forward reaching out with one clawed hand.
Muted desaturated palette: sickly pale skin, dirty greys, faded browns, poisonous dark green accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A hunched faceless man performs a jealous claw swipe.
He starts leaning forward, one clawed hand reaching out.
He pulls his arm back, his fingers spread like claws, his jealous eye narrowing,
then he lunges and rakes his nails across the air in front of him to the left,
and he pulls back into his hunched stance, staring sideways.
Keep the exact same character design, proportions, colors and clothing in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A hunched faceless man is struck by a blow from the left.
He recoils to the right, covering his torn face with both hands,
then he slowly lowers them and returns to his hunched stance, glaring.
Keep the exact same character design, proportions, colors and clothing in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 36. Contrefait — corps à corps, positions 1-2

Une copie mal faite d'un homme qui n'existe plus. Il rejoue sur vous la dernière compétence que vous lui avez lancée (Contrefaçon) ; sinon, il frappe dans le dos (Coup en traître : saignement).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a pale humanoid figure that looks like a badly made copy of a man, smooth waxy skin, features slightly misplaced,
a stitched seam running down the middle of its face, wearing an imitation of a hero's armor made of painted wood and cloth,
a crude copy of a sword in its hand, an empty polite smile, upright but subtly wrong silhouette.
Muted desaturated palette: waxy whites, dull greys, faded paint, poisonous dark green accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom : penche la tête d'un côté puis de l'autre, comme s'il observait | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A pale waxy copy of a man performs a mirrored strike.
He starts standing still, head tilted, watching.
He slowly raises his crude sword in a stiff, slightly delayed imitation of a hero's stance,
then he thrusts it forward to the left in one jerky motion,
and he lowers it and returns to his still, watching pose with an empty smile.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A pale waxy copy of a man is struck by a blow from the left.
He bends back to the right like soft wax, the seam on his face splitting slightly,
then he slowly straightens back up, his smile unchanged.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 37. Commère — soutien, positions 2-3

Elle sait tout de tout le monde. Elle sème le doute (Murmure perfide : Jalousie) et soigne ses alliés en souriant (Consolation hypocrite) ; coup de canne faible.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a thin old woman in a dark lace shawl and a high-collared mourning dress, a knotted walking cane,
a sharp hooked nose, narrow knowing eyes, a hand raised to her mouth as if whispering a secret,
a ring of old keys to other people's houses hanging from her belt, stooped but alert silhouette.
Muted desaturated palette: faded blacks, dusty greys, yellowed lace, poisonous dark green accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) : murmure | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A thin old woman whispers a poisonous secret.
She starts stooped, leaning on her cane.
She leans forward to the left, cups one hand around her mouth and whispers,
a faint wisp of dark green mist drifting from her lips toward the left,
then she straightens up with a satisfied smile and returns to her stooped stance.
Keep the exact same character design, proportions, colors and clothing in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A thin old woman is struck by a blow from the left.
She totters back to the right, clutching her shawl and her cane, her mouth open in offended outrage,
then she steadies herself and returns to her stooped stance.
Keep the exact same character design, proportions, colors and clothing in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 38. Guetteur — à l'arrière, pose des statuts, positions 3-4

Il passe ses nuits à la fenêtre des autres. Il prend vos bienfaits pour lui (Regard d'envie) et empoisonne d'un regard (Œil venimeux).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a tall thin hooded figure carrying a broken window frame on his back like a shrine,
his face hidden in shadow except for one enormous green-glowing eye, long thin fingers,
a small brass spyglass hanging around his neck, crouched peering silhouette.
Muted desaturated palette: dark greys, worn browns, dusty glass, poisonous dark green accents and glow.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A hooded watcher casts a venomous stare.
He starts crouched, peering ahead.
He slowly raises his head, his single huge eye opening wider and glowing dark green,
then a beam of sickly green light shoots from his eye toward the left,
and the glow fades and he lowers his head back into his crouched stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A hooded watcher is struck by a blow from the left.
He flinches back to the right, shielding his eye with one long hand, the window frame on his back rattling,
then he slowly peers out again and returns to his crouched stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 39. Colosse de bile — corps à corps, tank, position 1

Gonflé de tout ce qu'il n'a jamais eu. Gros PV, très lent (Poing aigre, Crachat de bile : zone, poison).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a huge bloated brute with sickly greenish-grey skin stretched tight, veins of dark green bile showing through,
wearing scraps of other people's finery sewn together, a jealous scowl on a small head,
heavy swollen fists, bile dripping from the corner of his mouth, massive slouching silhouette.
Muted desaturated palette: sickly greys, dirty yellows, faded stolen fabrics, poisonous dark green accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom : respiration lourde, gorge qui se gonfle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A huge bloated brute spits a gout of bile.
He starts slouching heavily.
His throat and cheeks swell up, he leans his head back,
then he spews a wide spray of dark green bile forward to the left,
and he wipes his mouth with the back of his fist and returns to his slouching stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A huge bloated brute is struck by a blow from the left.
His bloated body wobbles, a splash of green bile spatters out to the right,
then he grunts and settles back into his slouching stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

---

# BOSS — Envie

## 40. Le Miroir — Envie (donjon 18)

Taille : la plus grande disponible. Canvas des animations : agrandir au maximum.

Sa règle : au début de chaque round, il prend pour lui les bienfaits que porte l'équipe (Rage, Rempart, Régénération...). Son Reflet rejoue sur un héros la dernière compétence qu'on lui a lancée. Sous 50 % de PV, il entre en rage.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a tall slender figure made of cracked dark mirror glass, its body reflecting distorted fragments of other people's faces,
wearing a tattered gown or robe stitched from pieces of stolen clothing, a crown of broken mirror shards,
long fingers ending in sharp glass points, an empty smooth reflective face with no features of its own,
hovering slightly above the ground, elegant and unsettling silhouette, embodiment of the sin of Envy.
Muted desaturated palette: dark silvered glass, cold greys, faded stolen fabrics, dominant poisonous dark green accents and glow.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) : Éclats | [ ] |
| **Reflet** (mécanique) | Custom (prompt ci-dessous) — jouée quand il rejoue une compétence | [ ] |
| Coup reçu | Custom, ou flash vert dans Phaser | [ ] |
| Mort | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A tall figure of cracked mirror glass hovers in place,
the reflections on its body slowly shifting between different faces, its glass fingers twitching,
its featureless face slowly turning toward the left as if studying someone.
It does not move from its spot. The motion is slow, eerie and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, it stays at the same height above the ground.
```

**Attaque :**
```
A tall figure of cracked mirror glass shatters outward.
It starts hovering still.
It spreads its arms wide, cracks spreading across its body with a dark green glow,
then a burst of sharp glass shards flies out from its body toward the left,
and the cracks slowly close and it returns to its hovering pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, it stays at the same height above the ground.
```

**Reflet :**
```
A tall figure of cracked mirror glass copies an attack.
It starts hovering still.
Its featureless face ripples and briefly shows the reflection of a warrior's face,
its body twists into a mirrored imitation of a hero's attack stance, then it strikes forward to the left with a flash of dark green light,
and the reflection fades and it returns to its hovering pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, it stays at the same height above the ground.
```

**Mort :**
```
A tall figure of cracked mirror glass dies.
Cracks race across its whole body, the stolen faces in its reflections scream silently,
it shatters into a cascade of glass shards that fall to the ground,
leaving only an empty gown and a broken crown lying in the debris, with no reflection in any shard.
Keep the exact same character design, colors and details while it shatters.
Side view, everything stays on the same ground line.
```

---

# MONSTRES — Thème : Luxure (donjons 19 à 21)

Couleur d'accent : **`dark rose pink`** à la place de l'or terni. Ambiance : salons de velours fanés, tentures pourpres, vapeur des bains, bougies, soie déchirée, dorures ternies. Les poses sont lentes, langoureuses, trop proches. Rien d'explicite : la séduction passe par les regards, les gestes et les tissus.

## 41. Amant transi — corps à corps, positions 1-2

Il a tout donné pour une nuit. Il étreint à étouffer (Étreinte désespérée) et ses baisers alourdissent (Baiser amer : Langueur).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a gaunt pale young man in a faded wedding coat with torn lace cuffs, a withered rose pinned to his chest,
hollow lovesick eyes ringed with dark circles, arms reaching forward as if for an embrace, long dirty fingernails,
a broken locket hanging around his neck, swaying yearning silhouette.
Muted desaturated palette: faded ivory, dusty greys, dried petals, dark rose pink accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A gaunt lovesick young man performs a desperate embrace.
He starts swaying, arms half raised.
He opens his arms wide and lunges forward to the left,
then he wraps his arms around the empty air in front of him and squeezes with all his strength,
and he lets go and stumbles back into his swaying stance.
Keep the exact same character design, proportions, colors and clothing in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A gaunt lovesick young man is struck by a blow from the left.
He staggers back to the right, clutching the withered rose on his chest, petals falling,
then he straightens and reaches forward again, returning to his swaying stance.
Keep the exact same character design, proportions, colors and clothing in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 42. Courtisane masquée — corps à corps, rapide, positions 1-2

Rapide et fragile ; une lame cachée (Dague de jarretière : saignement) et un regard qui fait oublier de quel côté on se bat (Œillade : peut charmer 1 tour).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a slender masked woman in a dark layered gown with a high lace collar, a black lace masquerade mask hiding the upper half of her face,
a folding fan of black feathers in one hand, a thin stiletto dagger in the other, long gloves,
a faint knowing smile, elegant poised silhouette.
Muted desaturated palette: deep blacks, faded burgundy, tarnished silver, dark rose pink accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A slender masked woman performs a hidden dagger strike.
She starts poised, the open fan held before her face.
She lowers the fan slowly with a knowing look,
then in one quick motion she darts forward to the left and stabs with the stiletto hidden behind the fan,
and she steps back, raising the fan again, returning to her poised stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A slender masked woman is struck by a blow from the left.
She turns away to the right, shielding her mask with her fan, her gown swirling,
then she turns back with a cold smile and returns to her poised stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 43. Entremetteuse — soutien, positions 2-3

Elle soigne ses alliés d'un philtre (Philtre) et les enivre (Ivresse : Rage) ; coup d'éventail faible.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a plump middle-aged woman in an overdecorated faded velvet dress, heavy makeup cracking on her face,
a tall powdered wig with a wilted flower, a tray of small crystal vials of pink liquid in one hand,
a steel-ribbed fan hanging from her wrist, a sly calculating smile, upright matronly silhouette.
Muted desaturated palette: faded velvet reds, powdery greys, tarnished gold, dark rose pink accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Templates → Idle | [ ] |
| Attaque | Custom (prompt ci-dessous) : coup d'éventail | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A plump overdressed matron strikes with her fan.
She starts standing upright, holding her tray of vials.
She snaps her steel-ribbed fan shut with a flick of the wrist,
then she swings it down sharply in front of her to the left,
and she opens it again with a sly smile and returns to her upright stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A plump overdressed matron is struck by a blow from the left.
She totters back to the right, her vials clinking on the tray, her wig tilting,
then she steadies her wig with an offended huff and returns to her upright stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

## 44. Sirène des bains — à l'arrière, pose des statuts, positions 3-4

Elle chante dans la vapeur (Chant langoureux : zone, Langueur) et attire les héros vers elle (Appel des bains : tire d'une case).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a pale woman with long wet dark hair covering most of her body, wrapped in clinging grey silk veils,
the lower half of her body hidden in a curling mist of steam, her mouth open in a silent song,
empty glassy eyes, thin arms beckoning, eerie drifting silhouette.
Muted desaturated palette: wet greys, pale skin, cold steam whites, dark rose pink accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom : flotte dans la vapeur, cheveux qui ondulent | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A pale woman wrapped in veils sings a languid song.
She starts drifting in her mist.
She tilts her head back and opens her mouth wide, faint dark rose pink ripples of sound spreading toward the left,
her arms slowly beckoning forward,
then the ripples fade and she returns to her drifting pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, she stays at the same height in her mist.
```

**Coup reçu :**
```
A pale woman wrapped in veils is struck by a blow from the left.
Her body ripples like a reflection in water and the mist around her scatters to the right,
then the mist gathers again and she returns to her drifting pose.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, she stays at the same height in her mist.
```

## 45. Gardien du boudoir — corps à corps, tank, position 1

Une montagne de chair enchaînée à la porte de sa maîtresse. Grosse défense, très lent (Masse dorée ; Garde jalouse : Provocation sur lui-même).

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a towering bald brute in a faded silk loincloth and a gilded iron collar chained to a heavy door ring,
his massive body covered with old gold body paint now flaking off, a huge gilded mace in his hands,
a blank devoted stare, enormous immovable silhouette.
Muted desaturated palette: dusky skin, flaking gold, faded crimson silk, dark rose pink accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom : respire lourdement, la chaîne qui pend | [ ] |
| Attaque | Custom (prompt ci-dessous) | [ ] |
| Coup reçu | Custom (prompt ci-dessous) | [ ] |

**Attaque :**
```
A towering chained brute swings his gilded mace.
He starts standing heavily, the mace held across his body, his chain hanging.
He slowly raises the mace high over his shoulder, the chain clinking,
then brings it down in a crushing blow in front of him to the left,
and he slowly lifts it back across his body and returns to his heavy stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Coup reçu :**
```
A towering chained brute is struck by a blow from the left.
He barely moves, flakes of gold paint fall from his chest, his chain rattles,
then he plants his feet and returns to his heavy stance.
Keep the exact same character design, proportions, colors and equipment in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

---

# BOSS — Luxure

## 46. La Charmeresse — Luxure (donjon 21)

Taille : la plus grande disponible. Canvas des animations : agrandir au maximum.

Sa règle : son Baiser charme un héros, qui se bat pour elle pendant 2 tours (il frappe ses alliés et la soigne). Une purification le libère. Sous 50 % de PV, elle entre en rage.

**Prompt du personnage :**
```
Same art style as the reference, but a completely different character:
a tall gracefully beautiful woman in a flowing gown of torn dark rose silk and sheer black veils, a long train trailing behind her,
pale porcelain skin with faint cracks like an old doll, long dark hair woven with wilted roses and thorns,
a half-veiled face with a gentle sorrowful smile, one gloved hand extended invitingly, the other holding a thorned rose,
a faint perfumed mist curling around her, elegant and dangerous silhouette, embodiment of the sin of Lust.
Muted desaturated palette: porcelain whites, deep blacks, faded crimson, dominant dark rose pink accents.
Grim, serious, gothic mood inspired by Darkest Dungeon. No bright colors, not cute, not cartoon. Elegant, not revealing.
```

| Animation | Méthode | Statut |
|---|---|---|
| Idle | Custom (prompt ci-dessous) | [ ] |
| Attaque | Custom (prompt ci-dessous) : Caresse d'épines | [ ] |
| **Baiser** (mécanique) | Custom (prompt ci-dessous) — jouée quand elle charme un héros | [ ] |
| Coup reçu | Custom, ou flash rose dans Phaser | [ ] |
| Mort | Custom (prompt ci-dessous) | [ ] |

**Idle :**
```
A tall elegant woman in torn rose silk stands gracefully in place,
her veils and the train of her gown drifting slowly, the perfumed mist curling around her,
she slowly turns the thorned rose between her gloved fingers with a gentle smile.
She does not move from her spot. The motion is slow, graceful and looping smoothly.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Attaque :**
```
A tall elegant woman in torn rose silk performs a caress of thorns.
She starts standing gracefully, the thorned rose in her hand.
She extends her gloved hand slowly toward the left as if to caress a face,
then thorny vines lash out from her fingertips toward the left with a flash of dark rose pink,
and she withdraws her hand and returns to her graceful stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Baiser :**
```
A tall elegant woman in torn rose silk blows a charming kiss.
She starts standing gracefully.
She lifts her veil slightly, brings her gloved fingertips to her lips,
then blows a kiss toward the left, a swirl of dark rose pink mist and petals drifting away from her hand,
and she lowers her veil with a gentle smile and returns to her graceful stance.
Keep the exact same character design, proportions, colors and details in every frame.
The character faces left the whole time. Side view, feet stay on the same ground line.
```

**Mort :**
```
A tall elegant woman in torn rose silk dies.
The cracks across her porcelain skin spread, the roses in her hair wither and fall,
she sinks slowly to her knees in a pool of silk, her gentle smile fading,
and she collapses gracefully onto her side among the falling petals and lies still as the mist disperses.
Keep the exact same character design, colors and details while she collapses.
Side view, everything stays on the same ground line.
```

---

# À VENIR

Les 7 péchés ont leurs monstres et leurs boss. Reste le Manoir final et son boss, pas encore conçus (`DESIGN.md`, `PLAN.md` phase 16).

---

## Journal des générations

| Date | Personnage | Mode | Modifications du prompt | Résultat |
|---|---|---|---|---|
| 2026-12-04 | Gardien | Text, v3 | — | ✅ retenu |
| 2026-12-05 | Monstres et boss | — | prompts d'action détaillés (départ → préparation → coup → retour) | — |
| 2026-12-07 | Prêteur sur gages, Huissier spectral | — | prompts ajoutés (nouveaux monstres de l'Avarice, phase 14) | — |
| 2026-12-07 | Monstres de la Paresse, La Torpeur | — | prompts ajoutés (phase 14) | — |
| 2026-12-08 | Monstres de la Gourmandise, L'Insatiable | — | prompts ajoutés (phase 14) | — |
| 2026-12-08 | Monstres de l'Orgueil, Le Couronné | — | prompts ajoutés (phase 14) | — |
| 2026-12-08 | Monstres de la Colère, Le Furieux | — | prompts ajoutés (phase 14) | — |
| 2026-12-08 | Monstres de l'Envie, Le Miroir | — | prompts ajoutés (phase 14) | — |
| 2026-12-08 | Monstres de la Luxure, La Charmeresse | — | prompts ajoutés (phase 14) | — |
| | | | | |
