// Motor da calculadora de venda de carros ("Essa nave vale quanto?"). Docs: docs/22.
// TypeScript puro: não lê tela, relógio nem armazenamento. Reaproveita o motor da calculadora de dinheiro (dinheiro.ts)
// e o catálogo automotivo (veiculos.ts). Valores em dólares DO JOGO, inteiros. "null" = "não sei", nunca zero.
import { execucoesNecessarias, type Movimento } from "./dinheiro";
import type { Veiculo } from "./veiculos";
import type { VerificationStatus } from "./types";

const num = (n: number | null | undefined): number | null => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.round(n) : null);

// ---------- Quanto sobra na venda ----------
export type ChaveDeCusto = "aquisicao" | "reparo" | "registro" | "modificacoes" | "outras";
export const custoNome: Record<ChaveDeCusto, string> = { aquisicao: "Aquisição", reparo: "Reparo", registro: "Registro", modificacoes: "Modificações", outras: "Outras despesas" };
export const CHAVES_DE_CUSTO = Object.keys(custoNome) as ChaveDeCusto[];
/** `jaPago` separa o dinheiro que já saiu (não volta, e não deve pesar na decisão de agora) do que ainda vai sair. */
export interface Custo { valor: number | null; jaPago: boolean }
export interface EntradaDaVenda {
  venda: number | null;
  custos: Partial<Record<ChaveDeCusto, Custo>>;
  /** O jogador afirmou que a operação não tem custo. Sem isso, custo em branco é "não informado", não zero. */
  semCustos: boolean;
  /** Tempo total da operação, em minutos, somando só o que acontece um depois do outro. */
  minutos: number | null;
}
export interface ResultadoDaVenda {
  /** sem_venda = falta o valor de venda; parcial = há receita, mas nenhum custo foi informado; completo = dá para fechar a conta. */
  situacao: "sem_venda" | "parcial" | "completo";
  receita: number | null;
  custoTotal: number | null; custoJaPago: number | null; custoFuturo: number | null;
  /** Quanto entra no bolso se vender agora = receita - custos que ainda vão sair. */
  liquidoFuturo: number | null;
  /** Resultado da operação inteira = receita - todos os custos. */
  historico: number | null;
  /** Margem = lucro / receita x 100. null quando a receita é zero. */
  margem: number | null;
  /** Retorno sobre o custo = lucro / custo x 100. null quando o custo é zero (não existe retorno infinito). */
  retorno: number | null;
  /** Ponto de equilíbrio = custo total: vender abaixo disso é prejuízo. */
  equilibrio: number | null;
  porHora: number | null; prejuizo: boolean;
}
const VAZIO: ResultadoDaVenda = { situacao: "sem_venda", receita: null, custoTotal: null, custoJaPago: null, custoFuturo: null, liquidoFuturo: null, historico: null, margem: null, retorno: null, equilibrio: null, porHora: null, prejuizo: false };
const dec = (n: number) => Math.round(n * 100) / 100;

export function calcularVenda(e: EntradaDaVenda): ResultadoDaVenda {
  const receita = num(e.venda);
  if (receita === null) return VAZIO;
  const informados = CHAVES_DE_CUSTO.map((k) => ({ valor: num(e.custos[k]?.valor), jaPago: Boolean(e.custos[k]?.jaPago) })).filter((c): c is { valor: number; jaPago: boolean } => c.valor !== null);
  if (informados.length === 0 && !e.semCustos) return { ...VAZIO, situacao: "parcial", receita };
  const custoJaPago = e.semCustos ? 0 : informados.filter((c) => c.jaPago).reduce((s, c) => s + c.valor, 0);
  const custoFuturo = e.semCustos ? 0 : informados.filter((c) => !c.jaPago).reduce((s, c) => s + c.valor, 0);
  const custoTotal = custoJaPago + custoFuturo;
  const historico = receita - custoTotal;
  const minutos = num(e.minutos);
  return {
    situacao: "completo", receita, custoTotal, custoJaPago, custoFuturo, liquidoFuturo: receita - custoFuturo, historico,
    margem: receita > 0 ? dec((historico / receita) * 100) : null,
    retorno: custoTotal > 0 ? dec((historico / custoTotal) * 100) : null,
    equilibrio: custoTotal,
    porHora: minutos && minutos > 0 ? Math.round((historico / minutos) * 60) : null,
    prejuizo: historico < 0,
  };
}

