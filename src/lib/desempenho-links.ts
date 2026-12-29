// Desempenho dos links rastreáveis, para o dono decidir onde investir (pedido dele em 29/12/2026).
// Regras puras: junta visitas, compras e gastos por link. O banco fica na página do painel.
import { z } from "zod";
import type { Origin } from "./attribution";

/** Desde este dia o contador soma toda chegada. Antes, só a de quem aceitava a medição: a taxa de venda sairia inflada. */
export const INICIO_DO_CONTADOR = "2026-12-23";
/** Abaixo disso, o resultado ainda pode ser acaso. */
export const MIN_VISITAS = 100;
export const MIN_VENDAS = 3;

export type TipoDeLink = "anuncio" | "gratis" | "interno";
export type Link = { source: string; medium: string; campaign: string };
export type LinhaDeVisita = Link & { landing: string; visitas: number };
export type Toques = { ultimo?: Origin; primeiro?: Origin } | null;
export type Compra = { cents: number; attribution: Toques };
export type Gasto = Link & { id: string; de: string; ate: string; cents: number };

export const chaveDoLink = (l: Link) => `${l.source}|${l.medium}|${l.campaign}`;
export const linkDaChave = (k: string): Link => { const [source = "", medium = "", campaign = ""] = k.split("|"); return { source, medium, campaign }; };

/** Anúncio pago, divulgação grátis ou link de dentro de casa (site, app e e-mails da própria venda). */
export function tipoDoLink(l: Link): TipoDeLink {
  if (["site", "app", "email"].includes(l.source)) return "interno";
  return /^(paid|anuncio|anuncios|ads?|cpc|ppc)$/.test(l.medium) ? "anuncio" : "gratis";
}

const linkDoToque = (o: Origin | undefined): Link | null =>
  o?.utm_source ? { source: o.utm_source.trim().toLowerCase(), medium: (o.utm_medium ?? "").trim().toLowerCase(), campaign: (o.utm_campaign ?? "").trim().toLowerCase() } : null;

/** Cada compra vai para um link só: o último de fora; se só houver link interno, fica nele. */
export function linkDaCompra(t: Toques): Link | null {
  const toques = [linkDoToque(t?.ultimo), linkDoToque(t?.primeiro)].filter((l) => l !== null);
  return toques.find((l) => tipoDoLink(l) !== "interno") ?? toques[0] ?? null;
}

const dias = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 864e5) + 1;

/** Parte do gasto que cai no período, dividida igualmente pelos dias do lançamento. */
export function gastoNoPeriodo(g: Pick<Gasto, "de" | "ate" | "cents">, de: string, ate: string): number {
  const i = g.de > de ? g.de : de, f = g.ate < ate ? g.ate : ate;
  return i > f ? 0 : Math.round((g.cents * dias(i, f)) / dias(g.de, g.ate));
}

export type Veredito = "lucro" | "prejuizo" | "vende" | "poucas-vendas" | "so-visita" | "cedo";
export type Desempenho = Link & {
  chave: string; tipo: TipoDeLink; visitas: number; compras: number; receita: number; gasto: number; lucro: number;
  /** Compras por visita (0 a 1); null sem visitas suficientes ou quando há mais compras que visitas. */
  taxa: number | null;
  /** Centavos por venda; null sem gasto ou sem venda. */
  custoPorVenda: number | null;
  /** Quanto cada visita rende, em centavos: pagar mais que isso por visita dá prejuízo. Null com amostra pequena. */
  tetoPorVisita: number | null;
  paginas: { landing: string; visitas: number }[];
  veredito: Veredito;
};

function veredito(d: { visitas: number; compras: number; gasto: number; lucro: number }): Veredito {
  if (d.gasto > 0 && d.compras > 0) return d.lucro >= 0 ? "lucro" : "prejuizo";
  if (d.compras >= MIN_VENDAS) return "vende";
  if (d.compras > 0) return "poucas-vendas";
  if (d.visitas < MIN_VISITAS) return "cedo";
  return d.gasto > 0 ? "prejuizo" : "so-visita";
}

export function calcular(visitas: LinhaDeVisita[], compras: Compra[], gastos: Gasto[], de: string, ate: string) {
  const m = new Map<string, { link: Link; visitas: number; compras: number; receita: number; gasto: number; paginas: Map<string, number> }>();
  const linha = (l: Link) => {
    const k = chaveDoLink(l);
    let x = m.get(k);
    if (!x) m.set(k, (x = { link: { source: l.source, medium: l.medium, campaign: l.campaign }, visitas: 0, compras: 0, receita: 0, gasto: 0, paginas: new Map() }));
    return x;
  };
  for (const v of visitas) { const x = linha(v); x.visitas += v.visitas; x.paginas.set(v.landing, (x.paginas.get(v.landing) ?? 0) + v.visitas); }
  const semLink = { compras: 0, receita: 0 };
  for (const c of compras) {
    const l = linkDaCompra(c.attribution);
    const x = l ? linha(l) : semLink;
    x.compras++; x.receita += c.cents;
  }
  for (const g of gastos) { const c = gastoNoPeriodo(g, de, ate); if (c > 0) linha(g).gasto += c; }
  const links: Desempenho[] = [...m].map(([chave, x]) => {
    const lucro = x.receita - x.gasto;
    const amostra = x.visitas > 0 && x.compras <= x.visitas;
    return {
      ...x.link, chave, tipo: tipoDoLink(x.link), visitas: x.visitas, compras: x.compras, receita: x.receita, gasto: x.gasto, lucro,
      taxa: amostra && x.visitas >= 20 ? x.compras / x.visitas : null,
      custoPorVenda: x.gasto > 0 && x.compras > 0 ? Math.round(x.gasto / x.compras) : null,
      tetoPorVisita: amostra && x.compras >= MIN_VENDAS && x.visitas >= MIN_VISITAS ? Math.floor(x.receita / x.visitas) : null,
      paginas: [...x.paginas].map(([landing, n]) => ({ landing, visitas: n })).sort((a, b) => b.visitas - a.visitas),
      veredito: veredito({ ...x, lucro }),
    };
  });
  return { links, semLink };
}

