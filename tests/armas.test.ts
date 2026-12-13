import { describe, expect, it } from "vitest";
import {
  buscarArmas, doCapitulo, filtrarArsenal, indiceDoArsenal, lerArsenal, montarArsenal, opcoesDoArsenal, regioesComPaginaDeArmas, situacaoDaArma, somarArsenal,
  tiposComPagina, tiposDeArma, type FichaDeArma,
} from "../src/lib/armas";
import { EXEMPLOS_DE_ARMA, faqDoArsenal, panoramaDoArsenal, resumoDoArsenal } from "../src/lib/armas-texto";
import { PROGRESSO_VAZIO } from "../src/lib/disponibilidade";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import regions from "../content/seed/regions.json";

type Bruta = FichaDeArma & { category_id: string; region_id: string | null; workflow_status: string };
const regs = regions as unknown as { id: string; slug: string; name: string }[];
const fichas = ([...entries, ...radar] as unknown as Bruta[]).filter((e) => e.workflow_status === "publicado").map((e) => { const r = regs.find((x) => x.id === e.region_id); return { ...e, region_slug: r?.slug ?? null, region_name: r?.name ?? null, game_slug: "gta-6", category_slug: e.category_id.replace("gta6-", "") }; });
const as = montarArsenal(fichas);
const ids = as.map((a) => a.id);
const tags = new Map(fichas.map((f) => [f.id, f.tags]));
const ms = indiceDoArsenal(as, tags);
const achar = (q: string) => buscarArmas(ms, q)?.map((x) => x.id) ?? null;

describe("Arsenal Escondido: o catálogo sai das fichas, sem nada inventado", () => {
  it("cada arma é uma ficha publicada, com id único; guia e ficha desmentida não entram", () => {
    expect(as.length).toBeGreaterThan(40);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of as) { const f = fichas.find((x) => x.id === a.id)!; expect(f.kind).not.toBe("guia"); expect(f.verification_status).not.toBe("desmentido"); expect(a.recompensa).toBe(f.reward); }
    expect(ids).not.toContain("gta6-watson-safehouse"); // desmentida
  });
  it("todas as fichas de arma da categoria entram", () => {
    for (const f of fichas.filter((x) => x.category_slug === "armas-e-itens" && x.reward_type === "arma" && x.verification_status !== "desmentido")) expect(ids, f.id).toContain(f.id);
  });
  it("relógio ou carta sozinhos não entram (já estão no Faro de Grana)", () => {
    for (const id of ["gta6-carta-vanessa-dourada", "gta6-cartas-jack-of-hearts", "gta6-relogio-argonaut-catalan"]) expect(ids, id).not.toContain(id);
  });
  it("o tipo só existe quando a recompensa sustenta", () => {
    const palavra: Record<string, RegExp> = { pistola: /pistola|rev[óo]lver/i, submetralhadora: /submetralhadora|smg/i, fuzil: /fuzil|fuzis|carabina/i, rifle: /rifle/i, escopeta: /escopeta/i, explosivo: /lan[çc]a-|granada/i, branca: /faca|taco/i };
    for (const a of as) for (const t of a.tipos) if (t !== "outra") expect(a.recompensa, `${a.id}: ${t}`).toMatch(palavra[t]);
    for (const a of as) { if (a.unica) expect(a.recompensa).toMatch(/[úu]nic/i); if (a.silenciada) expect(a.recompensa).toMatch(/silenci|supressor/i); if (a.dourada) expect(a.recompensa).toMatch(/dourad/i); }
    expect(tiposDeArma({ reward: "Escopeta única Unpacked Comshot 12", reward_type: "arma", tags: [] })).toEqual(["escopeta"]);
    expect(tiposDeArma({ reward: "Cofre com uns US$ 3.000 e a KZ-59 dourada", reward_type: "dinheiro", tags: ["arma"] })).toEqual(["outra"]);
    expect(tiposDeArma({ reward: "Arpão Bullhead", reward_type: "arma", tags: [] })).toEqual(["outra"]);
    expect(tiposDeArma({ reward: "Cofre e US$ 2.000", reward_type: "dinheiro", tags: [] })).toEqual([]);
  });
  it("perdível só quando a ficha diz sim; o que a ficha não diz fica null", () => {
    const donnie = as.find((a) => a.id === "gta6-donnie-revolver")!;
    expect(donnie.perdivel).toBe(true);
    expect(as.find((a) => a.id === "gta6-comshot")!.perdivel).toBeNull();
    expect(as.find((a) => a.id === "gta6-comshot")!.unica).toBe(true);
    expect(as.find((a) => a.id === "gta6-hamlet-storage")!.unica).toBeNull();
    expect(as[0].perdivel).toBe(true); // perdível vem primeiro: é o que some
  });
  it("marca a dúvida que a própria ficha registra", () => {
    expect(as.find((a) => a.id === "gta6-saber")?.parteIncerta).toBe(true); // "uma fonte fala em US$ 7 mil a 12 mil"
    expect(as.find((a) => a.id === "gta6-farm-fix")!.parteIncerta).toBe(false); // o retrato de 13/12 tirou o "provavelmente"
    expect(as.find((a) => a.id === "gta6-faca-amaldicoada")!.parteIncerta).toBe(false); // "Nenhuma fonte cita dinheiro" não é dúvida sobre a arma
    expect(as.find((a) => a.id === "gta6-comshot")!.parteIncerta).toBe(false);
  });
  it("liga com cofres, dinheiro e carros pelo mesmo id", () => {
    const sunrise = as.find((a) => a.id === "gta6-sunrise")!;
    expect(sunrise.temDinheiro).toBe(true);
    expect(as.find((a) => a.id === "gta6-hog-stars")!.temDinheiro).toBe(true);
    expect(as.find((a) => a.id === "gta6-russo")!.veiculos).toContain("hauners-ridgway");
    expect(as.find((a) => a.id === "gta6-dino-golf")!.temDinheiro).toBe(false);
  });
});

