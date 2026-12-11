import { describe, expect, it } from "vitest";
import { avaliar, disponibilidade, validarDependencias, oQueLibera, PROGRESSO_VAZIO, type Avaliavel, type Condicao, type Progresso } from "../src/lib/disponibilidade";
import {
  DEPENDENCIAS, buscarCorres, consultarFalha, dicasDoCorre, ehCorre, estadoDoCorre, filtrarCorres, idsConcluidos, indiceDeCorres, lerPersonagem, montarCorres, opcoesDeCorre,
  proximoCorre, regioesComPaginaDeCorres, requisitoDaFicha, resumoDoDossie, tiposComPagina, vizinhanca, type Corre, type Dossie, type FichaDeCorre,
} from "../src/lib/corres";
import { EXEMPLOS_DE_CORRE, faqDosCorres, panoramaDosCorres, resumoDosCorres } from "../src/lib/corres-texto";
import { montarAchados, somarGarimpo } from "../src/lib/grana";
import { montarLocais } from "../src/lib/cofres";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import regions from "../content/seed/regions.json";

type Bruta = FichaDeCorre & { category_id: string; region_id: string | null; workflow_status: string; summary: string };
const regs = regions as unknown as { id: string; slug: string; name: string }[];
const fichas = ([...entries, ...radar] as unknown as Bruta[]).filter((e) => e.workflow_status === "publicado").map((e) => { const r = regs.find((x) => x.id === e.region_id); return { ...e, region_slug: r?.slug ?? null, region_name: r?.name ?? null, game_slug: "gta-6", category_slug: e.category_id.replace("gta6-", "") }; });
export const cs = montarCorres(fichas);
const de = (id: string) => cs.find((c) => c.id === id)!;
const P = (x: Partial<Progresso> = {}): Progresso => ({ ...PROGRESSO_VAZIO, ...x });
const A: Condicao = { tipo: "atividade", id: "a", nome: "A" }, B: Condicao = { tipo: "atividade", id: "b", nome: "B" };
const av = (id: string, requisito: Condicao, x: Partial<Avaliavel> = {}): Avaliavel => ({ id, requisito, capitulo: 0, repete: null, perdivel: null, ...x });

