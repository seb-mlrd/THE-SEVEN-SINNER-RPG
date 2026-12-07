import strings from "../data/strings.fr.json";

const table: Record<string, string> = strings;

/** Texte affiché au joueur. Les `{nom}` sont remplacés par `vars.nom`. */
export function t(key: string, vars: Record<string, string | number> = {}): string {
  const raw = table[key];
  if (raw === undefined) return key;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}

/** La clé existe (textes facultatifs : répliques de boss, noms de donjon...). */
export function hasText(key: string): boolean {
  return key in table;
}

/** Nombre de variantes `prefix.1`, `prefix.2`... (s'arrête au premier numéro manquant). */
export function variantCount(prefix: string, suffix = ""): number {
  let n = 0;
  while (`${prefix}.${n + 1}${suffix}` in table) n++;
  return n;
}

/** Met la première lettre en majuscule (« l'Avarice » en début de phrase). */
export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
