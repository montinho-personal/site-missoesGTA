// Tela Relatórios do painel (pedido do dono em 02/01/2027): vendas, faturamento e acessos, com filtro de período,
// agrupamento (dia, semana, mês), origem, forma de pagamento e parte do site. Regras puras; o banco fica na página do painel.
import { nomeDaOrigem, origemDoSite, secaoDaPagina, type Origem } from "./acessos";
import { linkDaCompra, type Toques } from "./desempenho-links";

export type Grupo = "dia" | "semana" | "mes";
export const GRUPOS: { id: Grupo; nome: string }[] = [{ id: "dia", nome: "Por dia" }, { id: "semana", nome: "Por semana" }, { id: "mes", nome: "Por mês" }];
export const PERIODOS = [
  { id: "hoje", nome: "Hoje" }, { id: "7", nome: "7 dias" }, { id: "30", nome: "30 dias" }, { id: "90", nome: "90 dias" },
  { id: "mes", nome: "Este mês" }, { id: "mes-passado", nome: "Mês passado" }, { id: "tudo", nome: "Desde o começo" }, { id: "datas", nome: "Escolher datas" },
] as const;
export type PeriodoId = (typeof PERIODOS)[number]["id"];
export const METRICAS = [
  { id: "vendas", nome: "Vendas", formato: "inteiro" }, { id: "receita", nome: "Faturamento", formato: "reais" },
  { id: "visitas", nome: "Visitas ao site", formato: "inteiro" }, { id: "paginas", nome: "Páginas vistas", formato: "inteiro" },
  { id: "app", nome: "Visitas à página do app", formato: "inteiro" }, { id: "taxa", nome: "Conversão", formato: "pct" },
] as const;
export type MetricaId = (typeof METRICAS)[number]["id"];
export type Formato = (typeof METRICAS)[number]["formato"];
export const PAGAMENTOS = [{ id: "", nome: "Todas" }, { id: "pix", nome: "Pix no site" }, { id: "cartao", nome: "Cartão ou Mercado Pago" }] as const;

/** A página do app só conta visita desde este dia: a conversão de antes não existe. */
export const INICIO_DA_CONVERSAO = "2026-12-30";
/** Com menos visitas que isso na página do app, a taxa ainda é acaso. */
export const MIN_PARA_TAXA = 20;

const DIA = 864e5;
const data = (dia: string) => Date.parse(`${dia}T12:00:00Z`);
export const somarDias = (dia: string, n: number) => new Date(data(dia) + n * DIA).toISOString().slice(0, 10);
export const diasEntre = (de: string, ate: string) => Math.round((data(ate) - data(de)) / DIA) + 1;
const ehDia = (v: string | undefined): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(data(v));

export type Filtros = {
  periodo: PeriodoId; de: string; ate: string; antDe: string; antAte: string; grupo: Grupo; metrica: MetricaId;
  origem: string; pagamento: "" | "pix" | "cartao"; secao: string;
};

/** Lê o endereço da tela. "inicio" é o dia do dado mais antigo; qualquer valor estranho cai no padrão. */
export function lerFiltros(sp: Record<string, string | undefined>, hoje: string, inicio: string): Filtros {
  const periodo = PERIODOS.find((p) => p.id === sp.periodo)?.id ?? "30";
  let de = somarDias(hoje, -29), ate = hoje;
  if (periodo === "hoje") de = hoje;
  else if (periodo === "7") de = somarDias(hoje, -6);
  else if (periodo === "90") de = somarDias(hoje, -89);
  else if (periodo === "mes") de = `${hoje.slice(0, 7)}-01`;
  else if (periodo === "mes-passado") { ate = somarDias(`${hoje.slice(0, 7)}-01`, -1); de = `${ate.slice(0, 7)}-01`; }
  else if (periodo === "tudo") de = inicio < hoje ? inicio : hoje;
  else if (periodo === "datas") {
    if (ehDia(sp.de)) de = sp.de;
    if (ehDia(sp.ate)) ate = sp.ate;
    if (ate > hoje) ate = hoje;
    if (de > ate) de = ate;
    if (diasEntre(de, ate) > 1100) de = somarDias(ate, -1099);
  }
  const n = diasEntre(de, ate);
  const grupo = GRUPOS.find((g) => g.id === sp.grupo)?.id ?? (n <= 31 ? "dia" : n <= 120 ? "semana" : "mes");
  const pagamento = sp.pagamento === "pix" || sp.pagamento === "cartao" ? sp.pagamento : "";
  return {
    periodo, de, ate, antDe: somarDias(de, -n), antAte: somarDias(de, -1), grupo,
    metrica: METRICAS.find((m) => m.id === sp.metrica)?.id ?? "vendas",
    origem: (sp.origem ?? "").slice(0, 120), pagamento, secao: /^\/[a-z0-9/_.-]*$/.test(sp.secao ?? "") ? sp.secao! : "",
  };
}

