// Cupons de desconto do dono. Regras puras: o dia de hoje e a contagem de usos chegam de quem chama.
// Quem calcula o preço é sempre o servidor; a tela só mostra o que o servidor devolveu.
import { z } from "zod";

/** Nenhum cupom deixa a compra abaixo disto. Para dar de graça, use a cortesia. */
export const PRECO_MINIMO_CENTS = 100;
export const DESCONTO_MAXIMO_PERCENTUAL = 90;

/** Código do cupom: maiúsculas, números e hífen, de 3 a 24 caracteres. Devolve null se não servir. */
export function codigoDoCupom(raw: string): string | null {
  const c = raw.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, "").replace(/[^A-Z0-9-]/g, "");
  return /^[A-Z0-9][A-Z0-9-]{1,22}[A-Z0-9]$/.test(c) ? c : null;
}

export interface Cupom {
  code: string;
  kind: "percentual" | "valor";
  /** Percentual: de 1 a 90. Valor: centavos. */
  value: number;
  starts_on: string | null;
  ends_on: string | null;
  max_uses: number | null;
  active: boolean;
}

export type MotivoRecusa = "pausado" | "antes" | "vencido" | "esgotado";
export type ResultadoCupom = { ok: true; cents: number; descontoCents: number } | { ok: false; motivo: MotivoRecusa };

export const MENSAGEM_RECUSA: Record<MotivoRecusa | "inexistente", string> = {
  inexistente: "Esse cupom não existe. Confira se digitou certinho.",
  pausado: "Esse cupom não está valendo agora.",
  antes: "Esse cupom ainda não começou a valer.",
  vencido: "Esse cupom já venceu.",
  esgotado: "Esse cupom já foi usado o máximo de vezes.",
};

/** Desconto de um cupom sobre o preço, com a data de hoje ("AAAA-MM-DD", horário de Brasília) e os usos já feitos. */
export function precoComCupom(precoCents: number, c: Cupom, hoje: string, usados: number): ResultadoCupom {
  if (!c.active) return { ok: false, motivo: "pausado" };
  if (c.starts_on && hoje < c.starts_on) return { ok: false, motivo: "antes" };
  if (c.ends_on && hoje > c.ends_on) return { ok: false, motivo: "vencido" };
  if (c.max_uses != null && usados >= c.max_uses) return { ok: false, motivo: "esgotado" };
  const bruto = c.kind === "percentual"
    ? Math.round((precoCents * Math.min(c.value, DESCONTO_MAXIMO_PERCENTUAL)) / 100)
    : c.value;
  const cents = Math.max(precoCents - bruto, Math.min(PRECO_MINIMO_CENTS, precoCents));
  return { ok: true, cents, descontoCents: precoCents - cents };
}

export const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const descricaoDoDesconto = (c: Pick<Cupom, "kind" | "value">) => (c.kind === "percentual" ? `${c.value}% de desconto` : `${brl(c.value)} de desconto`);

/** "4,20", "4.20" ou "4" viram centavos. */
export function reaisEmCentavos(v: string): number | null {
  const t = v.trim().replace(/^R\$\s*/i, "").replace(/\./g, (m, i, s) => (s.includes(",") ? "" : m)).replace(",", ".");
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

const data = z.union([z.literal(""), z.iso.date("Use uma data válida.")]).transform((v) => (v === "" ? null : v));

/** Formulário do painel para criar um cupom. */
export const cupomSchema = z.object({
  codigo: z.string().transform((v, ctx) => {
    const c = codigoDoCupom(v);
    if (!c) { ctx.addIssue({ code: "custom", message: "O código precisa ter de 3 a 24 letras ou números (pode usar hífen). Ex.: NINA10." }); return z.NEVER; }
    return c;
  }),
  tipo: z.enum(["percentual", "valor"], { error: "Escolha o tipo de desconto." }),
  valor: z.string(),
  campanha: z.string().trim().max(40).default(""),
  inicio: data,
  fim: data,
  limite: z.string().trim().default("").transform((v, ctx) => {
    if (v === "") return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 100000) { ctx.addIssue({ code: "custom", message: "O limite de usos vai de 1 a 100.000 (ou vazio, sem limite)." }); return z.NEVER; }
    return n;
  }),
  anotacao: z.string().trim().max(140, "Anotação de até 140 letras.").default(""),
}).transform((c, ctx) => {
  let value: number | null;
  if (c.tipo === "percentual") {
    const n = Number(c.valor.replace("%", "").trim());
    value = Number.isInteger(n) && n >= 1 && n <= DESCONTO_MAXIMO_PERCENTUAL ? n : null;
    if (value == null) ctx.addIssue({ code: "custom", message: `O percentual vai de 1 a ${DESCONTO_MAXIMO_PERCENTUAL}, em número inteiro.`, path: ["valor"] });
  } else {
    value = reaisEmCentavos(c.valor);
    if (value == null || value < 1) { value = null; ctx.addIssue({ code: "custom", message: "Escreva o desconto em reais, por exemplo 1,50.", path: ["valor"] }); }
  }
  if (c.inicio && c.fim && c.inicio > c.fim) ctx.addIssue({ code: "custom", message: "O fim não pode vir antes do início.", path: ["fim"] });
  return { ...c, value: value ?? 0 };
});
export type CupomForm = z.output<typeof cupomSchema>;
