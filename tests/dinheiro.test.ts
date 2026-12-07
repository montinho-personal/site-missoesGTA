import { describe, expect, it } from "vitest";
import { calcularLucro, calcularMeta, compararCenarios, degraus, ganhoRealPorHora, execucoesNecessarias, fmtDinheiro, fmtTempo, lerDinheiro, lerMinutos, resumoDoControle } from "../src/lib/dinheiro";
import { lerRepetivel, montarAtividades, recomendar, somarPlano, type Atividade, type FichaComValor } from "../src/lib/dinheiro-atividades";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";

// Os valores dos cenários abaixo são SINTÉTICOS: servem só para conferir as fórmulas (Missão 02, item 37).
describe("motor matemático da calculadora de dinheiro", () => {
  it("cenário 1: meta de 100 mil com 15 mil no bolso", () => {
    const r = calcularMeta({ saldo: 15_000, meta: 100_000, ganhoPorHora: 25_000, minutosPorSessao: 60 });
    expect(r).toMatchObject({ situacao: "ok", restante: 85_000, progresso: 15, ganhoPorSessao: 25_000, sessoes: 4, saldoAposSessao: 40_000 });
    expect(r.horas).toBeCloseTo(3.4, 10);
    expect(fmtTempo(r.horas!)).toBe("3 h 24 min");
  });
  it("cenário 2: lucro líquido e lucro por hora", () => {
    expect(calcularLucro({ receita: 12_000, despesas: 2_000, minutosExecucao: 30 })).toEqual({ liquido: 10_000, minutos: 30, porHora: 20_000, prejuizo: false });
    // tempos que acontecem em sequência somam; o que não foi informado não entra
    expect(calcularLucro({ receita: 12_000, despesas: 2_000, minutosExecucao: 20, minutosDeslocamento: 10 }).porHora).toBe(20_000);
  });
  it("cenário 3: saldo acima da meta", () => {
    expect(calcularMeta({ saldo: 120_000, meta: 100_000, ganhoPorHora: 25_000, minutosPorSessao: 60 })).toMatchObject({ situacao: "atingida", restante: 0, progressoVisual: 100, excedente: 20_000, sessoes: 0, horas: 0 });
  });
  it("cenário 4: ganho zero não tem tempo finito", () => {
    for (const g of [0, -500]) {
      const r = calcularMeta({ saldo: 0, meta: 50_000, ganhoPorHora: g, minutosPorSessao: 60 });
      expect(r).toMatchObject({ situacao: "ganho_nao_fecha", horas: null, sessoes: null });
    }
  });
  it("cenário 5: receita menor que a despesa é prejuízo, e não vira estratégia", () => {
    const r = calcularLucro({ receita: 1_000, despesas: 4_000, minutosExecucao: 30 });
    expect(r).toMatchObject({ liquido: -3_000, prejuizo: true });
    expect(execucoesNecessarias(10_000, r.liquido, true)).toBeNull();
  });
  const at = (id: string, valor: number, repetivel: boolean | null, capitulo = 0, regiao: string | null = null): Atividade => ({ id, url: `/x/${id}/`, titulo: id, valor, recompensa: null, tipoDeRecompensa: "dinheiro", regiao, regiaoNome: regiao, capitulo, repetivel, selo: "confirmado", spoiler: "nenhum", conferidoEm: null, temCodigo: false });
  it("cenário 6: atividade de 60 minutos não cabe numa sessão de 30, e não paga pela metade", () => {
    const p = somarPlano([at("a", 10_000, true)], [{ id: "a", minutos: 60 }], [], 30);
    expect(p.cabe).toBe(false);
    expect(p.naoCabem.map((x) => x.atividade.id)).toEqual(["a"]);
    expect(p.teto).toBe(10_000); // o valor é o da atividade inteira, nunca "metade"
  });
  it("cenário 7: atividade única já feita não é recomendada nem soma de novo", () => {
    const lista = [at("unica", 50_000, false), at("repete", 5_000, true)];
    const r = recomendar(lista, { capitulo: 0, feitos: ["unica", "repete"], objetivo: "maior_valor" });
    expect(r.recomendadas.map((x) => x.atividade.id)).toEqual(["repete"]);
    expect(r.descartadas[0].porque).toContain("uma vez só");
    expect(somarPlano(lista, [{ id: "unica", minutos: null }, { id: "repete", minutos: null }], ["unica"], null).teto).toBe(5_000);
    expect(execucoesNecessarias(10_000, 50_000, false)).toBeNull();
    expect(execucoesNecessarias(10_000, 4_000, true)).toBe(3);
  });
  it("nunca devolve NaN nem Infinity, com campo vazio, zero ou absurdo", () => {
    const entradas = [null, 0, -1, 1e15, 0.5, Number.NaN, Number.POSITIVE_INFINITY];
    for (const saldo of entradas) for (const meta of entradas) for (const g of entradas) for (const m of [null, 0, 30]) {
      const r = calcularMeta({ saldo, meta, ganhoPorHora: g, minutosPorSessao: m });
      for (const v of Object.values(r)) if (typeof v === "number") { expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); }
    }
    expect(calcularMeta({ saldo: null, meta: null, ganhoPorHora: null, minutosPorSessao: null }).situacao).toBe("sem_meta");
    expect(calcularMeta({ saldo: 0, meta: 1000, ganhoPorHora: null, minutosPorSessao: null }).situacao).toBe("falta_ganho");
    expect(calcularLucro({ receita: null, despesas: 10, minutosExecucao: 0 })).toEqual({ liquido: null, minutos: null, porHora: null, prejuizo: false });
    expect(calcularLucro({ receita: 100, despesas: null, minutosExecucao: 0 }).porHora).toBeNull();
  });
  it("lê dinheiro e tempo do jeito brasileiro", () => {
    expect(lerDinheiro("15.000")).toBe(15_000);
    expect(lerDinheiro("US$ 1.000.000")).toBe(1_000_000);
    expect(lerDinheiro("1,5 mi")).toBe(1_500_000);
    expect(lerDinheiro("1.5")).toBe(2); // decimal: o jogo não tem centavos, arredonda
    expect(lerDinheiro("100k")).toBe(100_000);
    expect(lerDinheiro("250 mil")).toBe(250_000);
    expect(lerDinheiro("2 milhões")).toBe(2_000_000);
    expect(lerDinheiro("")).toBeNull();
    expect(lerDinheiro("abc")).toBeNull();
    expect(lerDinheiro("999999999999999999")).toBe(999_999_999_999);
    expect(lerMinutos("90")).toBe(90);
    expect(lerMinutos("1,5h")).toBe(90);
    expect(lerMinutos("1h30")).toBe(90);
    expect(lerMinutos("0")).toBeNull();
    expect(lerMinutos("-5")).toBeNull();
    expect(fmtDinheiro(85000)).toBe("US$ 85.000");
    expect(fmtDinheiro(-3000)).toBe("-US$ 3.000");
    expect(fmtTempo(0.25)).toBe("15 min");
  });
  it("degraus da meta e cenários informados pelo jogador", () => {
    expect(degraus(30_000, 100_000).map((d) => d.falta)).toEqual([20_000, 45_000, 70_000]);
    const c = compararCenarios({ saldo: 0, meta: 100_000, minutosPorSessao: 60 }, [
      { id: "conservador", nome: "Conservador", ganhoPorHora: 10_000 }, { id: "provavel", nome: "Provável", ganhoPorHora: 20_000 }, { id: "otimista", nome: "Otimista", ganhoPorHora: null },
    ]);
    expect(c.map((x) => x.resultado.sessoes)).toEqual([10, 5, null]);
  });
  it("controle: receitas, despesas e gastos por categoria", () => {
    const r = resumoDoControle([
      { id: "1", tipo: "receita", valor: 5000, categoria: "Roubo", quando: "" }, { id: "2", tipo: "despesa", valor: 1200, categoria: "Armas", quando: "" }, { id: "3", tipo: "despesa", valor: 300, categoria: "Armas", quando: "" },
    ]);
    expect(r).toMatchObject({ receitas: 5000, despesas: 1500, lucro: 3500 });
    expect(r.gastosPorCategoria).toEqual([["Armas", 1500]]);
    expect(ganhoRealPorHora([{ id: "1", tipo: "receita", valor: 5000, categoria: "x", quando: "" }])).toBeNull();
    expect(ganhoRealPorHora([{ id: "1", tipo: "receita", valor: 5000, categoria: "x", minutos: 30, quando: "" }, { id: "2", tipo: "despesa", valor: 1000, categoria: "y", quando: "" }])).toBe(8000);
  });
});

