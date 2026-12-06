import { describe, expect, it } from "vitest";
import { calcularVenda, compararReparo, compararVeiculos, compatibilidadeDeVenda, efeitoNoSaldo, impactoNaMeta, movimentosDaConclusao, planejarSessao, ranquear, resumoDosNegocios, venderOuGuardar, type Negocio } from "../src/lib/venda";
import { compradores } from "../src/lib/venda-compradores";
import { montarVeiculos, type FichaDeVeiculo } from "../src/lib/veiculos";
import { fmtDinheiro } from "../src/lib/dinheiro";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import regions from "../content/seed/regions.json";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
type Bruta = FichaDeVeiculo & { category_id: string; region_id: string | null; summary: string; reward: string | null; steps: string[] };
const regs = regions as unknown as { id: string; slug: string; name: string }[];
const fichas = ([...entries, ...radar] as unknown as Bruta[]).map((e) => { const r = regs.find((x) => x.id === e.region_id); return { ...e, region_slug: r?.slug ?? null, region_name: r?.name ?? null, game_slug: "gta-6", category_slug: e.category_id.replace("gta6-", "") }; });
const vs = montarVeiculos(fichas);
const pago = (valor: number) => ({ valor, jaPago: true }), aPagar = (valor: number) => ({ valor, jaPago: false });

// Os números abaixo são dados de TESTE do motor (cenários da Missão 04). Não são preços do jogo e não aparecem no site.
describe("quanto sobra na venda", () => {
  it("cenário 1: venda lucrativa", () => {
    const r = calcularVenda({ venda: 22000, custos: { aquisicao: aPagar(0), reparo: aPagar(1500), registro: aPagar(2500), outras: aPagar(500) }, semCustos: false, minutos: 20 });
    expect(r).toMatchObject({ situacao: "completo", custoTotal: 4500, historico: 17500, porHora: 52500, prejuizo: false });
    expect(r.margem).toBeCloseTo(79.55, 2);
  });
  it("cenário 2: venda com prejuízo", () => {
    const r = calcularVenda({ venda: 8000, custos: { outras: aPagar(10000) }, semCustos: false, minutos: null });
    expect(r).toMatchObject({ historico: -2000, margem: -25, equilibrio: 10000, prejuizo: true });
  });
  it("cenário 5: o que entra agora é diferente do resultado de toda a operação", () => {
    const r = calcularVenda({ venda: 15000, custos: { aquisicao: pago(20000), outras: aPagar(1000) }, semCustos: false, minutos: null });
    expect(r).toMatchObject({ liquidoFuturo: 14000, historico: -6000, custoJaPago: 20000, custoFuturo: 1000 });
  });
  it("cenário 6: custo em branco não é zero, e o resultado fica parcial", () => {
    const r = calcularVenda({ venda: 12000, custos: { reparo: { valor: null, jaPago: false } }, semCustos: false, minutos: 30 });
    expect(r).toMatchObject({ situacao: "parcial", receita: 12000, historico: null, liquidoFuturo: null, margem: null, porHora: null });
    expect(calcularVenda({ venda: null, custos: {}, semCustos: true, minutos: 10 }).situacao).toBe("sem_venda");
  });
  it("cenário 11: tempo zero não vira lucro infinito por hora", () => {
    expect(calcularVenda({ venda: 5000, custos: {}, semCustos: true, minutos: 0 }).porHora).toBeNull();
    expect(calcularVenda({ venda: 5000, custos: {}, semCustos: true, minutos: null }).porHora).toBeNull();
  });
  it("cenário 12: custo zero calcula lucro e margem, sem retorno infinito", () => {
    const r = calcularVenda({ venda: 5000, custos: {}, semCustos: true, minutos: 30 });
    expect(r).toMatchObject({ situacao: "completo", historico: 5000, margem: 100, retorno: null, porHora: 10000 });
    expect(calcularVenda({ venda: 0, custos: { outras: aPagar(100) }, semCustos: false, minutos: null }).margem).toBeNull();
  });
  it("nunca devolve NaN, Infinity nem aceita custo negativo", () => {
    const r = calcularVenda({ venda: 1000, custos: { reparo: aPagar(-500), outras: aPagar(Number.NaN) }, semCustos: false, minutos: Number.POSITIVE_INFINITY });
    expect(r.situacao).toBe("parcial");
    for (const x of Object.values(calcularVenda({ venda: 1, custos: { outras: aPagar(3) }, semCustos: false, minutos: 1 }))) if (typeof x === "number") expect(Number.isFinite(x)).toBe(true);
  });
});