// ---------- Consertar antes ou vender direto ----------
export interface EntradaDoReparo { vendaAtual: number | null; vendaReparado: number | null; custoReparo: number | null; despesasDireta?: number | null; despesasReparado?: number | null; minutosReparo?: number | null }
export interface ResultadoDoReparo {
  veredito: "consertar" | "direto" | "empate" | "insuficiente";
  /** Só o que ainda vai acontecer entra: o que já foi gasto no carro não muda esta decisão. */
  direta: number | null; reparado: number | null;
  /** Benefício incremental = líquido consertando - líquido vendendo direto. */
  incremental: number | null;
  /** Até quanto o conserto pode custar para empatar com a venda direta. */
  reparoMaximo: number | null;
  /** Quanto o tempo do conserto rende por hora (incremental / horas de conserto). null sem tempo ou sem ganho. */
  porHoraDoReparo: number | null;
}
export function compararReparo(e: EntradaDoReparo): ResultadoDoReparo {
  const atual = num(e.vendaAtual), depois = num(e.vendaReparado), reparo = num(e.custoReparo);
  if (atual === null || depois === null || reparo === null) return { veredito: "insuficiente", direta: atual === null ? null : atual - (num(e.despesasDireta) ?? 0), reparado: null, incremental: null, reparoMaximo: null, porHoraDoReparo: null };
  const direta = atual - (num(e.despesasDireta) ?? 0);
  const semReparo = depois - (num(e.despesasReparado) ?? 0);
  const reparado = semReparo - reparo;
  const incremental = reparado - direta;
  const min = num(e.minutosReparo);
  return { veredito: incremental > 0 ? "consertar" : incremental < 0 ? "direto" : "empate", direta, reparado, incremental, reparoMaximo: Math.max(0, semReparo - direta), porHoraDoReparo: min && min > 0 && incremental > 0 ? Math.round((incremental / min) * 60) : null };
}

// ---------- Dá para vender? (só o que as fichas sustentam) ----------
/** disponivel = venda em ficha testada ou confirmada; relatada = há valor de venda, mas a ficha ainda não é confirmada ou o número vem de uma fonte só;
 *  condicionada = dá para vender, com requisito conhecido; indisponivel = uma regra verificada diz que não; insuficiente = nenhuma ficha diz. */
export type Compat = "disponivel" | "condicionada" | "relatada" | "indisponivel" | "insuficiente";
export const compatInfo: Record<Compat, { nome: string; tom: string }> = {
  disponivel: { nome: "Venda confirmada", tom: "ok" }, condicionada: { nome: "Venda com requisito", tom: "gold" }, relatada: { nome: "Venda relatada, sem confirmação", tom: "cyan" },
  indisponivel: { nome: "Não dá para vender", tom: "red" }, insuficiente: { nome: "Informação insuficiente", tom: "gray" },
};
/** Regra verificada de que um veículo NÃO pode ser vendido. Hoje nenhuma ficha registra uma: a lista começa vazia e só cresce com fonte. */
export interface RegraDeVenda { veiculo: string; porque: string; ficha: string }
export const regrasDeVenda: RegraDeVenda[] = [];
const SOLIDO: VerificationStatus[] = ["testado", "confirmado"];
type VeiculoParaVenda = Pick<Veiculo, "id" | "venda" | "selo" | "capitulo" | "requisitos" | "rastreador">;
export function compatibilidadeDeVenda(v: VeiculoParaVenda, regras: RegraDeVenda[] = regrasDeVenda): { estado: Compat; condicoes: string[]; texto: string } {
  const regra = regras.find((r) => r.veiculo === v.id);
  if (regra) return { estado: "indisponivel", condicoes: [], texto: regra.porque };
  if (!v.venda) return { estado: "insuficiente", condicoes: [], texto: "Nenhuma ficha diz se este veículo pode ser vendido nem por quanto. Isso não quer dizer que a venda é proibida: você pode simular com o seu próprio valor." };
  const condicoes = [
    v.venda.para ? `Comprador citado: ${v.venda.para}.` : null,
    v.capitulo > 1 ? `A ficha só abre a partir do capítulo ${v.capitulo}.` : null,
    v.rastreador === "avancado" ? "A ficha registra rastreador avançado." : null,
  ].filter((x): x is string => Boolean(x));
  if (!SOLIDO.includes(v.selo) || v.venda.umaFonte) return { estado: "relatada", condicoes, texto: v.venda.umaFonte ? "O valor de venda vem de uma fonte só. Trate como estimativa." : "A ficha deste veículo ainda não foi confirmada por fontes suficientes." };
  if (condicoes.length) return { estado: "condicionada", condicoes, texto: "A venda aparece em ficha confirmada, com os requisitos abaixo." };
  return { estado: "disponivel", condicoes, texto: "A venda aparece em ficha confirmada." };
}

