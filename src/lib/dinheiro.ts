// Motor matemático da calculadora de dinheiro ("Plano do Corre").
// TypeScript puro: não lê tela, relógio nem armazenamento. Toda fórmula mora aqui, com teste em tests/dinheiro.test.ts.
// Os valores são dólares DO JOGO, sempre inteiros (o jogo não mostra centavos). Nada aqui é dinheiro de verdade.
// "null" significa "não sei" e nunca é tratado como zero.

export const TETO = 999_999_999_999; // acima disso é erro de digitação, não patrimônio

/** Lê o que o jogador digitou do jeito brasileiro: "15.000", "15000", "1,5 mi", "100k", "250 mil". Devolve null se não for número. */
export function lerDinheiro(texto: string | null | undefined): number | null {
  if (texto == null) return null;
  let t = String(texto).toLowerCase().replace(/us\$|r\$|\$|\s/g, "");
  if (!t) return null;
  let mult = 1;
  const suf = /(milhoes|milhão|milhao|mi|mm|m|mil|k)$/.exec(t.replace("ões", "oes"));
  if (suf) { mult = /^(mil|k)$/.test(suf[1]) ? 1_000 : 1_000_000; t = t.replace("ões", "oes").slice(0, -suf[1].length); }
  if (!/^-?[\d.,]+$/.test(t)) return null;
  // Ponto é milhar e vírgula é decimal. Um ponto solto seguido de 1 ou 2 dígitos ("1.5") é lido como decimal.
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d+\.\d{1,2}$/.test(t)) { /* decimal com ponto */ }
  else t = t.replace(/\./g, "");
  const n = Number(t) * mult;
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.min(Math.max(n, -TETO), TETO));
}

/** Minutos digitados ("90", "1,5h", "1h30"). Devolve null se não for um tempo válido e positivo. */
export function lerMinutos(texto: string | null | undefined): number | null {
  if (texto == null) return null;
  const t = String(texto).toLowerCase().replace(/\s/g, "");
  if (!t) return null;
  const hm = /^(\d+)h(\d{1,2})?(?:min|m)?$/.exec(t);
  let n: number;
  if (hm) n = Number(hm[1]) * 60 + Number(hm[2] ?? 0);
  else if (/^[\d.,]+h(oras?)?$/.test(t)) n = Number(t.replace(/h.*$/, "").replace(",", ".")) * 60;
  else if (/^[\d.,]+(min|m)?$/.test(t)) n = Number(t.replace(/m.*$/, "").replace(",", "."));
  else return null;
  return Number.isFinite(n) && n > 0 && n <= 100_000 ? Math.round(n) : null;
}

const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
/** "US$ 85.000". O prefixo US$ é o do jogo; nunca R$. */
export const fmtDinheiro = (n: number) => `${n < 0 ? "-" : ""}US$ ${inteiro.format(Math.abs(Math.round(n)))}`;
export const fmtNumero = (n: number) => inteiro.format(Math.round(n));
export const fmtPorcento = (n: number) => `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: n < 10 && n % 1 !== 0 ? 1 : 0 }).format(n)}%`;