describe("consertar antes ou vender direto", () => {
  it("cenário 3: conserto que compensa", () => {
    expect(compararReparo({ vendaAtual: 10000, vendaReparado: 15000, custoReparo: 2000 })).toMatchObject({ direta: 10000, reparado: 13000, incremental: 3000, veredito: "consertar", reparoMaximo: 5000 });
  });
  it("cenário 4: conserto que não compensa", () => {
    expect(compararReparo({ vendaAtual: 10000, vendaReparado: 12000, custoReparo: 3000 })).toMatchObject({ direta: 10000, reparado: 9000, incremental: -1000, veredito: "direto", reparoMaximo: 2000 });
  });
  it("empate, despesas diferentes em cada cenário e falta de dado", () => {
    expect(compararReparo({ vendaAtual: 10000, vendaReparado: 12000, custoReparo: 2000 }).veredito).toBe("empate");
    expect(compararReparo({ vendaAtual: 10000, vendaReparado: 15000, custoReparo: 2000, despesasDireta: 500, despesasReparado: 1500, minutosReparo: 30 })).toMatchObject({ direta: 9500, reparado: 11500, incremental: 2000, reparoMaximo: 4000, porHoraDoReparo: 4000 });
    expect(compararReparo({ vendaAtual: 10000, vendaReparado: null, custoReparo: 2000 })).toMatchObject({ veredito: "insuficiente", incremental: null, reparoMaximo: null });
    expect(compararReparo({ vendaAtual: 10000, vendaReparado: 15000, custoReparo: null }).veredito).toBe("insuficiente");
  });
});

describe("dá para vender?", () => {
  const base = { id: "x", venda: { min: 1000, max: 1000 }, selo: "confirmado" as const, capitulo: 0, requisitos: null, rastreador: null };
  it("cenário 7: regra verificada de venda indisponível vence tudo", () => {
    expect(compatibilidadeDeVenda(base, [{ veiculo: "x", porque: "Regra de teste.", ficha: "f" }])).toMatchObject({ estado: "indisponivel", texto: "Regra de teste." });
  });
  it("cenário 8: desconhecido não é proibido nem garantido", () => {
    const r = compatibilidadeDeVenda({ ...base, venda: null });
    expect(r.estado).toBe("insuficiente");
    expect(r.texto).toContain("não quer dizer que a venda é proibida");
  });
  it("confirmada, com requisito e só relatada", () => {
    expect(compatibilidadeDeVenda(base).estado).toBe("disponivel");
    expect(compatibilidadeDeVenda({ ...base, capitulo: 3, venda: { min: 1, max: 1, para: "Randy" } })).toMatchObject({ estado: "condicionada", condicoes: ["Comprador citado: Randy.", "A ficha só abre a partir do capítulo 3."] });
    expect(compatibilidadeDeVenda({ ...base, venda: { min: 1, max: 1, umaFonte: true } }).estado).toBe("relatada");
    expect(compatibilidadeDeVenda({ ...base, selo: "provavel" }).estado).toBe("relatada");
  });
  it("no catálogo de verdade: hoje nenhuma regra proíbe venda, e quem não tem valor fica como insuficiente", () => {
    for (const v of vs) expect(compatibilidadeDeVenda(v).estado, v.id).toBe(v.venda ? compatibilidadeDeVenda(v).estado : "insuficiente");
    expect(vs.some((v) => compatibilidadeDeVenda(v).estado === "indisponivel")).toBe(false);
  });
});