// ---------- Ranking e comparação (só entre veículos com dado suficiente) ----------
export type CriterioDoRanking = "venda" | "confianca" | "cedo";
export const criterioInfo: Record<CriterioDoRanking, { nome: string; explica: string }> = {
  venda: { nome: "Maior valor de venda", explica: "Do maior para o menor valor de venda relatado, entre os veículos em que alguma fonte dá esse número." },
  confianca: { nome: "Mais confirmados primeiro", explica: "Primeiro os de ficha testada ou confirmada; dentro de cada selo, o maior valor de venda." },
  cedo: { nome: "Abrem mais cedo", explica: "Primeiro os que não exigem capítulo avançado; no empate, o maior valor de venda." },
};
const pesoSelo: Record<VerificationStatus, number> = { testado: 0, confirmado: 1, provavel: 2, nao_verificado: 3, desmentido: 4 };
export function ranquear(vs: Veiculo[], criterio: CriterioDoRanking, f: { regiao?: string | null; capitulo?: number } = {}): Veiculo[] {
  const ok = vs.filter((v) => v.venda && (!f.regiao || v.regiao === f.regiao) && (!f.capitulo || v.capitulo <= f.capitulo));
  const porVenda = (a: Veiculo, b: Veiculo) => b.venda!.max - a.venda!.max;
  return ok.sort((a, b) => (criterio === "confianca" ? pesoSelo[a.selo] - pesoSelo[b.selo] || (a.venda!.umaFonte ? 1 : 0) - (b.venda!.umaFonte ? 1 : 0) : criterio === "cedo" ? a.capitulo - b.capitulo : 0) || porVenda(a, b));
}
/** Indicadores lado a lado. Onde falta dado, o valor fica null e o veículo não disputa aquele indicador. Não existe nota única. */
export interface Indicador { id: "venda" | "registro" | "diferenca" | "capitulo"; nome: string; melhorE: "maior" | "menor"; valores: (number | null)[]; melhores: number[]; comparaveis: number }
export function compararVeiculos(vs: Pick<Veiculo, "venda" | "registro" | "capitulo">[]): Indicador[] {
  const monta = (id: Indicador["id"], nome: string, melhorE: Indicador["melhorE"], pega: (v: (typeof vs)[number]) => number | null): Indicador => {
    const valores = vs.map(pega);
    const validos = valores.filter((x): x is number => x !== null);
    const alvo = validos.length >= 2 ? (melhorE === "maior" ? Math.max(...validos) : Math.min(...validos)) : null;
    return { id, nome, melhorE, valores, melhores: alvo === null ? [] : valores.flatMap((x, i) => (x === alvo ? [i] : [])), comparaveis: validos.length };
  };
  return [
    monta("venda", "Venda relatada", "maior", (v) => v.venda?.max ?? null),
    monta("registro", "Custo para ficar (registro)", "menor", (v) => v.registro?.max ?? null),
    monta("diferenca", "Venda menos registro", "maior", (v) => (v.venda && v.registro ? v.venda.max - v.registro.max : null)),
    monta("capitulo", "Capítulo em que abre", "menor", (v) => v.capitulo),
  ];
}