/** Começo do balde a que o dia pertence: o próprio dia, a segunda-feira da semana ou o dia 1 do mês. */
export function baldeDoDia(dia: string, grupo: Grupo): string {
  if (grupo === "dia") return dia;
  if (grupo === "mes") return `${dia.slice(0, 7)}-01`;
  const d = new Date(data(dia)).getUTCDay();
  return somarDias(dia, -((d + 6) % 7));
}
export function baldes(de: string, ate: string, grupo: Grupo): string[] {
  const r: string[] = [];
  for (let b = baldeDoDia(de, grupo); b <= ate && r.length < 1200;) {
    r.push(b);
    b = grupo === "dia" ? somarDias(b, 1) : grupo === "semana" ? somarDias(b, 7) : baldeDoDia(somarDias(b, 32), "mes");
  }
  return r;
}
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const ddmm = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
export function rotuloDoBalde(b: string, grupo: Grupo): string {
  if (grupo === "mes") return `${MESES[Number(b.slice(5, 7)) - 1]}/${b.slice(2, 4)}`;
  return grupo === "semana" ? `sem. ${ddmm(b)}` : ddmm(b);
}
/** Para a tabela e o leitor de tela: "29/12 a 04/01". */
export function periodoDoBalde(b: string, grupo: Grupo): string {
  if (grupo === "dia") return `${ddmm(b)}/${b.slice(0, 4)}`;
  if (grupo === "semana") return `${ddmm(b)} a ${ddmm(somarDias(b, 6))}`;
  return `${MESES[Number(b.slice(5, 7)) - 1]} de ${b.slice(0, 4)}`;
}

/** De onde veio a venda, com os mesmos nomes do contador de acessos. */
export function origemDaVenda(t: Toques): Origem {
  const link = linkDaCompra(t);
  if (link) return { source: link.source, medium: link.medium };
  const tem = (k: "gclid" | "fbclid" | "ref") => t?.ultimo?.[k] ?? t?.primeiro?.[k];
  if (tem("gclid")) return { source: "google-ads", medium: "" };
  if (tem("fbclid")) return { source: "instagram-ou-facebook", medium: "" };
  return origemDoSite(tem("ref") ?? "");
}
export const nomeDaOrigemDaVenda = (t: Toques) => nomeDaOrigem(origemDaVenda(t));

export type Venda = { dia: string; hora: number; cents: number; origem: string; pix: boolean };
export type AcessoDoDia = { dia: string; pagina: string; origem: string; visitas: number; paginas: number };
export type VisitaAoApp = { dia: string; origem: string; total: number };
export type Dados = { vendas: Venda[]; acessos: AcessoDoDia[]; app: VisitaAoApp[] };

export type Totais = { vendas: number; receita: number; visitas: number; paginas: number; app: number; vendasDaTaxa: number };
const zero = (): Totais => ({ vendas: 0, receita: 0, visitas: 0, paginas: 0, app: 0, vendasDaTaxa: 0 });

/** Vendas por visita à página do app, de 0 a 1. Null com pouca visita ou quando a conta não fecha. */
export const taxaDe = (t: Pick<Totais, "app" | "vendasDaTaxa">): number | null => (t.app >= MIN_PARA_TAXA && t.vendasDaTaxa <= t.app ? t.vendasDaTaxa / t.app : null);
export const ticketDe = (t: Pick<Totais, "vendas" | "receita">): number | null => (t.vendas ? Math.round(t.receita / t.vendas) : null);
export function valorDe(t: Totais, m: MetricaId): number | null {
  return m === "taxa" ? taxaDe(t) : t[m];
}
/** Variação contra o período anterior, de -1 para cima. Null sem base para comparar. */
export const variacao = (agora: number | null, antes: number | null): number | null => (agora === null || antes === null || antes === 0 ? null : (agora - antes) / antes);

export type LinhaDeOrigem = Totais & { nome: string };
export type Relatorio = {
  total: Totais; anterior: Totais;
  serie: { balde: string; rotulo: string; periodo: string; t: Totais }[];
  origens: LinhaDeOrigem[]; paginas: { pagina: string; visitas: number; paginas: number }[];
  pagamentos: { pix: { n: number; cents: number }; cartao: { n: number; cents: number } };
  horas: number[]; diasDaSemana: number[];
  /** Opções dos filtros, tiradas de tudo o que há no período (sem aplicar o próprio filtro). */
  opcoes: { origens: string[]; secoes: string[] };
};

