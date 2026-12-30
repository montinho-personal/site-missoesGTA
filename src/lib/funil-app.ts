// Conversão da página do app: de cada 100 visitas, quantas começam a comprar e quantas pagam (pedido do dono em 30/12/2026).
// O Analytics só vê quem aceita os cookies, então a conta dele sai inflada. Aqui as três primeiras etapas são contagem anônima
// (só o número por dia e por origem) e as duas últimas saem dos próprios pedidos. Regras puras; o banco fica na página do painel.
import { z } from "zod";
import { linkDaCompra, tipoDoLink, type Link, type Toques } from "./desempenho-links";

/** Etapas que o navegador avisa. "comprar" é o toque em qualquer um dos botões de pagar. */
export const ETAPAS_CONTADAS = ["visita", "formulario", "comprar"] as const;
export type EtapaContada = (typeof ETAPAS_CONTADAS)[number];

const parte = (max: number) => z.string().trim().toLowerCase().max(max).regex(/^[a-z0-9._-]*$/).catch("");
export const funilSchema = z.object({ etapa: z.enum(ETAPAS_CONTADAS), source: parte(60), medium: parte(60), campaign: parte(80) });
export type AvisoDoFunil = z.output<typeof funilSchema>;

/** Prévia de link, robô de busca e teste automático não são gente. */
export const ehRobo = (ua: string | null) => !ua || /(?<!cu)bot\b|crawl|spider|slurp|headless|lighthouse|facebookexternalhit|preview|whatsapp\/|curl|python|node|axios/i.test(ua);

/** A mesma regra para a visita e para a compra, senão a taxa por origem mistura coisas diferentes. Vazio = não dá para saber. */
export function origemDoFunil(t: Toques): Link {
  const link = linkDaCompra(t);
  if (link) return link;
  const tem = (k: "gclid" | "fbclid") => Boolean(t?.ultimo?.[k] ?? t?.primeiro?.[k]);
  if (tem("gclid")) return { source: "google-ads", medium: "", campaign: "" };
  if (tem("fbclid")) return { source: "instagram-ou-facebook", medium: "", campaign: "" };
  return { source: "", medium: "", campaign: "" };
}

export function nomeDaOrigem(l: Pick<Link, "source" | "medium">): string {
  if (!l.source) return "Direto, Google ou não identificado";
  if (l.source === "instagram-ou-facebook") return "Instagram ou Facebook, sem link rastreado";
  if (l.source === "google-ads") return "Google Ads";
  if (tipoDoLink({ ...l, campaign: "" }) === "interno") return `Nosso ${l.source === "email" ? "e-mail" : l.source}${l.medium ? ` (${l.medium})` : ""}`;
  return [l.source, l.medium].filter(Boolean).join(" / ");
}

export type Contagem = Link & { dia: string; etapa: EtapaContada; total: number };
export type Pedido = { dia: string; attribution: Toques };
export type Degraus = { visitas: number; formulario: number; comprar: number; pedidos: number; pagos: number };
const zero = (): Degraus => ({ visitas: 0, formulario: 0, comprar: 0, pedidos: 0, pagos: 0 });
const CAMPO = { visita: "visitas", formulario: "formulario", comprar: "comprar" } as const;

/** Com menos visitas que isso, uma venda a mais muda tudo: a tela avisa que ainda é cedo. */
export const MIN_PARA_CONFIAR = 100;
export const MIN_PARA_TAXA = 20;

/** Parte de um todo, de 0 a 1. Null quando a base é pequena ou quando a conta não fecha (mais compras que visitas). */
export const parteDe = (n: number, base: number, minimo = MIN_PARA_TAXA): number | null => (base >= minimo && n <= base ? n / base : null);

export function montarFunil(contagens: Contagem[], pedidos: Pedido[], pagos: Pedido[]) {
  const total = zero(), dias = new Map<string, Degraus>(), origens = new Map<string, Degraus & { nome: string }>();
  const soma = (dia: string, l: Link, campo: keyof Degraus, n: number) => {
    const nome = nomeDaOrigem(l);
    const d = dias.get(dia) ?? zero(), o = origens.get(nome) ?? { ...zero(), nome };
    total[campo] += n; d[campo] += n; o[campo] += n;
    dias.set(dia, d); origens.set(nome, o);
  };
  for (const c of contagens) soma(c.dia, c, CAMPO[c.etapa], c.total);
  for (const p of pedidos) soma(p.dia, origemDoFunil(p.attribution), "pedidos", 1);
  for (const p of pagos) soma(p.dia, origemDoFunil(p.attribution), "pagos", 1);
  return {
    total,
    dias: [...dias].map(([dia, d]) => ({ dia, ...d })).sort((a, b) => b.dia.localeCompare(a.dia)),
    origens: [...origens.values()].sort((a, b) => b.pagos - a.pagos || b.visitas - a.visitas || a.nome.localeCompare(b.nome)),
  };
}

export const ETAPAS: { campo: keyof Degraus; nome: string; perda: string }[] = [
  { campo: "visitas", nome: "Abriram a página do app", perda: "" },
  { campo: "formulario", nome: "Começaram a preencher", perda: "saíram sem tocar no formulário" },
  { campo: "comprar", nome: "Tocaram em comprar", perda: "começaram a preencher e pararam" },
  { campo: "pedidos", nome: "Geraram o pagamento", perda: "tocaram em comprar e não geraram o pagamento" },
  { campo: "pagos", nome: "Pagaram", perda: "geraram o pagamento e não pagaram" },
];

/** Onde mais gente desiste, em número de pessoas. Null enquanto a amostra é pequena. */
export function maiorPerda(t: Degraus) {
  if (t.visitas < MIN_PARA_CONFIAR) return null;
  const perdas = ETAPAS.slice(1).map((e, i) => ({ perda: e.perda, n: t[ETAPAS[i].campo] - t[e.campo], base: t[ETAPAS[i].campo] }));
  const maior = perdas.reduce((m, p) => (p.n > m.n ? p : m));
  return maior.n > 0 ? maior : null;
}

export const PERIODOS_DO_FUNIL = [{ id: "7", nome: "7 dias" }, { id: "hoje", nome: "Hoje" }, { id: "30", nome: "30 dias" }, { id: "tudo", nome: "Desde o começo" }] as const;
export function lerPeriodo(v: string | undefined, hoje: string) {
  const id = PERIODOS_DO_FUNIL.find((p) => p.id === v)?.id ?? "7";
  const atras = (n: number) => new Date(Date.parse(`${hoje}T12:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
  return { id, de: id === "hoje" ? hoje : id === "7" ? atras(6) : id === "30" ? atras(29) : "2026-12-30" };
}