// ---------- Meta financeira ----------
/** Quanto uma venda pesa no que falta para a meta. A quantidade de vendas iguais é TEÓRICA: nenhum carro raro se repete à vontade. */
export function impactoNaMeta(liquido: number | null, restante: number | null): { porcento: number; operacoesTeoricas: number | null; fecha: boolean } | null {
  if (liquido === null || restante === null || restante <= 0) return null;
  return { porcento: liquido <= 0 ? 0 : Math.min(100, Math.floor((liquido / restante) * 100)), operacoesTeoricas: execucoesNecessarias(restante, liquido, true), fecha: liquido >= restante };
}

// ---------- Negócios (registro manual do jogador) ----------
export type SituacaoDoNegocio = "planejada" | "iniciada" | "concluida" | "cancelada";
export const negocioNome: Record<SituacaoDoNegocio, string> = { planejada: "Planejada", iniciada: "Em andamento", concluida: "Concluída", cancelada: "Cancelada" };
export interface Negocio {
  id: string; veiculoId: string | null; nome: string;
  /** Valor de venda esperado e custos que ainda vão sair, como estavam na simulação. */
  venda: number; custosFuturos: number; custosJaPagos: number; minutos: number | null;
  situacao: SituacaoDoNegocio;
  /** Só existe depois que o jogador confirma quanto recebeu de verdade. */
  recebido: number | null;
}
/**
 * Movimentos que a conclusão de um negócio acrescenta ao controle da calculadora de dinheiro.
 * Idempotente: os ids saem do id do negócio, então confirmar duas vezes não lança nada de novo.
 * Só os custos FUTUROS viram despesa: o que já estava pago pode já estar no controle do jogador.
 */
export function movimentosDaConclusao(n: Pick<Negocio, "id" | "custosFuturos" | "minutos">, recebido: number, existentes: Pick<Movimento, "id">[]): Movimento[] {
  const tem = new Set(existentes.map((m) => m.id));
  const novos: Movimento[] = [];
  const r = num(recebido);
  if (r !== null && r > 0 && !tem.has(`neg:${n.id}:r`)) novos.push({ id: `neg:${n.id}:r`, tipo: "receita", valor: r, categoria: "Venda de veículo", ...(n.minutos && n.minutos > 0 ? { minutos: n.minutos } : {}), quando: "" });
  if (n.custosFuturos > 0 && !tem.has(`neg:${n.id}:d`)) novos.push({ id: `neg:${n.id}:d`, tipo: "despesa", valor: n.custosFuturos, categoria: "Veículos e garagens", quando: "" });
  return novos;
}
export const efeitoNoSaldo = (movs: Movimento[]) => movs.reduce((s, m) => s + (m.tipo === "receita" ? m.valor : -m.valor), 0);
export function resumoDosNegocios(ns: Negocio[]) {
  const feitos = ns.filter((n) => n.situacao === "concluida" && n.recebido !== null);
  const lucroDe = (n: Negocio) => (n.recebido ?? 0) - n.custosFuturos - n.custosJaPagos;
  const receita = feitos.reduce((s, n) => s + (n.recebido ?? 0), 0);
  const despesas = feitos.reduce((s, n) => s + n.custosFuturos + n.custosJaPagos, 0);
  const melhor = feitos.reduce<Negocio | null>((m, n) => (m === null || lucroDe(n) > lucroDe(m) ? n : m), null);
  return { concluidos: feitos.length, abertos: ns.filter((n) => n.situacao === "planejada" || n.situacao === "iniciada").length, receita, despesas, lucro: receita - despesas, medio: feitos.length ? Math.round((receita - despesas) / feitos.length) : null, melhor: melhor ? { nome: melhor.nome, lucro: lucroDe(melhor) } : null };
}

// ---------- Sessão: o que cabe no tempo que eu tenho ----------
/**
 * Percorre os negócios em aberto na ordem dada e conta só os que cabem INTEIROS no tempo. Cada negócio entra uma vez:
 * nada é multiplicado por "quantas vezes caberia", porque nenhuma ficha diz que a venda se repete sem limite.
 */