describe("Motor de disponibilidade (reutilizável)", () => {
  it("exige A e B, o jogador fez só A: B aparece como pendente", () => {
    const r = disponibilidade(av("x", { tipo: "todas", de: [A, B] }), P({ feitas: ["a"] }));
    expect(r.situacao).toBe("bloqueada"); expect(r.pendentes).toEqual(["Depois de: B"]); expect(r.atendidos).toEqual(["Depois de: A"]);
  });
  it("exige A ou B, o jogador fez A: alternativa atendida, sem pendência", () => {
    const r = disponibilidade(av("x", { tipo: "alguma", de: [A, B] }), P({ feitas: ["a"] }));
    expect(r.situacao).toBe("disponivel"); expect(r.pendentes).toEqual([]);
    expect(disponibilidade(av("x", { tipo: "alguma", de: [A, B] }), P()).pendentes).toEqual(["Depois de: A ou Depois de: B"]);
  });
  it("'A não concluído': abre antes e fecha depois", () => {
    const c: Condicao = { tipo: "nao", de: A };
    expect(avaliar(c, P()).r).toBe("sim"); expect(avaliar(c, P({ feitas: ["a"] })).r).toBe("nao");
  });
  it("requisito desconhecido nunca vira disponível, nem bloqueada", () => {
    expect(disponibilidade(av("x", { tipo: "desconhecido" }), P({ capitulo: 5, personagem: "jason" })).situacao).toBe("desconhecida");
    // Mesmo com o capítulo batendo: uma parte desconhecida segura a garantia.
    expect(disponibilidade(av("x", { tipo: "todas", de: [{ tipo: "capitulo", min: 1 }, { tipo: "desconhecido" }] }), P({ capitulo: 3 })).situacao).toBe("desconhecida");
  });
  it("o que o jogador não informou vira 'confira', nunca 'bloqueada'", () => {
    const c: Condicao = { tipo: "todas", de: [{ tipo: "capitulo", min: 3 }, { tipo: "personagem", quem: ["lucia"] }] };
    expect(disponibilidade(av("x", c), P()).situacao).toBe("sob_condicao");
    expect(disponibilidade(av("x", c), P({ capitulo: 3, personagem: "lucia" })).situacao).toBe("disponivel");
    expect(disponibilidade(av("x", c), P({ capitulo: 2, personagem: "lucia" })).pendentes).toEqual(["A partir do capítulo 3"]);
    expect(disponibilidade(av("x", c), P({ capitulo: 3, personagem: "jason" })).pendentes).toEqual(["Com Lucia"]);
  });
  it("condição que só o jogador confere (horário, missão da história) não vira garantia", () => {
    expect(disponibilidade(av("x", { tipo: "todas", de: [{ tipo: "capitulo", min: 1 }, { tipo: "confira", texto: "Só entre 2h e 4h" }] }), P({ capitulo: 2 })).situacao).toBe("sob_condicao");
  });
  it("única concluída não volta; repetível concluída é dita como repetível", () => {
    expect(disponibilidade(av("x", { tipo: "capitulo", min: 1 }, { repete: false }), P({ capitulo: 1, feitas: ["x"] })).situacao).toBe("concluida");
    expect(disponibilidade(av("x", { tipo: "capitulo", min: 1 }, { repete: null }), P({ capitulo: 1, feitas: ["x"] })).situacao).toBe("concluida");
    expect(disponibilidade(av("x", { tipo: "capitulo", min: 1 }, { repete: true }), P({ capitulo: 1, feitas: ["x"] })).situacao).toBe("repetivel");
  });
  it("perdível: só vira 'pode ter fechado' quando o jogador já passou do capítulo, e nunca 'perdida de vez'", () => {
    const x = av("x", { tipo: "capitulo", min: 2 }, { capitulo: 2, perdivel: true });
    expect(disponibilidade(x, P({ capitulo: 2 })).situacao).toBe("disponivel");
    expect(disponibilidade(x, P({ capitulo: 3 })).situacao).toBe("talvez_perdida");
    expect(disponibilidade(x, P({ capitulo: 3, feitas: ["x"] })).situacao).toBe("concluida");
    expect(disponibilidade(av("y", { tipo: "capitulo", min: 2 }, { capitulo: 2, perdivel: null }), P({ capitulo: 4 })).situacao).toBe("disponivel");
  });
  it("dois perfis de campanha: o mesmo catálogo, progresso independente", () => {
    const x = av("x", A);
    expect(disponibilidade(x, P({ feitas: ["a"] })).situacao).toBe("disponivel");
    expect(disponibilidade(x, P({ feitas: [] })).situacao).toBe("bloqueada");
  });
  it("dependência circular e dependência para o nada são apontadas", () => {
    expect(validarDependencias([av("a", B), av("b", A)]).some((e) => e.startsWith("dependência circular"))).toBe(true);
    expect(validarDependencias([av("a", { tipo: "atividade", id: "zz", nome: "?" })])).toEqual(["a depende de zz, que não existe no catálogo"]);
    expect(validarDependencias([av("a", { tipo: "desconhecido" }), av("b", A), av("c", { tipo: "todas", de: [A, B] })])).toEqual([]);
    expect(oQueLibera("a", [av("a", { tipo: "desconhecido" }), av("b", A)])).toEqual(["b"]);
  });
});