describe("Arsenal Escondido: busca", () => {
  it("todo exemplo mostrado embaixo do campo devolve resultado", () => { for (const q of EXEMPLOS_DE_ARMA) expect(achar(q)!.length, q).toBeGreaterThan(0); });
  it("acha sem acento, em inglês e pelo apelido", () => {
    expect(achar("revolver")).toContain("gta6-donnie-revolver");
    expect(achar("shotgun")).toContain("gta6-comshot");
    expect(achar("knife")).toContain("gta6-faca-tubarao");
    expect(achar("taco de beisebol")).toContain("gta6-dino-golf");
    expect(achar("lendaria")?.length).toBeGreaterThan(5);
    expect(achar("bazuca")).toContain("gta6-conspiracionista");
  });
  it("'armas secretas' é o arsenal inteiro, não um filtro", () => { expect(achar("armas secretas")).toBeNull(); expect(achar("")).toBeNull(); });
  it("o silenciador acha a pistola silenciada", () => { expect(achar("pistola com silenciador")!.slice(0, 5)).toContain("gta6-permit-nipper"); });
});

describe("Arsenal Escondido: filtros, recortes e progresso", () => {
  it("filtros não leem 'não diz' como 'não'", () => {
    expect(filtrarArsenal(as, { perdivel: true }).every((a) => a.perdivel === true)).toBe(true);
    expect(filtrarArsenal(as, { silenciada: true }).length).toBe(opcoesDoArsenal(as).silenciadas);
    const ate1 = filtrarArsenal(as, { capitulo: 1 });
    expect(ate1.every((a) => a.capitulo <= 1)).toBe(true);
    expect(ate1.some((a) => a.capitulo === 0)).toBe(true); // capítulo não registrado continua, com aviso na tela
  });
  it("recortes só com pelo menos três", () => {
    for (const r of regioesComPaginaDeArmas(as)) expect(r.total).toBeGreaterThanOrEqual(3);
    const tipos = tiposComPagina(as);
    expect(tipos.map((t) => t.slug)).toContain("pistolas");
    expect(tipos.some((t) => t.tipo === "outra")).toBe(false);
    expect(doCapitulo(as, 1).length).toBeGreaterThanOrEqual(3);
  });
  it("situação passa pelo motor de disponibilidade", () => {
    const cap2 = as.find((a) => a.capitulo === 2)!;
    expect(situacaoDaArma(cap2, { ...PROGRESSO_VAZIO, capitulo: 1 }).situacao).toBe("bloqueada");
    expect(situacaoDaArma(cap2, { ...PROGRESSO_VAZIO, capitulo: 3 }).situacao).not.toBe("bloqueada");
    expect(situacaoDaArma(cap2, PROGRESSO_VAZIO, [cap2.id]).situacao).toMatch(/concluida|repetivel/);
  });
  it("a conta do arsenal conta cada id uma vez e separa o perdível", () => {
    const donnie = "gta6-donnie-revolver";
    const s0 = somarArsenal(as, {});
    expect(s0.pegas).toBe(0); expect(s0.faltam).toBe(as.length); expect(s0.perdiveisFaltando).toBe(as.filter((a) => a.perdivel === true).length);
    const s1 = somarArsenal([...as, as[0]], { [donnie]: "peguei", "gta6-comshot": "quero" }, 1);
    expect(s1.total).toBe(as.length); expect(s1.pegas).toBe(1); expect(s1.quero).toBe(1); expect(s1.perdiveisFaltando).toBe(s0.perdiveisFaltando - 1);
    expect(s1.abremDepois).toBe(as.filter((a) => a.capitulo > 1).length);
  });
  it("lê o registro do aparelho sem quebrar", () => {
    expect(lerArsenal(null)).toEqual({});
    expect(lerArsenal("lixo")).toEqual({});
    expect(lerArsenal("[1,2]")).toEqual({});
    expect(lerArsenal(JSON.stringify({ a: "peguei", b: "outra-coisa", c: "quero" }))).toEqual({ a: "peguei", c: "quero" });
  });
});

describe("Arsenal Escondido: textos", () => {
  it("resumo, panorama e perguntas saem do arquivo, sem NaN nem número inventado", () => {
    const r = resumoDoArsenal(as), p = panoramaDoArsenal(as), faq = faqDoArsenal(as);
    expect(r.total).toBe(as.length);
    expect(p.porTipo.reduce((s, t) => s + t.total, 0)).toBeGreaterThanOrEqual(as.length);
    for (const x of faq) { expect(x.a).not.toMatch(/NaN|undefined|Infinity/); expect(x.q.length).toBeGreaterThan(10); }
    expect(faq.find((x) => /melhor arma/.test(x.q))!.a).toMatch(/não tem dano/);
    expect(p.perdiveis.every((a) => a.spoiler !== "historia")).toBe(true);
  });
});