describe("atividades da calculadora saem das fichas", () => {
  const fichas = ([...entries, ...radar] as unknown as (FichaComValor & { category_id: string })[]).map((e) => ({ ...e, region_slug: null, region_name: null, game_slug: "gta-6", category_slug: e.category_id.replace("gta6-", "") }));
  const ats = montarAtividades(fichas);
  it("só entra ficha com valor registrado, e o valor é o da ficha", () => {
    expect(ats.length).toBeGreaterThan(30);
    for (const a of ats) { const f = fichas.find((x) => x.id === a.id)!; expect(a.valor).toBe(f.reward_value); expect(f.kind).not.toBe("guia"); }
    expect(ats[0].valor).toBeGreaterThanOrEqual(ats[1].valor);
  });
  it("repetível: sim, não ou não informado (nunca chutado)", () => {
    expect(lerRepetivel("Sim")).toBe(true);
    expect(lerRepetivel("Não, é único")).toBe(false);
    expect(lerRepetivel(null)).toBeNull();
    expect(lerRepetivel("n/a")).toBeNull();
  });
  it("capítulo e região tiram o que não serve, com o porquê", () => {
    const r = recomendar(ats, { capitulo: 1, feitos: [], objetivo: "maior_valor" });
    expect(r.recomendadas.every((x) => x.atividade.capitulo <= 1)).toBe(true);
    expect(r.descartadas.some((d) => d.porque.includes("capítulo"))).toBe(true);
    expect(r.recomendadas[0].motivo).toContain("Maior valor registrado");
  });
});