describe("Corre Fora do Radar: o catálogo sai das fichas", () => {
  it("cada corre é uma ficha publicada, com id único; guia e desmentida não entram", () => {
    expect(cs.length).toBeGreaterThan(25);
    expect(new Set(cs.map((c) => c.id)).size).toBe(cs.length);
    for (const c of cs) { const f = fichas.find((x) => x.id === c.id)!; expect(f, c.id).toBeTruthy(); expect(f.kind).not.toBe("guia"); expect(f.verification_status).not.toBe("desmentido"); expect(ehCorre(f)).toBe(true); }
    // Toda a categoria de missões secretas está dentro (menos desmentidas).
    for (const f of fichas.filter((x) => x.category_slug === "missoes-secretas" && x.verification_status !== "desmentido" && x.kind !== "guia")) expect(cs.some((c) => c.id === f.id), f.id).toBe(true);
  });
  it("tipo, prêmio, repetição e perda vêm da ficha; o que ela não diz fica nulo", () => {
    expect(de("gta6-queda-aviao").tipo).toBe("evento"); expect(de("gta6-queda-aviao").localVariavel).toBe(true); expect(de("gta6-queda-aviao").repete).toBe(true);
    expect(de("gta6-richardson").tipo).toBe("roubo"); expect(de("gta6-yasmani-joias").tipo).toBe("missao"); expect(de("gta6-bad-driver-felipe").tipo).toBe("missao");
    expect(de("gta6-bad-driver-felipe").perdivel).toBe(true); expect(de("gta6-bad-driver-felipe").repete).toBe(false);
    expect(de("gta6-alan").repete).toBeNull(); expect(de("gta6-alan").perdivel).toBeNull();
    expect(de("gta6-policiais-de-capri").premios).toContain("arma");
    for (const c of cs) if (c.valor !== null) expect(c.premios).toContain("dinheiro");
  });
  it("evento aleatório nunca vira ponto exato", () => { for (const c of cs.filter((x) => x.tipo === "evento")) expect(c.localVariavel).toBe(true); });
  it("requisito: capítulo e personagem viram regra; dúvida da própria ficha vira 'confira'", () => {
    expect(lerPersonagem("Jason")).toEqual({ tipo: "personagem", quem: ["jason"] });
    expect(lerPersonagem("Jason e Lucia")).toEqual({ tipo: "personagem", quem: ["jason", "lucia"], juntos: true });
    expect(lerPersonagem("Jason ou Lucia, segundo uma fonte")?.tipo).toBe("confira");
    expect(lerPersonagem("Jason, sozinho (uma fonte)")?.tipo).toBe("confira");
    expect(lerPersonagem("n/a")).toBeNull(); expect(lerPersonagem(null)).toBeNull();
    expect(requisitoDaFicha({ id: "x", chapter: 0, progress_required: null, character_req: null, requirements: null, conditions: null })).toEqual({ tipo: "desconhecido" });
    expect(requisitoDaFicha({ id: "x", chapter: 1, progress_required: "A partir do Capítulo 1", character_req: null, requirements: null, conditions: null })).toEqual({ tipo: "capitulo", min: 1 });
    expect(disponibilidade(de("gta6-alan"), P({ capitulo: 1, personagem: "lucia" })).pendentes).toEqual(["Com Jason"]);
    expect(disponibilidade(de("gta6-alan"), P({ capitulo: 1, personagem: "jason" })).situacao).toBe("sob_condicao"); // retrato de 11/12: "depois da missão Down to Earth", que só o jogador confere
    expect(disponibilidade(de("gta6-arpao"), P({ capitulo: 1 })).situacao).toBe("sob_condicao"); // horário do jogo: só o jogador confere
    expect(disponibilidade(de("gta6-doca-leonida"), P({ capitulo: 5 })).situacao).toBe("desconhecida");
  });
  it("dependências reais: cada uma tem a prova na ficha, o grafo não tem círculo e o roubo espera o Yasmani", () => {
    for (const d of DEPENDENCIAS) { expect(fichas.find((f) => f.id === d.ficha)?.progress_required ?? "", d.ficha).toContain(d.prova); expect(cs.some((c) => c.id === d.exige), d.exige).toBe(true); }
    expect(validarDependencias(cs)).toEqual([]);
    const r = de("gta6-richardson");
    expect(disponibilidade(r, P({ capitulo: 3 })).pendentes).toEqual([`Depois de: ${de("gta6-yasmani-joias").titulo}`]);
    expect(disponibilidade(r, P({ capitulo: 3, feitas: ["gta6-yasmani-joias"] })).situacao).toBe("disponivel");
    expect(vizinhanca(r, cs).exige.map((c) => c.id)).toEqual(["gta6-yasmani-joias"]);
    expect(vizinhanca(de("gta6-yasmani-joias"), cs).libera.map((c) => c.id).sort()).toEqual(DEPENDENCIAS.map((d) => d.ficha).sort());
  });
  it("mesma identidade das outras ferramentas: cofre, achado e missão são a mesma ficha, e nada soma duas vezes", () => {
    const achados = montarAchados(fichas), locais = montarLocais(fichas);
    const y = de("gta6-yasmani-joias");
    expect(y.temCodigo).toBe(locais.some((l) => l.id === y.id && l.itens.some((i) => i.codigo)));
    for (const c of cs.filter((x) => x.ehAchado)) { const a = achados.find((x) => x.id === c.id)!; expect(a, c.id).toBeTruthy(); expect(a.valor).toBe(c.valor); }
    // Missão concluída aqui chega ao Faro de Grana como "feita fora": o valor sai do pendente uma vez só.
    const comValor = cs.find((c) => c.ehAchado && c.valor !== null)!;
    const antes = somarGarimpo(achados, {}, []), depois = somarGarimpo(achados, {}, [comValor.id]), deNovo = somarGarimpo(achados, { [comValor.id]: { estado: "coletei" } }, [comValor.id]);
    expect(antes.pendente - depois.pendente).toBe(comValor.valor); expect(deNovo.pendente).toBe(depois.pendente); expect(deNovo.coletados).toBe(1);
  });
  it("o texto do requisito não repete o rótulo que a ficha já traz", () => {
    for (const c of cs) expect(JSON.stringify(c.requisito)).not.toMatch(/Leve: Leve:/i);
  });
});

