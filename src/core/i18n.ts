import strings from "../data/strings.fr.json";

const table: Record<string, string> = strings;

/** Texte affiché au joueur. Les `{nom}` sont remplacés par `vars.nom`. */
export function t(key: string, vars: Record<string, string | number> = {}): string {
  const raw = table[key];
  if (raw === undefined) return key;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}