export function planejarSessao(ns: Pick<Negocio, "id" | "nome" | "venda" | "custosFuturos" | "minutos">[], minutosDisponiveis: number | null) {
  const disp = num(minutosDisponiveis);
  const cabem: typeof ns = [], naoCabem: typeof ns = [], semTempo: typeof ns = [];
  let usado = 0;
  for (const n of ns) {
    if (!n.minutos || n.minutos <= 0) semTempo.push(n);
    else if (disp !== null && usado + n.minutos <= disp) { cabem.push(n); usado += n.minutos; }
    else naoCabem.push(n);
  }
  const receita = cabem.reduce((s, n) => s + n.venda, 0), despesas = cabem.reduce((s, n) => s + n.custosFuturos, 0);
  return { cabem, naoCabem, semTempo, receita, despesas, liquido: receita - despesas, usado, sobra: disp === null ? null : disp - usado, porHora: usado > 0 ? Math.round(((receita - despesas) / usado) * 60) : null };
}

// ---------- Vender ou guardar ----------
export type Prioridade = "dinheiro" | "colecao" | "raridade" | "utilidade" | "gosto";
export const prioridadeNome: Record<Prioridade, string> = { dinheiro: "Dinheiro", colecao: "Completar a coleção", raridade: "Ter o que é raro", utilidade: "Usar no dia a dia", gosto: "Eu gosto dele" };
/**
 * Os fatos de cada lado, mais uma leitura pela prioridade que o JOGADOR escolheu. Apego, gosto e utilidade não viram número:
 * a função nunca dá preço para isso nem manda vender ou guardar.
 */
export function venderOuGuardar(v: Pick<Veiculo, "nome" | "raridade" | "voltaAAparecer" | "perdivel" | "registro" | "venda"> | null, liquido: number | null, prioridade: Prioridade, fmt: (n: number) => string): { vender: string[]; guardar: string[]; leitura: string } {
  const vender: string[] = [], guardar: string[] = [];
  vender.push(liquido !== null ? `Entram ${fmt(liquido)} no seu bolso, pelos valores da sua simulação.` : "Sem o valor de venda e os custos, não dá para dizer quanto entra.");
  if (v) {
    if (v.voltaAAparecer === true) vender.push("A ficha diz que este veículo volta a aparecer: dá para buscar outro depois.");
    else if (v.voltaAAparecer === false) vender.push("Atenção: a ficha diz que este veículo NÃO volta. Vendeu, acabou.");
    else vender.push("A ficha não diz se ele volta a aparecer depois de vendido.");
    guardar.push(v.raridade === "exclusivo" ? "A ficha registra este veículo como único." : v.raridade === "especial" ? "É uma versão especial, com pintura ou peças próprias." : v.raridade === "incerto" ? "A raridade dele não está confirmada." : "Tem ponto conhecido, e nenhuma fonte diz que é único.");
    guardar.push(v.registro ? `Para ficar com ele, o registro relatado é de ${fmt(v.registro.max)}.` : "A ficha não diz quanto custa o registro para ficar com ele.");
    if (v.perdivel === true) guardar.push("Dá para perder de vez ao avançar na história: quem quer guardar não deve deixar para depois.");
  } else guardar.push("Sem um veículo do catálogo escolhido, não temos dados de raridade nem de registro.");
  const raro = v ? v.raridade === "exclusivo" || v.raridade === "especial" : false;
  const leitura = prioridade === "dinheiro" ? (liquido !== null ? `Se a sua prioridade é o dinheiro, vender põe ${fmt(liquido)} no seu bolso${v?.voltaAAparecer === false ? ", mas este carro não volta" : ""}.` : "Se a sua prioridade é o dinheiro, falta o valor de venda para fechar a conta.")
    : prioridade === "colecao" || prioridade === "raridade" ? (raro ? `Se a sua prioridade é ${prioridade === "colecao" ? "a coleção" : "ter o que é raro"}, este pesa a favor de guardar${v?.voltaAAparecer === false ? ": ele não volta" : ""}.` : "Para coleção e raridade, este não é dos mais difíceis segundo as fichas. Veja se ele volta a aparecer antes de decidir.")
    : "Utilidade e gosto não têm preço que a gente possa calcular. Os números acima são só um lado da balança: o outro é seu.";
  return { vender, guardar, leitura };
}
