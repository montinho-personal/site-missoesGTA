import { describe, expect, it } from "vitest";
import { classify, normKeyword } from "../src/lib/keyword-rules";
import { buildIndex, expandQuery, runSearch, type SearchDoc } from "../src/lib/search";
import { factValue } from "../src/lib/labels";
import { allStickyCopies, stickyCopyFor } from "../src/lib/sticky-copy";
import entries from "../content/seed/entries.json";
import categories from "../content/seed/categories.json";
import regions from "../content/seed/regions.json";

describe("banco de palavras-chave", () => {
  it("agrupa variações de acento, caixa e 'GTA VI'", () => {
    expect(normKeyword("GTA VI Missões Secretas")).toBe(normKeyword("gta 6 missoes secretas"));
    expect(normKeyword("gta6  segredos")).toBe("gta 6 segredos");
  });
  it("classifica cluster, intenção e URL planejada", () => {
    expect(classify("gta 6 missões secretas")).toMatchObject({ cluster: "exploracao-e-segredos", subcluster: "missoes-secretas", planned_url: "/gta-6/missoes-secretas/", game: "gta-6" });
    expect(classify("gta 6 como ganhar dinheiro")).toMatchObject({ cluster: "dinheiro-e-recompensas", intent_primary: "como-fazer" });
    expect(classify("gta 6 mapa interativo").cluster).toBe("comercial-app");
  });
  it("separa pesquisas de outros jogos para uso futuro, sem URL planejada", () => {
    expect(classify("armas escondidas gta 5")).toMatchObject({ game: "gta-5", priority: "futura", planned_url: null });
  });
});

describe("busca", () => {
  const docs: SearchDoc[] = (entries as { id: string; title: string; direct_answer: string; tags: string[]; category_id: string }[]).map((e) => ({
    id: e.id, url: `/x/${e.id}/`, title: e.title, answer: e.direct_answer, kind: "descoberta", cat: e.category_id, catName: categories.find((c) => c.id === e.category_id)!.name,
    icon: "x", region: null, regionName: null, status: "provavel", spoiler: "nenhum", rewardType: null, character: null, updated: "", tags: e.tags, text: "",
  }));
  const ms = buildIndex(docs);
  const top = (qy: string) => runSearch(ms, qy)[0]?.title ?? "";
  it("tolera erro de digitação", () => expect(top("bigfot")).toMatch(/Pé Grande|Skunk/i));
  it("ignora acentos", () => expect(top("papagaio dinheiro")).toMatch(/papagaio/i));
  it("reconhece sinônimos", () => {
    expect(expandQuery("grana")).toContain("dinheiro");
    expect(runSearch(ms, "grana").length).toBeGreaterThan(0);
    expect(top("pé grande")).toMatch(/Pé.Grande/i);
  });
  it("não inventa resultado", () => expect(runSearch(ms, "xyzqwk")).toHaveLength(0));
});