describe("Corre Fora do Radar: busca e filtros", () => {
  const ms = indiceDeCorres(cs);
  const primeiro = (q: string) => buscarCorres(ms, q)?.[0]?.id;
  it("acha por nome, descrição, sem acento, com erro de digitação e em inglês", () => {
    expect(primeiro("cachorro jet ski")).toBe("gta6-cool-dog"); expect(primeiro("cool dog")).toBe("gta6-cool-dog");
    expect(primeiro("policia corrupta capri")).toBe("gta6-policiais-de-capri"); expect(primeiro("capri cops")).toBe("gta6-policiais-de-capri");
    expect(primeiro("yasmanni")).toBe("gta6-yasmani-joias"); expect(primeiro("aviao caindo")).toBe("gta6-queda-aviao"); expect(primeiro("plane crash")).toBe("gta6-queda-aviao");
    expect(buscarCorres(ms, "missao que da arma")!.slice(0, 3).every((r) => de(r.id).premios.includes("arma"))).toBe(true);
  });
  it("'missões secretas' sozinho mostra o catálogo; o que não existe devolve lista vazia, sem inventar", () => {
    expect(buscarCorres(ms, "missões secretas gta 6")).toBeNull(); expect(buscarCorres(ms, "")).toBeNull();
    expect(buscarCorres(ms, "zzzqqq xyzw")).toEqual([]);
  });
  it("todo exemplo mostrado embaixo do campo devolve resultado", () => { for (const q of EXEMPLOS_DE_CORRE) expect((buscarCorres(ms, q) ?? []).length, q).toBeGreaterThan(0); });
  it("filtros combinam, e 'a ficha não diz' não vira 'não'", () => {
    const o = opcoesDeCorre(cs);
    expect(filtrarCorres(cs, { tipo: "evento" }).length).toBe(o.tipos.find(([t]) => t === "evento")![1]);
    expect(filtrarCorres(cs, { repete: "sim" }).length + filtrarCorres(cs, { repete: "nao" }).length).toBeLessThan(cs.length);
    expect(filtrarCorres(cs, { perdivel: true }).every((c) => c.perdivel === true)).toBe(true);
    expect(filtrarCorres(cs, { premio: "arma", tipo: "evento" }).every((c) => c.tipo === "evento" && c.premios.includes("arma"))).toBe(true);
    const p = P({ capitulo: 1, personagem: "jason" });
    expect(filtrarCorres(cs, { situacao: "disponivel" }, (c) => disponibilidade(c, p).situacao).every((c) => disponibilidade(c, p).situacao === "disponivel")).toBe(true);
  });
  it("só vira página o recorte com conteúdo", () => {
    for (const r of regioesComPaginaDeCorres(cs)) expect(r.total).toBeGreaterThanOrEqual(3);
    for (const t of tiposComPagina(cs)) { expect(t.total).toBeGreaterThanOrEqual(3); expect(t.tipo).not.toBe("atividade"); }
    expect(tiposComPagina(cs).some((t) => t.slug === "eventos-aleatorios")).toBe(true);
  });
  it("frase em que só uma palavra de três é parecida com alguma coisa não devolve ruído; erro de digitação numa palavra ainda acha", () => {
    expect(buscarCorres(indiceDeCorres(cs), "disco voador roxo")).toEqual([]);
    expect(buscarCorres(indiceDeCorres(cs), "cachoro")!.map((r) => r.id)).toContain("gta6-cool-dog");
  });
});

