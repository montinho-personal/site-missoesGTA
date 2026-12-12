import { describe, expect, it } from "vitest";
import {
  buscarAchados, capitulosComPagina, estadoDe, filtrarAchados, idDoLancamento, impactoNaMeta, indiceDeAchados, lancamentoDaColeta, lerRisco, montarAchados, opcoesDeAchado, ordenar,
  planejarCaca, progressoPorRegiao, regioesComPaginaDeAchados, separarPorValor, somarGarimpo, tiposDoAchado, type Achado, type FichaDeAchado, type Garimpo,
} from "../src/lib/grana";
import { EXEMPLOS_DE_ACHADO, faqDosAchados, panoramaDosAchados, resumoDosAchados } from "../src/lib/grana-texto";
import { montarAtividades } from "../src/lib/dinheiro-atividades";
import { montarLocais } from "../src/lib/cofres";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import regions from "../content/seed/regions.json";

type Bruta = FichaDeAchado & { category_id: string; region_id: string | null; workflow_status: string; summary: string };
const regs = regions as unknown as { id: string; slug: string; name: string }[];
const fichas = ([...entries, ...radar] as unknown as Bruta[]).filter((e) => e.workflow_status === "publicado").map((e) => { const r = regs.find((x) => x.id === e.region_id); return { ...e, region_slug: r?.slug ?? null, region_name: r?.name ?? null, game_slug: "gta-6", category_slug: e.category_id.replace("gta6-", "") }; });
export const as = montarAchados(fichas);
const ms = indiceDeAchados(as);
const achar = (q: string) => buscarAchados(ms, q)?.map((x) => x.id) ?? null;
const ids = as.map((a) => a.id);

// Achado sintético para os cenários de conta. NÃO é dado do jogo (Missão 05, item 47).
const sint = (id: string, valor: number | null, extra: Partial<Achado> = {}): Achado => ({
  id, url: `/gta-6/x/${id}/`, titulo: id, resposta: "", recompensa: null, tipos: ["dinheiro"], valor, dependeDeVenda: false, lugarLivre: true, regiao: "r1", regiaoNome: "Região 1", capitulo: 0, progresso: null,
  requisitos: null, condicoes: null, personagem: null, onde: null, referencia: null, precisao: null, repete: false, repeteTexto: null, perdivel: null, risco: null,
  selo: "confirmado", spoiler: "nenhum", conferidoEm: null, versao: null, atualizado: "2026-12-06", tags: [], temCodigo: false, appRef: null, ...extra,
});

