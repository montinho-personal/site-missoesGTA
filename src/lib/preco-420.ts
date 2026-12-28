// A brincadeira do 4,20 (regra permanente do Montinho, 27/12/2026): onde o preço aparece em texto de divulgação, a piada vai junto.
// O manual está em docs/30-identidade-verbal.md. Três cuidados que o código garante:
// - se o preço mudar no painel, a piada some sozinha (nada de "4,20" ao lado de outro valor);
// - ela é só texto complementar: não entra em campo de preço, dados estruturados, recibo nem no botão de pagar;
// - a frase é fixa em cada lugar (ou em cada ficha), para a página não mudar a cada carregamento.

export const PIADAS_420 = [
  "Sim, 4,20. Entendedores entenderão. 😏",
  "4,20. Tu entendeu, né? 😏",
  "4,20. Essa cifra não foi escolhida à toa. 😏",
  "4,20. Quem sabe, sabe. 😏",
  "Por que 4,20? Pergunta pro Donnie que ele explica. 😏",
  "Sim, é 4,20 mesmo. Coincidência? Sei não… 😏",
  "4,20: o preço é nosso, a interpretação é sua. 😏",
  "4,20: até o preço tem easter egg. 😏",
] as const;

/** O valor exibido é mesmo R$ 4,20? (O formatador usa espaço duro; "14,20" e "4,205" não valem.) */
export const ehPreco420 = (preco: string | null | undefined): boolean => /(^|[^\d.,])4,20(?!\d)/.test(preco ?? "");

/** A piada para um lugar. `chave` escolhe a variação e devolve sempre a mesma para o mesmo texto. */
export function piada420(preco: string | null | undefined, chave: string | number = 0): string {
  if (!ehPreco420(preco)) return "";
  const n = typeof chave === "number" ? chave : [...chave].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  return PIADAS_420[n % PIADAS_420.length];
}

/** Texto editável no painel (as chamadas do app): se cita R$ 4,20 e ainda não brinca com o número, ganha a piada no fim. */
export function comPiada420(texto: string, chave: string | number = 0): string {
  if (!/R\$\s?4,20(?!\d)/.test(texto)) return texto;
  if (/sim[,…]*\s*4,20|ntendedores|😏/i.test(texto)) return texto;
  return `${texto.trimEnd()} ${piada420("4,20", chave)}`;
}