describe("integridade editorial do conteúdo-semente", () => {
  const es = entries as Record<string, unknown>[];
  it("os selos seguem a régua do aplicativo: fontes mínimas por nível", () => {
    for (const e of es) {
      const n = (e.sources as unknown[]).length;
      if (e.verification_status === "testado") expect(e.evidence_type, String(e.id)).toBe("teste_direto");
      if (e.verification_status === "confirmado") expect(n, String(e.id)).toBeGreaterThanOrEqual(3);
      if (e.verification_status === "provavel") expect(n, String(e.id)).toBeGreaterThanOrEqual(1);
    }
  });
  it("todo registro publicado tem resposta rápida e fonte com URL", () => {
    for (const e of es.filter((x) => x.workflow_status === "publicado")) {
      expect(String(e.direct_answer).length, String(e.id)).toBeGreaterThan(20);
      const src = e.sources as { url: string }[];
      expect(src.length, String(e.id)).toBeGreaterThan(0);
      for (const s of src) expect(s.url).toMatch(/^https?:\/\//);
    }
  });
  it("referências internas existem e slugs não colidem", () => {
    const ids = new Set(es.map((e) => e.id)), seen = new Set<string>();
    for (const e of es) {
      expect(categories.some((c) => c.id === e.category_id)).toBe(true);
      if (e.region_id) expect(regions.some((r: { id: string }) => r.id === e.region_id)).toBe(true);
      for (const r of e.related as string[]) expect(ids.has(r)).toBe(true);
      const k = `${e.category_id}/${e.slug}`; expect(seen.has(k)).toBe(false); seen.add(k);
    }
  });
  it("títulos e descrições SEO dentro do limite e únicos", () => {
    const titles = es.map((e) => e.seo_title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const e of es) { expect(String(e.seo_title).length, String(e.id)).toBeLessThanOrEqual(65); expect(String(e.seo_description).length, String(e.id)).toBeLessThanOrEqual(165); }
  });
});

describe("campos vazios nunca viram invenção", () => {
  it("distingue desconhecido de não aplicável", () => {
    expect(factValue(null)).toEqual({ text: "Ainda não confirmado", known: false });
    expect(factValue("n/a")).toEqual({ text: "Não se aplica", known: true });
  });
});

describe("barra fixa do aplicativo", () => {
  it("escolhe o texto pelo tipo de página", () => {
    expect(stickyCopyFor("/")?.context).toBe("home");
    expect(stickyCopyFor("/gta-6/dinheiro/")?.context).toBe("cat_dinheiro");
    expect(stickyCopyFor("/gta-6/dinheiro/papagaio/")?.context).toBe("ficha_dinheiro");
    expect(stickyCopyFor("/gta-6/mapa/vice-city/")?.context).toBe("regiao");
    expect(stickyCopyFor("/gta-6/segredos/")?.context).toBe("segredos");
  });
  it("não aparece na página do aplicativo, na compra, em formulários e textos legais", () => {
    for (const p of ["/app/", "/app/acesso/", "/admin/", "/privacidade/", "/termos/", "/contato/", "/enviar-descoberta/", "/busca/"]) expect(stickyCopyFor(p), p).toBeNull();
  });
  it("todo texto cabe na barra do celular e não usa urgência falsa", () => {
    for (const c of allStickyCopies()) {
      expect(c.title.length, c.title).toBeLessThanOrEqual(40);
      expect(c.line.length, c.line).toBeLessThanOrEqual(78);
      expect(`${c.title} ${c.line}`).not.toMatch(/últim|só hoje|agora ou nunca|corra|promoç|grátis/i);
    }
  });
});

// ---------- Buscador de códigos de cofres ----------
import radar from "../content/seed/radar-entries.json";
import regioesSeed from "../content/seed/regions.json";
import { buscarCofres, cofresSemCodigo, contarCodigos, extrairCodigos, falaDeCofre, indiceDeCofres, limparTermo, montarLocais, regioesComPagina, semSecaoDeCodigos, tipoDaTrava, type FichaBase } from "../src/lib/cofres";
import { EXEMPLOS_DE_BUSCA, faqDosCofres } from "../src/lib/cofres-texto";
import { ferramentas, prateleiras, ferramentasDaCategoria } from "../src/lib/ferramentas";

describe("buscador de códigos de cofres", () => {
  type Seed = Record<string, unknown> & { id: string; region_id: string | null; category_id: string; slug: string };
  const fichas = ([...entries, ...radar] as unknown as Seed[]).map((e) => {
    const r = (regioesSeed as { id: string; slug: string; name: string }[]).find((x) => x.id === e.region_id);
    return { ...e, region_slug: r?.slug ?? null, region_name: r?.name ?? null, game_slug: "gta-6", category_slug: e.category_id.replace("gta6-", "") } as unknown as FichaBase;
  });
  const locais = montarLocais(fichas);
  const ms = indiceDeCofres(locais);
  const achar = (q: string) => (buscarCofres(ms, q) ?? []).map((id) => locais.find((l) => l.id === id)!.id);

  it("lê os códigos da seção da ficha, sem inventar nenhum", () => {
    expect(extrairCodigos("## Códigos\n\n- **0072**: Cofre do laboratório\n- **CLEAVES**: Computador do quarto\n\nOs códigos valem o que vale o selo desta ficha: confira.\n\n## Bom saber\n\n- x")).toEqual([{ codigo: "0072", abre: "Cofre do laboratório" }, { codigo: "CLEAVES", abre: "Computador do quarto" }]);
    expect(extrairCodigos("## Bom saber\n\n- o código 1234 aparece no texto")).toEqual([]);
    expect(semSecaoDeCodigos("## Códigos\n\n- **0072**: Cofre\n\nOs códigos valem o que vale o selo desta ficha: confira.\n\n## Bom saber\n\n- x")).toBe("## Bom saber\n\n- x");
    // Todo código mostrado existe, letra por letra, no texto da ficha de origem.
    for (const l of locais) for (const i of l.itens) if (i.codigo) expect(String((fichas.find((f) => f.id === l.id) as FichaBase).body_md)).toContain(`**${i.codigo}**`);
    expect(contarCodigos(locais)).toBeGreaterThanOrEqual(40);
  });
  it("classifica o que o código abre", () => {
    expect(tipoDaTrava("Cofre do escritório")).toBe("cofre");
    expect(tipoDaTrava("Teclado da garagem do esconderijo")).toBe("garagem");
    expect(tipoDaTrava("Teclado da porta verde atrás do balcão (não é do cofre)")).toBe("porta");
    expect(tipoDaTrava("Computador do quarto")).toBe("computador");
  });
  it("cofre sem código só entra quando a ficha diz como ele abre", () => {
    expect(cofresSemCodigo(["Arrombe o cofre pequeno: não tem código.", "Entre pela porta de cofre da boate.", "O lança-foguetes fica ao lado dos cofres."])).toEqual(["Arrombe o cofre pequeno: não tem código."]);
    const sem = locais.filter((l) => l.itens.every((i) => !i.codigo));
    expect(sem.length).toBeGreaterThan(5);
    expect(locais.some((l) => l.id === "gta6-vault")).toBe(false);
  });
  it("acha por descrição, sem acento, com erro de digitação, em inglês e pelo próprio código", () => {
    expect(achar("cabana do lago")).toContain("gta6-quatro-cavaleiros");
    expect(achar("boliche")[0]).toBe("gta6-kingpin");
    expect(achar("ferro velho")).toContain("gta6-m7-junkyard");
    expect(achar("garagem rosa")[0]).toBe("gta6-growler-vanessa");
    // Termos da pesquisa SerpApi de 06/12/2026: como o jogador busca no Google.
    expect(achar("boliche kingpin")[0]).toBe("gta6-kingpin");
    expect(achar("estaleiro")).toContain("gta6-brooks");
    expect(achar("boatyard")).toContain("gta6-brooks");
    expect(achar("casa guardia")[0]).toBe("gta6-casa-guardia");
    expect(achar("caranguejo")[0]).toBe("gta6-caranguejo");
    expect(achar("carangejo")[0]).toBe("gta6-caranguejo"); // erro de digitação
    expect(achar("carangejo do pantano")[0]).toBe("gta6-caranguejo"); // bate com as duas palavras; o carro do pântano, só com uma
    expect(achar("estaleiro port gellhorn")).toContain("gta6-brooks");
    expect(achar("safe code motel")).toContain("gta6-cascara");
    expect(achar("senha do bunker")).toContain("gta6-russo");
    expect(achar("6769")).toEqual(["gta6-sunrise"]);
    expect(achar("joalheria")).toContain("gta6-richardson");
    expect(achar("cofre da sala do tenente")[0]).toBe("gta6-cascara");
    expect(achar("lieutenant room safe")[0]).toBe("gta6-cascara");
    expect(achar("pelican valley outpost")[0]).toBe("gta6-caranguejo");
    expect(achar("loja de penhores avery")[0]).toBe("gta6-avery-pawn");
    expect(achar("avery pawn safe code")[0]).toBe("gta6-avery-pawn");
  });
  it("palavra que só existe pelos sinônimos não põe parecidas na frente (boliche x police)", () => {
    // Sem a única ficha que escreve "boliche", a palavra fala só por "bowling": a delegacia (police, parecida com "boliche") não pode vir na frente.
    const semBoliche = locais.filter((l) => l.id !== "gta6-avery-pawn");
    const m = indiceDeCofres(semBoliche);
    expect((buscarCofres(m, "boliche") ?? [])[0]).toBe("gta6-kingpin");
  });
  it("busca sem resultado devolve lista vazia, e busca vazia devolve tudo", () => {
    expect(buscarCofres(ms, "xyzqwk")).toEqual([]);
    expect(buscarCofres(ms, "  ")).toBeNull();
    expect(buscarCofres(ms, "do gta 6")).toBeNull();
  });
  it("os exemplos mostrados na tela sempre acham alguma coisa", () => {
    for (const ex of EXEMPLOS_DE_BUSCA) expect(achar(ex).length, ex).toBeGreaterThan(0);
  });
  it("página de região só para região com conteúdo, e nunca vazia", () => {
    const rs = regioesComPagina(locais);
    expect(rs.length).toBeGreaterThan(0);
    for (const r of rs) expect(r.locais).toBeGreaterThanOrEqual(3);
  });
  it("o termo medido não leva e-mail nem número longo", () => {
    expect(limparTermo("Cofre do João joao@x.com 11999998888")).toBe("cofre do joao");
  });
  it("convida para a ferramenta só a ficha que fala de cofre", () => {
    expect(falaDeCofre({ title: "x", direct_answer: "", body_md: "Arrombe o cofre.", steps: [], tags: [] })).toBe(true);
    expect(falaDeCofre({ title: "Skunk Ape", direct_answer: "No pântano.", body_md: "", steps: ["Vá à noite."], tags: [] })).toBe(false);
  });
  it("o FAQ usa os números do arquivo", () => {
    expect(faqDosCofres(locais)[0].a).toContain(`${contarCodigos(locais)} códigos`);
  });
  it("catálogo: sem prateleira vazia, ids únicos e convite por categoria", () => {
    expect(new Set(ferramentas.map((f) => f.id)).size).toBe(ferramentas.length);
    for (const p of prateleiras()) expect(p.itens.length).toBeGreaterThan(0);
    expect(ferramentasDaCategoria("dinheiro").map((f) => f.id)).toEqual(["cofres", "dinheiro"]);
    expect(ferramentasDaCategoria("easter-eggs")).toEqual([]);
  });
});