export function montarRelatorio(d: Dados, f: Filtros): Relatorio {
  const dentro = (dia: string) => dia >= f.de && dia <= f.ate, antes = (dia: string) => dia >= f.antDe && dia <= f.antAte;
  const origemOk = (o: string) => !f.origem || o === f.origem;
  const vendas = d.vendas.filter((v) => origemOk(v.origem) && (!f.pagamento || (f.pagamento === "pix") === v.pix));
  const acessos = d.acessos.filter((a) => origemOk(a.origem) && (!f.secao || secaoDaPagina(a.pagina) === f.secao));
  const app = d.app.filter((a) => origemOk(a.origem));

  const total = zero(), anterior = zero();
  const porBalde = new Map(baldes(f.de, f.ate, f.grupo).map((b) => [b, zero()]));
  const porOrigem = new Map<string, LinhaDeOrigem>(), porPagina = new Map<string, { visitas: number; paginas: number }>();
  const pagamentos = { pix: { n: 0, cents: 0 }, cartao: { n: 0, cents: 0 } };
  const horas = Array<number>(24).fill(0), diasDaSemana = Array<number>(7).fill(0);
  const soma = (dia: string, origem: string, campo: keyof Totais, n: number) => {
    if (antes(dia)) { anterior[campo] += n; return false; }
    if (!dentro(dia)) return false;
    total[campo] += n;
    const b = porBalde.get(baldeDoDia(dia, f.grupo)); if (b) b[campo] += n;
    const o = porOrigem.get(origem) ?? { ...zero(), nome: origem }; o[campo] += n; porOrigem.set(origem, o);
    return true;
  };
  for (const v of vendas) {
    if (v.dia >= INICIO_DA_CONVERSAO) soma(v.dia, v.origem, "vendasDaTaxa", 1);
    soma(v.dia, v.origem, "receita", v.cents);
    if (!soma(v.dia, v.origem, "vendas", 1)) continue;
    const p = pagamentos[v.pix ? "pix" : "cartao"]; p.n += 1; p.cents += v.cents;
    horas[v.hora] = (horas[v.hora] ?? 0) + 1;
    diasDaSemana[new Date(data(v.dia)).getUTCDay()] += 1;
  }
  for (const a of acessos) {
    soma(a.dia, a.origem, "visitas", a.visitas);
    if (!soma(a.dia, a.origem, "paginas", a.paginas)) continue;
    const p = porPagina.get(a.pagina) ?? { visitas: 0, paginas: 0 }; p.visitas += a.visitas; p.paginas += a.paginas; porPagina.set(a.pagina, p);
  }
  for (const a of app) soma(a.dia, a.origem, "app", a.total);

  const unicos = (l: string[]) => [...new Set(l)].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const noPeriodo = <T extends { dia: string }>(l: T[]) => l.filter((x) => dentro(x.dia));
  return {
    total, anterior,
    serie: [...porBalde].map(([balde, t]) => ({ balde, rotulo: rotuloDoBalde(balde, f.grupo), periodo: periodoDoBalde(balde, f.grupo), t })),
    origens: [...porOrigem.values()].sort((a, b) => b.receita - a.receita || b.visitas - a.visitas || b.app - a.app || a.nome.localeCompare(b.nome, "pt-BR")),
    paginas: [...porPagina].map(([pagina, p]) => ({ pagina, ...p })).sort((a, b) => b.paginas - a.paginas || a.pagina.localeCompare(b.pagina)),
    pagamentos, horas, diasDaSemana,
    opcoes: {
      origens: unicos([...noPeriodo(d.vendas), ...noPeriodo(d.acessos), ...noPeriodo(d.app)].map((x) => x.origem).concat(f.origem ? [f.origem] : [])),
      secoes: unicos(noPeriodo(d.acessos).map((a) => secaoDaPagina(a.pagina)).concat(f.secao ? [f.secao] : [])),
    },
  };
}

/** Endereço da tela com um filtro trocado, sem carregar o que é padrão. */
export function enderecoDoRelatorio(f: Filtros, troca: Partial<Record<"periodo" | "grupo" | "metrica" | "origem" | "pagamento" | "secao" | "de" | "ate", string>> = {}, grupoEscolhido = false): string {
  const p = new URLSearchParams();
  const periodo = troca.periodo ?? f.periodo;
  if (periodo !== "30") p.set("periodo", periodo);
  if (periodo === "datas") { p.set("de", troca.de ?? f.de); p.set("ate", troca.ate ?? f.ate); }
  // Trocar o período devolve o agrupamento ao automático.
  const grupo = troca.grupo ?? (grupoEscolhido && troca.periodo === undefined ? f.grupo : "");
  if (grupo) p.set("grupo", grupo);
  for (const k of ["metrica", "origem", "pagamento", "secao"] as const) { const v = troca[k] ?? f[k]; if (v && !(k === "metrica" && v === "vendas")) p.set(k, v); }
  const s = p.toString();
  return `/admin/relatorios/${s ? `?${s}` : ""}`;
}