describe("Corre Fora do Radar: progresso, recomendação, dicas e falhas", () => {
  it("o registro daqui manda; sem registro vale o que as outras ferramentas sabem", () => {
    const d: Dossie = { a: { estado: "andamento" } };
    expect(estadoDoCorre("a", d, ["a"])).toBe("andamento"); expect(estadoDoCorre("b", d, ["b"])).toBe("concluida"); expect(estadoDoCorre("c", d, [])).toBeNull();
    expect(idsConcluidos(cs, { "gta6-alan": { estado: "concluida" }, "gta6-hyde": { estado: "falhei" } }, ["gta6-arpao"]).sort()).toEqual(["gta6-alan", "gta6-arpao"]);
    const r = resumoDoDossie(cs, { "gta6-alan": { estado: "concluida" }, "gta6-hyde": { estado: "quero" } }, []);
    expect(r.concluidas).toBe(1); expect(r.quero).toBe(1); expect(r.total).toBe(cs.length);
  });
  const pedir = (x: Partial<Parameters<typeof proximoCorre>[1]> = {}) => proximoCorre(cs, { objetivo: "qualquer", progresso: P(), dossie: {}, feitosFora: [], ...x });
  it("próximo corre: separa o que bate, o que depende de condição e o que não tem requisito registrado", () => {
    const r = pedir({ progresso: P({ capitulo: 1, personagem: "jason" }) });
    expect(r.prontas.length).toBeGreaterThan(0); expect(r.sobCondicao.length).toBeGreaterThan(0); expect(r.semRegistro.length).toBeGreaterThan(0);
    for (const s of r.prontas) expect(["disponivel", "repetivel"]).toContain(s.d.situacao);
    for (const s of r.semRegistro) expect(s.corre.requisito.tipo).toBe("desconhecido");
    expect(r.fora.some((f) => f.porque.startsWith("Falta: A partir do capítulo"))).toBe(true);
    expect(r.prontas.length + r.sobCondicao.length + r.semRegistro.length + r.fora.length).toBe(cs.length);
  });
  it("próximo corre: única concluída sai; repetível concluída fica e diz que é repetição", () => {
    const r = pedir({ progresso: P({ capitulo: 1, feitas: ["gta6-cool-dog", "gta6-queda-aviao"] }) });
    expect(r.fora.find((f) => f.corre.id === "gta6-cool-dog")?.porque).toMatch(/uma vez só/);
    expect(r.prontas.find((s) => s.corre.id === "gta6-queda-aviao")?.motivo).toMatch(/dá para repetir/);
  });
  it("próximo corre: objetivo e região filtram, com o porquê de quem ficou de fora", () => {
    const d = pedir({ objetivo: "dinheiro" }); for (const s of [...d.prontas, ...d.sobCondicao, ...d.semRegistro]) expect(s.corre.premios).toContain("dinheiro");
    const p = pedir({ objetivo: "perdiveis" }); for (const s of [...p.prontas, ...p.sobCondicao, ...p.semRegistro]) expect(s.corre.perdivel).toBe(true);
    const v = pedir({ regiao: "vice-city" }); for (const s of [...v.prontas, ...v.sobCondicao, ...v.semRegistro]) expect(s.corre.regiao).toBe("vice-city");
    expect(v.fora.some((f) => f.porque === "Fica em outra região.")).toBe(true);
    // Quem já passou do capítulo de um perdível não recebe "última chance": recebe "confira".
    expect(pedir({ progresso: P({ capitulo: 5 }) }).fora.find((f) => f.corre.id === "gta6-bad-driver-felipe")?.porque).toMatch(/Confira na ficha/);
  });
  it("dicas progressivas: a leve não entrega o lugar; a completa são os passos da ficha", () => {
    const c = de("gta6-cool-dog"), d = dicasDoCorre(c);
    expect(d.leve).toContain(c.regiaoNome!); if (c.onde) expect(d.leve).not.toContain(c.onde);
    expect(d.direcionada[0]).toContain("Onde começa"); expect(d.completa).toEqual(c.passos);
    const semRegiao = cs.find((x) => !x.regiaoNome); if (semRegiao) expect(dicasDoCorre(semRegiao).leve).toContain("não registra a região");
  });
  it("falhei: responde só com a ficha, e diz quando não sabe", () => {
    const f = (id: string, p: Parameters<typeof consultarFalha>[1], prog = P()) => consultarFalha(de(id), p, disponibilidade(de(id), prog));
    expect(f("gta6-queda-aviao", "falhei")[0]).toMatchObject({ origem: "ficha" }); expect(f("gta6-queda-aviao", "falhei")[0].texto).toMatch(/nenhuma fonte dá o prazo/);
    expect(f("gta6-cool-dog", "falhei")[0].texto).toMatch(/única/);
    expect(f("gta6-alan", "falhei")[0]).toMatchObject({ origem: "sem_registro" }); expect(f("gta6-alan", "falhei")[0].texto).toMatch(/em investigação/);
    expect(f("gta6-queda-aviao", "nao_aparece").some((r) => /aleatório/.test(r.texto) && /Nenhuma fonte dá a frequência/.test(r.texto))).toBe(true);
    expect(f("gta6-bad-driver-felipe", "sumiu").some((r) => r.titulo === "Dá para perder de vez?" && r.origem === "ficha")).toBe(true);
    expect(f("gta6-bad-driver-felipe", "sumiu").some((r) => r.titulo === "Erro comum")).toBe(true);
    expect(f("gta6-alan", "nao_inicia", P({ capitulo: 1, personagem: "lucia" })).some((r) => r.texto.includes("Com Jason"))).toBe(true);
    expect(f("gta6-doca-leonida", "nao_inicia").some((r) => r.origem === "sem_registro")).toBe(true);
    // Nada de prazo inventado, de "volta sozinha" afirmado, nem de mandar apagar save.
    for (const c of cs) for (const p of ["falhei", "sumiu", "nao_aparece", "nao_inicia", "recompensa"] as const) for (const r of consultarFalha(c, p, disponibilidade(c, P())))
      expect(r.origem === "sem_registro" || !/apague|reinicie a campanha|\d+ (minutos|horas|dias) (depois|de espera)/i.test(r.texto) || c.erros.includes(r.texto) || r.texto === c.condicoes || r.texto === c.recompensa, `${c.id}: ${r.texto}`).toBe(true);
  });
  it("spoiler: quem entrega a história está marcado, e os textos da página não o citam pelo nome", () => {
    const hist = cs.filter((c: Corre) => c.spoiler === "historia");
    const textos = JSON.stringify([faqDosCorres(cs), panoramaDosCorres(cs).maisPagam.map((c) => c.titulo), panoramaDosCorres(cs).perdiveis.map((c) => c.titulo)]);
    for (const c of hist) expect(textos).not.toContain(c.titulo);
  });
  it("textos: números batem com o catálogo e nenhuma resposta vem vazia", () => {
    const r = resumoDosCorres(cs), p = panoramaDosCorres(cs);
    expect(r.confirmados + r.provaveis + r.emApuracao).toBe(cs.length); expect(p.porTipo.reduce((s, t) => s + t.total, 0)).toBe(cs.length);
    expect(p.repetem + p.unicos + p.repeticaoDesconhecida).toBe(cs.length);
    for (const f of faqDosCorres(cs)) { expect(f.a.length).toBeGreaterThan(40); expect(f.a).not.toMatch(/undefined|NaN/); }
  });
});