/** Horas em texto de gente: 3,4 → "3 h 24 min"; 0,25 → "15 min". */
export function fmtTempo(horas: number): string {
  const min = Math.max(0, Math.round(horas * 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${inteiro.format(h)} h ${m} min` : `${inteiro.format(h)} h`;
}

const num = (v: number | null | undefined): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

// ---------- Meta ----------
export interface EntradaDaMeta { saldo: number | null; meta: number | null; ganhoPorHora: number | null; minutosPorSessao: number | null }
export type SituacaoDaMeta = "sem_meta" | "atingida" | "falta_ganho" | "ganho_nao_fecha" | "ok";
export interface ResultadoDaMeta {
  situacao: SituacaoDaMeta;
  saldo: number;
  /** Valor restante = máximo entre zero e (meta - saldo). */
  restante: number | null;
  /** Progresso = saldo / meta x 100, sem teto (pode passar de 100). */
  progresso: number | null;
  /** O mesmo progresso, preso entre 0 e 100, para a barra. */
  progressoVisual: number;
  excedente: number;
  /** Tempo estimado = restante / ganho líquido por hora. null quando não há tempo finito. */
  horas: number | null;
  /** Ganho por sessão = ganho por hora x duração da sessão em horas (projeção proporcional). */
  ganhoPorSessao: number | null;
  /** Sessões = teto(restante / ganho por sessão). */
  sessoes: number | null;
  /** Saldo projetado depois de UMA sessão = saldo + ganho da sessão. O ganho já é líquido: despesa não é descontada de novo. */
  saldoAposSessao: number | null;
}

export function calcularMeta(e: EntradaDaMeta): ResultadoDaMeta {
  const saldo = Math.max(0, num(e.saldo) ?? 0);
  const meta = num(e.meta);
  const ganho = num(e.ganhoPorHora);
  const min = num(e.minutosPorSessao);
  const ganhoPorSessao = ganho !== null && min !== null && min > 0 ? Math.round((ganho * min) / 60) : null;
  const saldoAposSessao = ganhoPorSessao !== null ? saldo + ganhoPorSessao : null;
  const base = { saldo, ganhoPorSessao, saldoAposSessao };
  if (meta === null || meta <= 0) return { ...base, situacao: "sem_meta", restante: null, progresso: null, progressoVisual: 0, excedente: 0, horas: null, sessoes: null };
  const restante = Math.max(0, meta - saldo);
  const progresso = (saldo / meta) * 100;
  const comum = { ...base, restante, progresso, progressoVisual: Math.min(100, Math.max(0, progresso)), excedente: Math.max(0, saldo - meta) };
  if (restante === 0) return { ...comum, situacao: "atingida", horas: 0, sessoes: 0 };
  if (ganho === null) return { ...comum, situacao: "falta_ganho", horas: null, sessoes: null };
  if (ganho <= 0) return { ...comum, situacao: "ganho_nao_fecha", horas: null, sessoes: null };
  return { ...comum, situacao: "ok", horas: restante / ganho, sessoes: ganhoPorSessao !== null && ganhoPorSessao > 0 ? Math.ceil(restante / ganhoPorSessao) : null };
}

/** Metas grandes em degraus: quanto falta para 25%, 50%, 75% e 100%. Só os degraus ainda não alcançados. */
export function degraus(saldo: number, meta: number): { fracao: number; valor: number; falta: number }[] {
  if (!(meta > 0)) return [];
  return [0.25, 0.5, 0.75, 1].map((f) => ({ fracao: f, valor: Math.round(meta * f), falta: Math.round(meta * f) - saldo })).filter((d) => d.falta > 0);
}

// ---------- Lucro de uma atividade ----------
export interface EntradaDoLucro {
  receita: number | null; despesas: number | null;
  /** Tempos em minutos. Some aqui só o que acontece um depois do outro: o que corre junto (esperar enquanto dirige) entra uma vez só. */
  minutosExecucao: number | null; minutosDeslocamento?: number | null; minutosPreparo?: number | null; minutosEspera?: number | null;
}
export interface ResultadoDoLucro { liquido: number | null; minutos: number | null; porHora: number | null; prejuizo: boolean }

export function calcularLucro(e: EntradaDoLucro): ResultadoDoLucro {
  const receita = num(e.receita);
  if (receita === null) return { liquido: null, minutos: null, porHora: null, prejuizo: false };
  const liquido = receita - Math.max(0, num(e.despesas) ?? 0); // Lucro líquido = receita bruta - despesas
  const exec = num(e.minutosExecucao);
  const minutos = exec !== null && exec > 0 ? exec + [e.minutosDeslocamento, e.minutosPreparo, e.minutosEspera].reduce<number>((s, v) => s + Math.max(0, num(v) ?? 0), 0) : null;
  return { liquido, minutos, porHora: minutos ? Math.round((liquido / minutos) * 60) : null, prejuizo: liquido < 0 }; // Lucro por hora = lucro líquido / horas
}

/** Quantas vezes repetir: teto(restante / lucro por execução). Só para atividade repetível e com lucro positivo. */
export function execucoesNecessarias(restante: number, lucroPorExecucao: number | null, repetivel: boolean | null): number | null {
  if (restante <= 0) return 0;
  if (repetivel !== true || lucroPorExecucao === null || lucroPorExecucao <= 0) return null;
  return Math.ceil(restante / lucroPorExecucao);
}

// ---------- Cenários ----------
export interface Cenario { id: "conservador" | "provavel" | "otimista"; nome: string; ganhoPorHora: number | null }
/** Cada cenário usa o ganho por hora que O JOGADOR informou. Não aplicamos percentual nenhum por conta própria. */
export function compararCenarios(base: Omit<EntradaDaMeta, "ganhoPorHora">, cenarios: Cenario[]) {
  return cenarios.map((c) => ({ ...c, resultado: calcularMeta({ ...base, ganhoPorHora: c.ganhoPorHora }) }));
}

// ---------- Controle (registro manual) ----------
export interface Movimento { id: string; tipo: "receita" | "despesa"; valor: number; categoria: string; minutos?: number; quando: string }
export function resumoDoControle(movs: Movimento[]) {
  const receitas = movs.filter((m) => m.tipo === "receita").reduce((s, m) => s + m.valor, 0);
  const despesas = movs.filter((m) => m.tipo === "despesa").reduce((s, m) => s + m.valor, 0);
  const porCategoria = new Map<string, number>();
  for (const m of movs) if (m.tipo === "despesa") porCategoria.set(m.categoria, (porCategoria.get(m.categoria) ?? 0) + m.valor);
  return { receitas, despesas, lucro: receitas - despesas, gastosPorCategoria: [...porCategoria].sort((a, b) => b[1] - a[1]) };
}

/** Ganho real por hora do jogador: lucro das sessões que ele registrou com tempo, dividido por esse tempo. null se ele não registrou tempo. */
export function ganhoRealPorHora(movs: Movimento[]): number | null {
  const minutos = movs.reduce((s, m) => s + (m.tipo === "receita" && m.minutos && m.minutos > 0 ? m.minutos : 0), 0);
  if (minutos <= 0) return null;
  return Math.round((resumoDoControle(movs).lucro / minutos) * 60);
}