describe("Faro de Grana: o catálogo sai das fichas, sem nada inventado", () => {
  it("cada achado é uma ficha publicada, com id único, e guia ou ficha desmentida não entra", () => {
    expect(as.length).toBeGreaterThan(60);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of as) { const f = fichas.find((x) => x.id === a.id)!; expect(f, a.id).toBeTruthy(); expect(f.kind).not.toBe("guia"); expect(f.verification_status).not.toBe("desmentido"); }
  });
  it("o tipo só existe quando o campo Recompensa da ficha sustenta", () => {
    const palavra: Record<string, RegExp> = { dinheiro: /dinheiro|carteira|notas soltas|caixa d|US\$|d[oó]lares/i, cofre: /cofre/i, mercadoria: /coca[ií]na|maconha|droga|ecstasy|comprimidos|purple drank|notas marcadas|contrabando|narc/i, valioso: /joia|rel[oó]gio|carta|colar|corrente|anel|charutos|meteorito/i };
    for (const a of as) for (const t of a.tipos) expect(a.recompensa ?? "", `${a.id}: ${t}`).toMatch(palavra[t]);
  });
  it("quem diz 'sem dinheiro', veículo para entregar e preço de loja ficam de fora", () => {
    for (const id of ["gta6-ritual-capri", "gta6-alvan-west", "gta6-infernus", "gta6-rsx", "gta6-vamos-moses", "gta6-ffsr-watson", "gta6-0019"]) expect(ids, id).not.toContain(id);
    expect(tiposDoAchado({ reward: "Sequência sobrenatural; sem dinheiro nem item", reward_type: "cena" })).toEqual([]);
    expect(tiposDoAchado({ reward: "Cerca de US$ 2.300", reward_type: "dinheiro" })).toEqual(["dinheiro"]);
    expect(tiposDoAchado({ reward: "Dois cofres (US$ 3.100 a 3.700) e o revólver", reward_type: "dinheiro" })).toEqual(["dinheiro", "cofre"]);
    expect(tiposDoAchado({ reward: "Cofre com US$ 67.200 em joias para vender", reward_type: "dinheiro" })).toEqual(["cofre", "valioso"]);
    expect(tiposDoAchado({ reward: "Pegassi Infernus roxo; o guia dá US$ 15.600 pela entrega", reward_type: "veiculo" })).toEqual([]);
  });
  it("valor desconhecido fica nulo, nunca zero, e o valor é o mesmo da ficha", () => {
    const { comValor, semValor } = separarPorValor(as);
    expect(semValor.length).toBeGreaterThan(20);
    for (const a of comValor) { expect(a.valor!).toBeGreaterThan(0); expect(a.valor).toBe(Math.round(Number(fichas.find((f) => f.id === a.id)!.reward_value))); }
    // No ranking por valor, quem não tem valor vem depois de todos os que têm (bloco à parte, não "zero").
    const ordem = ordenar(as, "valor"); const primeiroSem = ordem.findIndex((a) => a.valor === null);
    expect(ordem.slice(primeiroSem).every((a) => a.valor === null)).toBe(true);
  });
  it("mesma identidade das outras ferramentas: valor igual ao da calculadora e id igual ao do buscador de cofres", () => {
    const atividades = montarAtividades(fichas.map((f) => ({ ...f, reward_value: f.reward_value ?? null }))), locais = montarLocais(fichas);
    for (const a of as.filter((x) => x.valor !== null)) expect(atividades.find((t) => t.id === a.id)?.valor, a.id).toBe(a.valor);
    const comCodigo = as.filter((a) => a.temCodigo);
    expect(comCodigo.length).toBeGreaterThan(5);
    for (const a of comCodigo) expect(locais.some((l) => l.id === a.id), a.id).toBe(true);
  });
  it("risco, repetição e precisão vêm da ficha; o que ela não diz fica nulo", () => {
    expect(lerRisco("## Bom saber\n\n- x\n\n## Risco\n\nAlto: muitos guardas.")).toBe("alto");
    expect(lerRisco("## Risco\n\nMédio.")).toBe("medio");
    expect(lerRisco("## Risco\n\nInvasão de propriedade.")).toBeNull();
    expect(lerRisco("sem seção")).toBeNull();
    expect(as.some((a) => a.repete === true) && as.some((a) => a.repete === false) && as.some((a) => a.repete === null)).toBe(true);
    expect(as.some((a) => a.precisao === "regiao") && as.some((a) => a.precisao === null)).toBe(true);
  });
});