describe("ranking e comparação", () => {
  it("só entra quem tem valor de venda, na ordem do critério", () => {
    const r = ranquear(vs, "venda");
    expect(r.length).toBeGreaterThanOrEqual(10);
    expect(r.every((v) => v.venda)).toBe(true);
    for (let i = 1; i < r.length; i++) expect(r[i - 1].venda!.max).toBeGreaterThanOrEqual(r[i].venda!.max);
    expect(ranquear(vs, "cedo", { capitulo: 2 }).every((v) => v.capitulo <= 2)).toBe(true);
    const conf = ranquear(vs, "confianca");
    expect(["testado", "confirmado"]).toContain(conf[0].selo);
  });
  it("comparação: dado ausente não disputa o indicador, e não existe nota única", () => {
    const ind = compararVeiculos([{ venda: { min: 20000, max: 20000 }, registro: { min: 70000, max: 70000 }, capitulo: 3 }, { venda: { min: 11200, max: 11200 }, registro: { min: 8750, max: 8750 }, capitulo: 0 }, { venda: null, registro: null, capitulo: 2 }]);
    expect(ind.find((i) => i.id === "venda")).toMatchObject({ melhores: [0], comparaveis: 2, valores: [20000, 11200, null] });
    expect(ind.find((i) => i.id === "registro")!.melhores).toEqual([1]);
    expect(ind.find((i) => i.id === "diferenca")).toMatchObject({ valores: [-50000, 2450, null], melhores: [1] });
    expect(ind.find((i) => i.id === "capitulo")!.melhores).toEqual([1]);
    expect(compararVeiculos([{ venda: { min: 1, max: 1 }, registro: null, capitulo: 0 }, { venda: null, registro: null, capitulo: 0 }]).find((i) => i.id === "venda")!.melhores).toEqual([]);
  });
});

describe("meta, negócios e sessão", () => {
  it("cenário 9: meta financeira, com quantidade teórica", () => {
    expect(impactoNaMeta(15000, 80000)).toEqual({ porcento: 18, operacoesTeoricas: 6, fecha: false });
    expect(impactoNaMeta(0, 80000)).toMatchObject({ porcento: 0, operacoesTeoricas: null });
    expect(impactoNaMeta(-500, 80000)!.operacoesTeoricas).toBeNull();
    expect(impactoNaMeta(90000, 80000)).toMatchObject({ porcento: 100, fecha: true, operacoesTeoricas: 1 });
    expect(impactoNaMeta(null, 80000)).toBeNull();
    expect(impactoNaMeta(1000, 0)).toBeNull();
  });
  it("cenário 10: confirmar a mesma venda duas vezes não duplica nada", () => {
    const n = { id: "n1", custosFuturos: 1000, minutos: 20 };
    const primeira = movimentosDaConclusao(n, 14500, []);
    expect(primeira.map((m) => [m.tipo, m.valor])).toEqual([["receita", 14500], ["despesa", 1000]]);
    expect(efeitoNoSaldo(primeira)).toBe(13500);
    expect(movimentosDaConclusao(n, 14500, primeira)).toEqual([]);
    expect(efeitoNoSaldo(movimentosDaConclusao(n, 99999, primeira))).toBe(0);
    expect(movimentosDaConclusao({ id: "n2", custosFuturos: 0, minutos: null }, 500, primeira)).toHaveLength(1);
  });
  it("resumo dos negócios só conta o que foi concluído com valor confirmado", () => {
    const ns: Negocio[] = [
      { id: "a", veiculoId: null, nome: "A", venda: 10000, custosFuturos: 1000, custosJaPagos: 0, minutos: 10, situacao: "concluida", recebido: 9000 },
      { id: "b", veiculoId: null, nome: "B", venda: 5000, custosFuturos: 0, custosJaPagos: 6000, minutos: null, situacao: "concluida", recebido: 5000 },
      { id: "c", veiculoId: null, nome: "C", venda: 50000, custosFuturos: 0, custosJaPagos: 0, minutos: 30, situacao: "planejada", recebido: null },
    ];
    expect(resumoDosNegocios(ns)).toMatchObject({ concluidos: 2, abertos: 1, receita: 14000, despesas: 7000, lucro: 7000, medio: 3500, melhor: { nome: "A", lucro: 8000 } });
    expect(resumoDosNegocios([])).toMatchObject({ concluidos: 0, medio: null, melhor: null });
  });
  it("sessão: só negócio inteiro, cada um uma vez, sem multiplicar", () => {
    const ns = [{ id: "a", nome: "A", venda: 10000, custosFuturos: 1000, minutos: 20 }, { id: "b", nome: "B", venda: 8000, custosFuturos: 0, minutos: 30 }, { id: "c", nome: "C", venda: 3000, custosFuturos: 0, minutos: 25 }, { id: "d", nome: "D", venda: 900, custosFuturos: 0, minutos: null }];
    const s = planejarSessao(ns, 60);
    expect(s.cabem.map((n) => n.id)).toEqual(["a", "b"]);
    expect(s).toMatchObject({ receita: 18000, despesas: 1000, liquido: 17000, usado: 50, sobra: 10, porHora: 20400 });
    expect(s.naoCabem.map((n) => n.id)).toEqual(["c"]);
    expect(s.semTempo.map((n) => n.id)).toEqual(["d"]);
    expect(planejarSessao(ns, null)).toMatchObject({ cabem: [], porHora: null, sobra: null });
  });
  it("vender ou guardar: fatos dos dois lados, sem preço para o apego e sem ordem", () => {
    const thrax = vs.find((v) => v.id === "truffade-thrax-andrew-node")!;
    const r = venderOuGuardar(thrax, 20000, "colecao", fmtDinheiro);
    expect(r.vender[0]).toContain("US$ 20.000");
    expect(r.guardar.join(" ")).toContain("único");
    expect(r.guardar.join(" ")).toContain("US$ 70.000");
    expect(r.leitura).toContain("a favor de guardar");
    expect(venderOuGuardar(thrax, 20000, "gosto", fmtDinheiro).leitura).toContain("não têm preço");
    expect(venderOuGuardar(null, null, "dinheiro", fmtDinheiro).leitura).toContain("falta o valor de venda");
    for (const p of ["dinheiro", "colecao", "raridade", "utilidade", "gosto"] as const) expect(venderOuGuardar(thrax, 1, p, fmtDinheiro).leitura).not.toMatch(/você deve|venda já|obrigat/i);
  });
});

