/** Erros comuns ao digitar o e-mail no celular. A sugestão só aparece: quem decide é a pessoa. */
const CERTOS = ["gmail.com", "hotmail.com", "outlook.com", "icloud.com", "yahoo.com.br", "yahoo.com", "live.com", "bol.com.br", "uol.com.br", "terra.com.br"];
/** Domínios de verdade parecidos com os de cima: nunca viram sugestão. */
const VALIDOS = new Set([...CERTOS, "mail.com", "ymail.com", "email.com", "hotmail.com.br", "outlook.com.br", "live.com.br", "me.com", "mac.com", "gmx.com", "ig.com.br", "globo.com"]);

/** Quantas letras é preciso trocar, tirar, pôr ou inverter para ir de uma palavra à outra. */
function distancia(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

/** "joao@gmial.com" → "joao@gmail.com". Devolve null quando o endereço parece certo. */
export function sugestaoDeEmail(raw: string): string | null {
  const m = /^([^@\s]+)@([^@\s]+)$/.exec(raw.trim().toLowerCase());
  if (!m || VALIDOS.has(m[2])) return null;
  if (m[2] === "gmail.com.br") return `${m[1]}@gmail.com`;
  const [melhor] = CERTOS.map((c) => ({ c, d: distancia(m[2], c) })).sort((a, b) => a.d - b.d);
  return melhor.d <= 2 && m[2].length >= 6 ? `${m[1]}@${melhor.c}` : null;
}