describe("Faro de Grana: busca e filtros", () => {
  it("acha por nome, descrição, sem acento, com erro de digitação e em inglês", () => {
    expect(achar("papagaio")![0]).toBe("gta6-papagaio");
    expect(achar("arara")).toContain("gta6-papagaio");
    expect(achar("apolo")![0]).toBe("gta6-apollo"); // erro de digitação
    expect(achar("armazem")![0]).toBe("gta6-apollo");
    expect(achar("warehouse")).toContain("gta6-apollo");
    expect(achar("posto")).toContain("gta6-caranguejo");
    expect(achar("embaixo da água")).toContain("gta6-barcos-corsair");
    expect(achar("relogio")!.length).toBeGreaterThan(5);
    expect(achar("loja de penhores avery")![0]).toBe("gta6-avery-pawn");
  });
  it("'dinheiro escondido' sozinho mostra o catálogo inteiro; sem resultado devolve lista vazia", () => {
    for (const q of ["dinheiro escondido", "hidden money locations", "onde encontrar dinheiro escondido no gta 6", "  "]) expect(achar(q), q).toBeNull();
    expect(achar("xyzqwk")).toEqual([]);
  });
  it("todo exemplo mostrado embaixo do campo devolve resultado", () => {
    for (const ex of EXEMPLOS_DE_ACHADO) expect(achar(ex)!.length, ex).toBeGreaterThan(0);
  });
  it("filtro combina, e 'a ficha não diz' não vira 'não'", () => {
    const o = opcoesDeAchado(as);
    expect(o.tipos.every(([, n]) => n > 0)).toBe(true);
    const rep = filtrarAchados(as, { repete: "sim" }), uni = filtrarAchados(as, { repete: "nao" });
    expect(rep.length).toBe(o.repetem); expect(uni.length).toBe(o.unicos);
    expect(rep.length + uni.length).toBeLessThan(as.length); // quem a ficha não diz não cai em nenhum dos dois
    const combinado = filtrarAchados(as, { tipo: "cofre", regiao: o.regioes[0].slug, soLugar: true });
    expect(combinado.every((a) => a.tipos.includes("cofre") && a.regiao === o.regioes[0].slug && a.lugarLivre)).toBe(true);
    expect(filtrarAchados(as, { comValor: true }).every((a) => a.valor !== null)).toBe(true);
  });
  it("só vira página o recorte com conteúdo", () => {
    for (const r of regioesComPaginaDeAchados(as)) expect(r.total).toBeGreaterThanOrEqual(3);
    const caps = capitulosComPagina(as);
    expect(caps.some((c) => c.capitulo === 1)).toBe(true);
    expect(caps.some((c) => c.capitulo === 0)).toBe(false);
  });
});