export const PERIODOS = [
  { id: "contador", nome: "Desde 23/12" }, { id: "hoje", nome: "Hoje" }, { id: "7", nome: "7 dias" }, { id: "30", nome: "30 dias" }, { id: "datas", nome: "Escolher datas" },
] as const;
export const TIPOS = [
  { id: "fora", nome: "Divulgação" }, { id: "anuncio", nome: "Só anúncios" }, { id: "gratis", nome: "Só grátis" }, { id: "interno", nome: "Internos" }, { id: "todos", nome: "Todos" },
] as const;
export const ORDENS = [
  { id: "compras", nome: "Mais vendas" }, { id: "taxa", nome: "Melhor taxa de venda" }, { id: "visitas", nome: "Mais visitas" }, { id: "lucro", nome: "Maior resultado (vendas menos gasto)" }, { id: "gasto", nome: "Maior gasto" },
] as const;

const dataOk = (s: string | undefined) => (z.iso.date().safeParse(s).success ? s! : null);
const um = <T extends { id: string }>(lista: readonly T[], v: string | undefined) => (lista.find((x) => x.id === v) ?? lista[0]).id as T["id"];

/** Lê os filtros do endereço; valor estranho cai no padrão. */
export function lerFiltros(sp: Record<string, string | string[] | undefined>, hoje: string) {
  const t = (k: string) => (typeof sp[k] === "string" ? sp[k].trim() : undefined);
  const periodo = um(PERIODOS, t("periodo"));
  const atras = (n: number) => new Date(Date.parse(`${hoje}T12:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
  let de = INICIO_DO_CONTADOR, ate = hoje;
  if (periodo === "hoje") de = hoje;
  if (periodo === "7") de = atras(6);
  if (periodo === "30") de = atras(29);
  if (periodo === "datas") { de = dataOk(t("de")) ?? INICIO_DO_CONTADOR; ate = dataOk(t("ate")) ?? hoje; if (de > ate) [de, ate] = [ate, de]; }
  return { periodo, de, ate, tipo: um(TIPOS, t("tipo")), ordem: um(ORDENS, t("ordem")), canal: (t("canal") ?? "").toLowerCase().slice(0, 60), busca: (t("busca") ?? "").toLowerCase().slice(0, 60) };
}
export type Filtros = ReturnType<typeof lerFiltros>;

export function filtrar(links: Desempenho[], f: Pick<Filtros, "tipo" | "canal" | "busca" | "ordem">): Desempenho[] {
  const valor = (d: Desempenho) => (f.ordem === "taxa" ? (d.taxa ?? -1) : d[f.ordem]);
  return links
    .filter((d) => (f.tipo === "todos" || (f.tipo === "fora" ? d.tipo !== "interno" : d.tipo === f.tipo))
      && (!f.canal || d.source === f.canal)
      && (!f.busca || [d.chave, ...d.paginas.map((p) => p.landing)].some((s) => s.includes(f.busca))))
    .sort((a, b) => valor(b) - valor(a) || b.compras - a.compras || b.visitas - a.visitas || a.chave.localeCompare(b.chave));
}

/** "548,27", "R$ 1.234,56" ou "548.27" em centavos; null se não for um valor. */
export function centavos(texto: string): number | null {
  let s = texto.replace(/[R$\s]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return /^\d{1,6}(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null;
}

const parte = z.string().max(120).regex(/^[^|]*$/);
export const gastoSchema = z.object({
  link: z.string().max(300).regex(/^[^|]+\|[^|]*\|[^|]*$/, "Escolha o link."),
  valor: z.string().transform((v, ctx) => { const c = centavos(v); if (!c) { ctx.addIssue({ code: "custom", message: "Digite o valor gasto, por exemplo 50,00." }); return z.NEVER; } return c; }),
  de: z.iso.date("Escolha o dia em que o gasto começou."),
  ate: z.iso.date("Escolha o último dia do gasto."),
}).refine((g) => g.de <= g.ate, { message: "O último dia não pode vir antes do primeiro.", path: ["ate"] });

const gastoGuardado = z.object({ source: parte, medium: parte, campaign: parte, de: z.iso.date(), ate: z.iso.date(), cents: z.number().int().positive() });
/** Lê um gasto guardado; registro estragado é ignorado. */
export function lerGasto(id: string, valor: string): Gasto | null {
  try { const r = gastoGuardado.safeParse(JSON.parse(valor)); return r.success ? { id, ...r.data } : null; } catch { return null; }
}
