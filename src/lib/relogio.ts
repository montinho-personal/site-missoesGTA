// Filtro "Relógios": uma ficha entra se tem relógio entre as recompensas, mesmo quando o tipo principal é outro
// (o Kingpin, por exemplo, é "Dinheiro" e também dá um relógio de luxo).
const RELOGIO = /\brel[oó]gios?\b|\bwatch(es)?\b/i;

export function temRelogio(e: { reward?: string | null; tags?: string[] | null; title?: string | null }): boolean {
  if ((e.tags ?? []).some((t) => /^rel[oó]gios?$/i.test(t.trim()))) return true;
  return RELOGIO.test(e.reward ?? "") || RELOGIO.test(e.title ?? "");
}