// Todos os valores abaixo são SINTÉTICOS: conferem as regras, não representam recompensas do GTA 6.
describe("Faro de Grana: contas e integridade (Missão 05, item 47)", () => {
  const A = sint("a", 5_000), B = sint("b", 10_000), C = sint("c", 15_000);
  it("cenário 1: total de recompensas pendentes", () => {
    const r = somarGarimpo([A, B, C], { b: { estado: "coletei" } }, []);
    expect(r).toMatchObject({ catalogado: 30_000, coletado: 10_000, pendente: 20_000, coletados: 1, pendentes: 2 });
  });
  it("cenário 2: valor desconhecido é contado à parte, nunca como zero", () => {
    const r = somarGarimpo([A, B, C, sint("d", null), sint("e", null)], {}, []);
    expect(r).toMatchObject({ pendente: 30_000, pendentesSemValor: 2, semValorNoCatalogo: 2, total: 5 });
  });
  it("cenário 3: meta financeira antes e depois da coleta", () => {
    const antes = impactoNaMeta(20_000, 100_000, 10_000)!;
    expect(antes).toMatchObject({ saldoAtual: 20_000, saldoProjetado: 30_000, restanteProjetado: 70_000 });
    expect(antes.fatiaDoQueFalta).toBeCloseTo(12.5, 10);
    expect(impactoNaMeta(20_000, 100_000, null)).toBeNull(); // sem valor conhecido não há projeção
    expect(impactoNaMeta(120_000, 100_000, 10_000)).toBeNull(); // meta já batida
    expect(impactoNaMeta(20_000, null, 10_000)).toBeNull();
    // A receita de verdade entra uma única vez: o segundo registro do mesmo achado não gera lançamento.
    const l = lancamentoDaColeta("a", 10_000, [])!;
    expect(l).toMatchObject({ id: idDoLancamento("a"), tipo: "receita", valor: 10_000 });
    expect(lancamentoDaColeta("a", 10_000, [l])).toBeNull();
    expect(lancamentoDaColeta("a", null, [])).toBeNull(); // sem valor informado nada é lançado
  });
  it("cenário 4: recompensa que também é cofre não soma duas vezes e sincroniza o estado", () => {
    // O mesmo id aparece repetido na lista e já está marcado nas outras ferramentas (cofre aberto / feito na calculadora).
    const r = somarGarimpo([A, A, B], {}, ["a"]);
    expect(r).toMatchObject({ total: 2, catalogado: 15_000, coletado: 5_000, pendente: 10_000 });
    expect(estadoDe("a", {}, ["a"])).toBe("coletei");
    expect(estadoDe("a", { a: { estado: "achei" } }, ["a"])).toBe("achei"); // o registro daqui manda quando existe
  });
  it("cenário 5: item ainda não vendido não entra no saldo", () => {
    const item = sint("i", 8_000, { tipos: ["valioso"], dependeDeVenda: true });
    const g: Garimpo = { i: { estado: "coletei" } }; // coletou, mas não disse quanto recebeu
    expect(somarGarimpo([item], g, []).recebidoInformado).toBeNull();
    expect(lancamentoDaColeta("i", null, [])).toBeNull();
    expect(somarGarimpo([A, item], {}, []).pendenteNaMao).toBe(5_000); // só o que é dinheiro direto
  });
  it("cenário 6: recompensa única já coletada não volta nem soma no pendente", () => {
    const g: Garimpo = { a: { estado: "coletei" } };
    expect(somarGarimpo([A, B], g, []).pendente).toBe(10_000);
    const plano = planejarCaca([A, B], { capitulo: 0, objetivo: "maior_valor", soLugar: false, garimpo: g, feitosFora: [] });
    expect(plano.sugestoes.map((s) => s.achado.id)).toEqual(["b"]);
    expect(plano.fora[0].porque).toMatch(/uma vez só/);
    // Repetível coletada também sai do pendente: o site não presume que ela voltou.
    const R = sint("r", 7_000, { repete: true });
    const r = somarGarimpo([R, B], { r: { estado: "coletei" } }, []);
    expect(r).toMatchObject({ pendente: 10_000, repetiveisColetados: 1 });
  });
  it("cenário 7: requisito desconhecido não vira garantia de acesso", () => {
    const semReq = sint("s", 1_000, { capitulo: 0, requisitos: null });
    const p = planejarCaca([semReq], { capitulo: 2, objetivo: "maior_valor", soLugar: false, garimpo: {}, feitosFora: [] });
    expect(p.sugestoes[0].aviso).toMatch(/não diz se há requisito/);
    // O que só abre depois sai do pendente e é contado à parte.
    const cap3 = sint("t", 9_000, { capitulo: 3 });
    expect(somarGarimpo([semReq, cap3], {}, [], 1)).toMatchObject({ pendente: 1_000, abremDepois: 1 });
    expect(planejarCaca([cap3], { capitulo: 1, objetivo: "maior_valor", soLugar: false, garimpo: {}, feitosFora: [] }).fora[0].porque).toMatch(/capítulo 3/);
  });
  it("cenário 8: desfazer a coleta devolve o valor ao pendente", () => {
    const antes = somarGarimpo([A, B], { a: { estado: "coletei", recebido: 4_800 } }, []);
    expect(antes).toMatchObject({ pendente: 10_000, recebidoInformado: 4_800 });
    const depois = somarGarimpo([A, B], { a: { estado: "achei" } }, []);
    expect(depois).toMatchObject({ pendente: 15_000, coletado: 0, recebidoInformado: null, visitados: 1 });
  });
  it("cenário 9: local conhecido só pela região vem com aviso, sem ponto exato", () => {
    const aprox = sint("p", 2_000, { precisao: "regiao", capitulo: 1 });
    expect(planejarCaca([aprox], { capitulo: 0, objetivo: "maior_valor", soLugar: false, garimpo: {}, feitosFora: [] }).sugestoes[0].aviso).toMatch(/Só a região é conhecida/);
  });
  it("cenário 10: recompensa variável mostra o que a ficha diz, sem média", () => {
    const variavel = as.find((a) => a.id === "gta6-sunrise")!; // a ficha traz a faixa "US$ 10.700 a 17.900" (retrato de 12/12)
    expect(variavel.recompensa).toMatch(/10\.700 a 17\.900/);
    expect(variavel.valor).toBe(17_900); // o número usado é o teto relatado, nunca a média
  });
  it("caça ao tesouro: objetivo muda a lista e explica quem ficou de fora", () => {
    const venda = sint("v", 50_000, { tipos: ["mercadoria"], dependeDeVenda: true }), perigo = sint("x", 40_000, { risco: "alto" }), calmo = sint("y", 1_000, { risco: "nenhum" }), evento = sint("z", 3_000, { lugarLivre: false });
    const base = { capitulo: 0, soLugar: false, garimpo: {} as Garimpo, feitosFora: [] as string[] };
    expect(planejarCaca([venda, perigo, calmo], { ...base, objetivo: "maior_valor" }).sugestoes.map((s) => s.achado.id)).toEqual(["v", "x", "y"]);
    expect(planejarCaca([venda, perigo, calmo], { ...base, objetivo: "na_mao" }).sugestoes.map((s) => s.achado.id)).toEqual(["x", "y"]);
    expect(planejarCaca([venda, perigo, calmo], { ...base, objetivo: "seguro" }).sugestoes.map((s) => s.achado.id)).toEqual(["y", "v"]);
    expect(planejarCaca([evento, calmo], { ...base, objetivo: "maior_valor", soLugar: true }).sugestoes.map((s) => s.achado.id)).toEqual(["y"]);
    expect(planejarCaca([calmo, perigo], { ...base, objetivo: "maior_valor", garimpo: { y: { estado: "quero" } } }).sugestoes[0].achado.id).toBe("y"); // a lista de desejos vem primeiro
    expect(planejarCaca([sint("o", 1, { regiao: "r2" })], { ...base, objetivo: "maior_valor", regiao: "r1" }).fora[0].porque).toMatch(/outra região/);
  });
  it("progresso por região conta só o que foi coletado", () => {
    const p = progressoPorRegiao([A, B, sint("q", 1, { regiao: "r2", regiaoNome: "Região 2" })], { a: { estado: "coletei" }, b: { estado: "achei" } }, []);
    expect(p).toEqual([{ slug: "r1", nome: "Região 1", total: 2, coletados: 1 }, { slug: "r2", nome: "Região 2", total: 1, coletados: 0 }]);
  });
});

describe("Faro de Grana: textos saem dos números do arquivo", () => {
  it("resumo e panorama batem com o catálogo", () => {
    const r = resumoDosAchados(as), p = panoramaDosAchados(as);
    expect(r.comValor + r.semValor).toBe(r.total);
    expect(p.repetem + p.unicos + p.repeticaoDesconhecida).toBe(as.length);
    expect(p.lugares + p.eventos).toBe(as.length);
    expect(p.maisPagam.every((a) => a.valor !== null && a.spoiler !== "historia")).toBe(true);
    expect(p.semValor.every((a) => a.valor === null)).toBe(true);
  });
  it("perguntas não têm número quebrado nem promessa", () => {
    const faq = faqDosAchados(as, { morte: "Sim.", kenton: true });
    expect(faq.length).toBeGreaterThanOrEqual(7);
    for (const f of faq) { expect(f.a).not.toMatch(/NaN|undefined|Infinity|null/); expect(f.a).not.toMatch(/garantid[oa]s?\b(?!\.)/i); }
  });
});
