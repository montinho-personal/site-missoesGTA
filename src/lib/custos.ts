// "Quanto custa ficar com o prêmio?" (pedido do dono, 30/12/2026): registro e venda do carro, preço da arma e o que levar.
// Lê só o que a ficha publicada já traz (linhas "Ficha técnica", requisitos) e o catálogo. Nada é estimado. Módulo puro.
import type { Valor } from "./veiculos-catalogo";

/** Um valor com quantas fontes o dizem. min < max = as fontes não concordam (a tela mostra os dois e avisa). */
export interface Custo { min: number; max: number; fontes: number }
export interface CustosDoCarro { registro: Custo | null; venda: Custo | null }

const numero = (s: string) => Number(s.replace(/\./g, ""));

/** "- Ficha técnica: venda US$ 17.150; registro US$ 43.750; ... (fonte: x)": cada linha é uma fonte. */
function doTexto(corpo: string, campo: "registro" | "venda"): number[] {
  return [...corpo.matchAll(/- Ficha técnica: [^\n]*/g)].map((m) => new RegExp(`${campo} US\\$ ([\\d.]+\\d|\\d)`).exec(m[0])?.[1]).filter((x): x is string => Boolean(x)).map(numero)
    .filter((n) => n > 0); // "registro US$ 0" é painel sem leitura, não carro de graça
}
function juntar(lidos: number[], cat: Valor | null | undefined): Custo | null {
  if (lidos.length === 0) return cat ? { min: cat.min, max: cat.max, fontes: cat.umaFonte ? 1 : 2 } : null;
  const todos = cat ? [...lidos, cat.min, cat.max] : lidos;
  const min = Math.min(...todos), max = Math.max(...todos);
  return { min, max, fontes: Math.max(lidos.length, cat && !cat.umaFonte ? 2 : 1) };
}

/**
 * Custos do carro de uma ficha. Ficha com mais de um veículo no catálogo não diz de qual carro é a "Ficha técnica":
 * aí vale só o catálogo, que liga o valor ao veículo certo.
 */
export function custosDoCarro(corpo: string | null | undefined, veiculo: { registro: Valor | null; venda: Valor | null } | null, unicoNaFicha: boolean): CustosDoCarro | null {
  const ler = (campo: "registro" | "venda") => juntar(unicoNaFicha ? doTexto(corpo ?? "", campo) : [], veiculo?.[campo]);
  const registro = ler("registro"), venda = ler("venda");
  return registro || venda ? { registro, venda } : null;
}

export const usd = (n: number) => `US$ ${n.toLocaleString("pt-BR")}`;
export const custoTexto = (c: Custo) => (c.min === c.max ? usd(c.min) : `${usd(c.min)} a ${usd(c.max)}`);
/** O que o leitor precisa saber sobre a certeza do valor. */
export const custoAviso = (c: Custo) => (c.min !== c.max ? "As fontes dão valores diferentes. Em verificação." : c.fontes < 2 ? "Uma fonte só. Em verificação." : `${c.fontes} fontes dizem o mesmo.`);

/** Vale vender ou ficar? Só compara quando os dois valores existem e não há dúvida entre as fontes. */
export function venderOuFicar(c: CustosDoCarro): string | null {
  if (!c.registro || !c.venda || c.registro.min !== c.registro.max || c.venda.min !== c.venda.max) return null;
  const r = c.registro.min, v = c.venda.min;
  return r > v ? `Ficar com ele custa ${usd(r - v)} a mais do que você ganharia vendendo.` : r < v ? `O registro custa menos do que ele vale na venda (diferença de ${usd(v - r)}).` : "O registro custa o mesmo que ele vale na venda.";
}

/** Linha curta para o cartão. */
export function custoCurto(c: CustosDoCarro | null): string | null {
  if (!c) return null;
  return [c.registro && `Registro: ${custoTexto(c.registro)}`, c.venda && `Venda: ${custoTexto(c.venda)}`].filter(Boolean).join(" · ") || null;
}

/** Preço de loja da arma ("$2,900" na fonte). Versão única sem preço de loja mostra o da versão comum, dito como tal. */
export interface ItemComPreco { nome: string; detalhes: { rotulo: string; valor: string }[] }
const preco = (i: ItemComPreco) => { const n = Number((i.detalhes.find((d) => d.rotulo === "Preço")?.valor ?? "").replace(/[^\d]/g, "")); return n > 0 ? n : null; };
export function precoDaArma(item: ItemComPreco, doModelo: ItemComPreco[]): { proprio: number | null; comum: { nome: string; valor: number } | null } {
  const proprio = preco(item);
  if (proprio) return { proprio, comum: null };
  const c = doModelo.map((i) => ({ nome: i.nome, valor: preco(i) })).filter((x): x is { nome: string; valor: number } => x.valor !== null).sort((a, b) => a.valor - b.valor)[0];
  return { proprio: null, comum: c ?? null };
}