describe("compradores: só o que as fichas dizem", () => {
  it("cada comprador aponta fichas que existem e as palavras-chave estão no texto delas", () => {
    for (const c of compradores) {
      const alvo = fichas.filter((f) => c.fichas.includes(f.id));
      expect(alvo.length, c.id).toBe(c.fichas.length);
      const t = norm(alvo.map((f) => [f.title, f.reward, f.summary, f.direct_answer, f.body_md, f.location_text, ...(f.steps ?? [])].join(" ")).join(" "));
      for (const p of c.prova) expect(t, `${c.id}: "${p}"`).toContain(norm(p));
    }
  });
});

describe("perguntas da página: só o que as fichas dizem", () => {
  it("registro e rastreador batem com o guia gta6-0017", () => {
    const g = fichas.find((f) => f.id === "gta6-0017")!;
    const t = norm([g.summary, g.body_md, ...(g.steps ?? [])].join(" "));
    for (const p of ["capitulo 2", "moses", "port gellhorn", "veiculos sem rastreador", "capitulo 3", "pay 'n' spray", "carros sem rastreador avancado", "randy", "carros de luxo com rastreador", "waink", "alarme e rastreador", "depende do valor do carro"]) expect(t, p).toContain(p);
  });
  it("o melhor carro para o Moses sai do catálogo, só entre os que citam o Moses", async () => {
    const { comVendaPara, faqDaVenda } = await import("../src/lib/venda-texto");
    const m = comVendaPara(vs, "Moses");
    expect(m.length).toBeGreaterThan(0);
    expect(m.every((v) => v.venda!.para === "Moses")).toBe(true);
    expect(m.every((v, i) => i === 0 || v.venda!.max <= m[i - 1].venda!.max)).toBe(true);
    expect(faqDaVenda(vs).find((x) => x.q.includes("Moses"))!.a).toContain(m[0].nome);
  });
});
