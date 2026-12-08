// Barre d'actions du héros actif : ses compétences, puis Objets, Échanger et Passer.
// Les possibilités viennent du CombatManager ; la barre ne fait que les afficher et transmettre les clics.
import type Phaser from "phaser";
import type { Character } from "../../core/Character";
import type { CombatAction, CombatManager } from "../../core/combat/CombatManager";
import { runInventory } from "../../core/GameState";
import { t } from "../../core/i18n";
import { itemTooltipText } from "../ItemTooltip";
import { session } from "../session";
import type { Tooltip } from "../Tooltip";
import { Button } from "../ui";

/** Ce que le joueur est en train de choisir. */
export type Mode =
  | { kind: "busy" }
  | { kind: "choose" }
  | { kind: "skill"; skillId: string }
  | { kind: "items" }
  | { kind: "item"; slot: number }
  | { kind: "swap" };

export interface ActionBarOptions {
  scene: Phaser.Scene;
  cm: CombatManager;
  tooltip: Tooltip;
  top: number;
  mode: Mode;
  select(mode: Mode): void;
  play(action: CombatAction): void;
  hoverSkill(skillId: string | null, index: number): void;
}

const COL = 116, BTN_W = 112;

/** Unités qu'on peut désigner maintenant : celles de la compétence survolée, sinon celles du mode en cours. */
export function targetsFor(cm: CombatManager, mode: Mode, hoverSkillId: string | null): Character[] {
  const active = cm.active;
  if (!active || !cm.isPlayerTurn()) return [];
  if (hoverSkillId && cm.skillBlocker(active, hoverSkillId) === null) return cm.validTargets(active, hoverSkillId);
  switch (mode.kind) {
    case "skill": return cm.validTargets(active, mode.skillId);
    case "item": return cm.heroes.filter((h) => h.alive);
    case "swap": return cm.heroes.filter((h) => cm.canSwap(active, h));
    default: return [];
  }
}

/** Crée les boutons de la barre ; la scène les détruit quand elle change de mode. */
export function buildActionBar(o: ActionBarOptions): Button[] {
  const { scene, cm, mode, top } = o;
  const { db } = session;
  const active = cm.active!;
  const buttons: Button[] = [];
  const inItems = mode.kind === "items" || mode.kind === "item";
  const inSwap = mode.kind === "swap";

  // La liste des objets prend la place des compétences.
  if (!inItems) {
    active.skills.forEach((skill, i) => {
      const label = skill.manaCost > 0 ? `${skill.name}\n${t("combat.manaCost", { cost: skill.manaCost })}` : skill.name;
      buttons.push(new Button(scene, 10 + i * COL, top + 8, BTN_W, 30, label, () => o.select({ kind: "skill", skillId: skill.id }), 9)
        .setEnabled(cm.canUseSkill(active, skill.id))
        .setSelected(mode.kind === "skill" && mode.skillId === skill.id)
        .onHover(() => o.hoverSkill(skill.id, i), () => o.hoverSkill(null, i)));
    });
  }

  // Objets et Échanger deviennent « Retour » une fois ouverts : on revient aux compétences.
  const y = top + 42;
  const back = () => o.select({ kind: "choose" });
  const hasItems = cm.usableItemSlots().length > 0;
  const canSwap = cm.heroes.some((h) => cm.canSwap(active, h));
  buttons.push(
    new Button(scene, 10, y, BTN_W, 22, t(inItems ? "combat.back" : "combat.items"), inItems ? back : () => o.select({ kind: "items" })).setEnabled(hasItems || inItems).setSelected(inItems),
    new Button(scene, 10 + COL, y, BTN_W, 22, t(inSwap ? "combat.back" : "combat.swap"), inSwap ? back : () => o.select({ kind: "swap" })).setEnabled(canSwap || inSwap).setSelected(inSwap),
    new Button(scene, 10 + 2 * COL, y, BTN_W, 22, t(passRewarded(active) ? "combat.passRewarded" : "combat.pass"), () => o.play({ type: "pass" })),
  );

  if (inItems) {
    const usable = cm.usableItemSlots();
    runInventory(session.state).slots.forEach((s, i) => {
      const label = s ? `${db.item(s.itemId).name}${s.qty > 1 ? ` ×${s.qty}` : ""}` : t("inventory.empty");
      const x = 10 + (i % 4) * COL;
      const b = new Button(scene, x, top + 8 + Math.floor(i / 4) * 16, BTN_W, 15, label, () => o.select({ kind: "item", slot: i }), 8)
        .setEnabled(usable.includes(i))
        .setSelected(mode.kind === "item" && mode.slot === i);
      if (s) {
        // Un objet sans effet d'utilisation (équipement) est grisé : l'infobulle dit pourquoi.
        const warning = usable.includes(i) ? null : t("itemTip.notUsableInCombat");
        b.onHover(() => o.tooltip.show({ ...itemTooltipText(db, db.item(s.itemId)), warning }, x, top - 10), () => o.tooltip.hide());
      }
      buttons.push(b);
    });
  }
  return buttons;
}

/** Un statut du héros récompense le repos (Torpeur → Éveil) : le bouton Passer l'annonce. */
function passRewarded(unit: Character): boolean {
  return unit.combat.statuses.some((s) => (session.db.status(s.dataId).onPass?.length ?? 0) > 0);
}
