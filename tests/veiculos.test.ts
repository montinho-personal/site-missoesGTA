import { describe, expect, it } from "vitest";
import { catalogoDeVeiculos } from "../src/lib/veiculos-catalogo";
import { rastreadoresDoTexto, rotuloDoRastreador, linkDoComparador, objetivoDoVeiculo, identificar, buscarVeiculos, corNome, estiloNome, filtrar, gruposComPagina, indiceDeVeiculos, montarVeiculos, opcoes, planejarCacada, progressoDaColecao, raridadeDe, regioesComPaginaDeVeiculos, type FichaDeVeiculo } from "../src/lib/veiculos";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import regions from "../content/seed/regions.json";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
type Bruta = FichaDeVeiculo & { category_id: string; region_id: string | null; summary: string; reward: string | null; steps: string[] };
const regs = regions as unknown as { id: string; slug: string; name: string }[];
const fichas = ([...entries, ...radar] as unknown as Bruta[]).map((e) => { const r = regs.find((x) => x.id === e.region_id); return { ...e, region_slug: r?.slug ?? null, region_name: r?.name ?? null, game_slug: "gta-6", category_slug: e.category_id.replace("gta6-", "") }; });
const texto = (f: Bruta) => norm([f.title, f.reward, f.summary, f.direct_answer, f.body_md, f.location_text, ...(f.steps ?? []), ...(f.tags ?? [])].join(" "));
const vs = montarVeiculos(fichas);
const ms = indiceDeVeiculos(vs);
const primeiro = (q: string) => buscarVeiculos(ms, q)?.[0]?.id;

describe("catálogo automotivo: nada inventado", () => {
  it("ids únicos e toda ficha existe", () => {
    expect(new Set(catalogoDeVeiculos.map((v) => v.id)).size).toBe(catalogoDeVeiculos.length);
    for (const v of catalogoDeVeiculos) expect(fichas.some((f) => f.id === v.ficha), v.id).toBe(true);
    expect(vs.length).toBe(catalogoDeVeiculos.length);
  });
  it("fabricante, estilo, cor, único e valores aparecem no texto da ficha", () => {
    const palavraDoEstilo: Record<string, RegExp> = { supercarro: /supercarro|hipercarro/, esportivo: /esportivo/, muscle: /muscle/, suv: /\bsuv\b/, picape: /picape/, sedan: /seda/, conversivel: /conversivel/, perua: /perua/ };
    const palavraDaCor: Record<string, RegExp> = { rosa: /rosa/, roxo: /rox[oa]/, dourado: /dourad/, preto: /pret[oa]/, verde: /verde/, vermelho: /vermelh/, azul: /azul/, amarelo: /amarel/ };
    for (const v of catalogoDeVeiculos) {
      const t = texto(fichas.find((f) => f.id === v.ficha)!);
      if (v.fabricante) expect(t, `${v.id}: fabricante`).toContain(norm(v.fabricante));
      if (!v.semNome) for (const p of norm(v.nome).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !["drift", "pedido", "moses", "pintura", "anime", "andrew", "node", "vanessa", "rosa", "tommy", "moto"].includes(w))) expect(t, `${v.id}: nome "${p}"`).toContain(p);
      if (v.estilo) expect(t, `${v.id}: estilo`).toMatch(palavraDoEstilo[v.estilo]);
      for (const c of v.cores) expect(t, `${v.id}: cor ${c}`).toMatch(palavraDaCor[c]);
      if (v.unico) expect(t, `${v.id}: único`).toMatch(/unic/);
      for (const x of [v.registro, v.venda]) if (x) for (const n of [x.min, x.max]) expect(t.replace(/\./g, ""), `${v.id}: valor ${n}`).toContain(String(n));
    }
  });
  it("desconhecido fica nulo, nunca zero nem 'não'", () => {
    const semVenda = vs.filter((v) => v.venda === null);
    expect(semVenda.length).toBeGreaterThan(20);
    for (const v of vs) { for (const x of [v.registro, v.venda]) if (x) expect(x.min).toBeGreaterThan(0); expect([true, null]).toContain(v.unico); }
    expect(vs.filter((v) => v.rastreador === null).length).toBeGreaterThan(10);
  });
  it("raridade editorial sai de regra fixa, sem olhar o preço", () => {
    const base = catalogoDeVeiculos.find((v) => v.id === "truffade-thrax-andrew-node")!;
    expect(raridadeDe(base)).toBe("exclusivo");
    expect(raridadeDe({ ...base, unico: null })).toBe("especial");
    expect(raridadeDe({ ...base, unico: null, versaoDe: null, marcas: [] })).toBe("fixo");
    expect(raridadeDe({ ...base, incerto: true })).toBe("incerto");
    expect(raridadeDe(catalogoDeVeiculos.find((v) => v.id === "seda-dourado-sound4sound")!)).toBe("fixo"); // vale US$ 22.150 e nem por isso é "exclusivo"
  });
  it("uma ficha pode ter mais de um veículo, e o mesmo modelo não se duplica por cor", () => {
    expect(vs.filter((v) => v.ficha === "gta6-conteineres").map((v) => v.id).sort()).toEqual(["caliente-picador", "royal-sanchez"]);
    expect(vs.find((v) => v.id === "pfister-growler-rosa")!.versaoDe).toBe("Pfister Growler");
  });
  it("aparição: horário, missão e lugar fixo vêm da ficha", () => {
    expect(vs.find((v) => v.id === "bravado-banshee")!.aparicao).toBe("horario");
    expect(vs.find((v) => v.id === "declasse-impaler-80")!.aparicao).toBe("missao");
    expect(vs.find((v) => v.id === "turbo-ruiner")!.aparicao).toBe("fixo");
    expect(vs.find((v) => v.id === "pfister-growler-rosa")!.perdivel).toBe(true);
    expect(vs.find((v) => v.id === "pfister-toros" as string)).toBeUndefined();
  });
});

describe("busca de veículos", () => {
  it("nome exato, parcial, sem acento e com erro de digitação", () => {
    expect(primeiro("Pegassi Infernus")).toBe("pegassi-infernus-1996");
    expect(primeiro("infern")).toBe("pegassi-infernus-1996");
    expect(primeiro("windsor dourado")).toBe("seda-dourado-sound4sound");
    expect(primeiro("infernuz")).toBe("pegassi-infernus-1996");
    expect(primeiro("banshe")).toBe("bravado-banshee");
  });
  it("apelido, inglês e aparência", () => {
    expect(primeiro("porsche rosa")).toBe("pfister-growler-rosa");
    expect(primeiro("carro parecido com Porsche")).toBe("pfister-growler-rosa");
    expect(primeiro("lamborghini")).toBe("pegassi-gold-rush-tempesta");
    expect(primeiro("charger do toretto")).toBe("bravado-driveshaft-gauntlet");
    expect(primeiro("ecto-1")).toBe("declasse-ghosts-exposed-parkland");
    expect(buscarVeiculos(ms, "gold car")!.map((r) => r.id)).toContain("pegassi-lustrous-toros");
    expect(buscarVeiculos(ms, "supercarro roxo")![0].id).toBe("supercarro-roxo-chatfield");
    expect(buscarVeiculos(ms, "moto")!.slice(0, 4).every((r) => vs.find((v) => v.id === r.id)!.tipo === "moto")).toBe(true);
    expect(buscarVeiculos(ms, "esportivo rosa que fica perto de um prédio")!.some((r) => r.id === "pfister-growler-rosa")).toBe(true);
  });
  it("explica o que casou, e não inventa resultado", () => {
    expect(buscarVeiculos(ms, "supercarro roxo")![0].casou.sort()).toEqual(["roxo", "supercarro"]);
    expect(buscarVeiculos(ms, "")).toBeNull();
    expect(buscarVeiculos(ms, "zzzqqq xyzw")).toEqual([]);
  });
});

describe("filtros, grupos, coleção e caçada", () => {
  it("só existem opções com veículo, e grupo pequeno não ganha página", () => {
    const o = opcoes(vs);
    for (const [k, n] of [...o.tipos, ...o.estilos, ...o.cores, ...o.raridades]) { expect(n, k).toBeGreaterThan(0); }
    for (const [e] of o.estilos) expect(estiloNome[e]).toBeTruthy();
    for (const [c] of o.cores) expect(corNome[c]).toBeTruthy();
    for (const g of gruposComPagina(vs)) expect(g.total).toBeGreaterThanOrEqual(3);
    for (const r of regioesComPaginaDeVeiculos(vs)) expect(r.total).toBeGreaterThanOrEqual(3);
    expect(filtrar(vs, { comVenda: true }).every((v) => v.venda)).toBe(true);
    expect(filtrar(vs, { cor: "dourado", estilo: "supercarro" }).map((v) => v.id)).toEqual(["pegassi-gold-rush-tempesta"]);
  });
  it("coleção: 'quero' não conta como achado; guardado, vendido e perdido contam", () => {
    const p = progressoDaColecao(vs, { "turbo-ruiner": "quero", "bravado-banshee": "encontrado", "royal-sanchez": "guardado", "piccia-furia": "vendido" });
    expect(p).toMatchObject({ total: vs.length, achados: 3, quero: 1, guardados: 1 });
    expect(p.porTipo.find((t) => t.nome === "Moto")!.achados).toBe(1);
  });
  it("caçada: tira o incompatível, mantém o incerto com aviso e explica", () => {
    const r = planejarCacada(vs, { regiao: "vice-city", capitulo: 3, objetivo: "raros", soNaoAchados: true, garagem: { "principe-emilios-lectro": "encontrado", "declasse-gin-tulip": "quero" } });
    expect(r.sugestoes.every((s) => s.veiculo.regiao === "vice-city" && s.veiculo.capitulo <= 3)).toBe(true); // Gin Tulip do Janjak: Cap. 3 desde o retrato de 11/12
    expect(r.sugestoes.some((s) => s.veiculo.id === "principe-emilios-lectro")).toBe(false);
    expect(r.sugestoes[0].veiculo.id).toBe("declasse-gin-tulip"); // lista de desejos primeiro
    expect(r.sugestoes[0].motivo).toContain("lista de desejos");
    const cap2 = planejarCacada(vs, { regiao: "vice-city", capitulo: 2, objetivo: "raros", soNaoAchados: true, garagem: { "declasse-gin-tulip": "quero" } });
    expect(cap2.fora.find((f) => f.veiculo.id === "declasse-gin-tulip")!.porque).toContain("capítulo"); // mesmo na lista de desejos, fica fora antes do Cap. 3
    const todos = planejarCacada(vs, { capitulo: 0, objetivo: "raros", soNaoAchados: false, garagem: {} });
    expect(todos.sugestoes.find((s) => s.veiculo.incerto)!.aviso).toContain("fonte única"); // o Vitello saiu daqui em 08/12: ganhou duas fontes
    const vender = planejarCacada(vs, { capitulo: 0, objetivo: "vender", soNaoAchados: false, garagem: {} });
    expect(vender.sugestoes[0].veiculo.id).toBe("piccia-dragon-gate-furia"); // US$ 30.000 desde o retrato de 27/12
    const venderCap3 = planejarCacada(vs, { capitulo: 3, objetivo: "vender", soNaoAchados: false, garagem: {} });
    expect(venderCap3.sugestoes[0].veiculo.id).toBe("seda-dourado-sound4sound"); // o Dragon Gate só abre no Cap. 4
    expect(venderCap3.fora.find((f) => f.veiculo.id === "piccia-dragon-gate-furia")!.porque).toContain("capítulo 4");
    expect(vender.sugestoes.every((s) => s.veiculo.venda)).toBe(true);
    expect(vender.fora.find((f) => f.veiculo.id === "pegassi-tempesta")!.porque).toContain("Nenhuma fonte");
  });
  it("identificar: tira o que a ficha contradiz e mantém o que ela não diz, avisando", () => {
    const c = identificar(vs, { tipo: "carro", cor: "rosa" });
    expect(c[0].veiculo.cores).toContain("rosa");
    expect(c.every((x) => x.veiculo.tipo === "carro" && (x.veiculo.cores.length === 0 || x.veiculo.cores.includes("rosa")))).toBe(true);
    expect(c.some((x) => x.naoSabe.includes("a cor"))).toBe(true);
    expect(c.findIndex((x) => x.naoSabe.length > 0)).toBeGreaterThan(c.findIndex((x) => x.bateu.length === 2));
    expect(identificar(vs, {}).length).toBe(vs.length);
  });
});

describe("comparador do app", () => {
  it("monta o link com até quatro ids do app, sem repetir e sem id inválido", () => {
    const u = new URL(linkDoComparador("https://app.x/", ["banshee", "ruiner", null, "banshee", "m7-junkyard", "infernus", "toros", "Mal Formado"], "vender", "carros_raros"));
    expect(u.pathname).toBe("/app/carros/comparar");
    expect(u.searchParams.get("v")).toBe("banshee,ruiner,m7-junkyard,infernus");
    expect(u.searchParams.get("o")).toBe("vender");
    expect(u.searchParams.get("utm_campaign")).toBe("carros_raros");
    expect(new URL(linkDoComparador("https://app.x", [], "colecionar", "c")).searchParams.has("v")).toBe(false);
  });
  it("só promete vender quando a ficha tem valor de venda", () => {
    expect(objetivoDoVeiculo({ venda: { min: 1, max: 2 } })).toBe("vender");
    expect(objetivoDoVeiculo({ venda: null })).toBe("colecionar");
  });
  it("só manda ao comparador fichas da categoria Veículos (o app ignora as outras)", () => {
    const comRef = vs.filter((v) => v.refComparador);
    expect(comRef.length).toBeGreaterThan(20);
    for (const v of vs) expect(v.refComparador, v.id).toBe(v.url.includes("/veiculos/") ? v.appRef : null);
    expect(vs.find((v) => v.appRef === "portal-vice-city")?.refComparador ?? null).toBeNull();
    expect(vs.find((v) => v.appRef === "growler-vanessa")?.refComparador).toBe("growler-vanessa");
  });
});

describe("rastreador do veículo (dono, 30/12/2026)", () => {
  it("lê só as linhas Ficha técnica, sem deduzir", () => {
    expect(rastreadoresDoTexto("- Ficha técnica: venda US$ 1.000; rastreador avançado; alarme sim (fonte: a)")).toEqual(["avancado"]);
    expect(rastreadoresDoTexto("- Ficha técnica: rastreador não (fonte: a)\n- Ficha técnica: rastreador sim (fonte: b)")).toEqual(["nao", "sim"]);
    expect(rastreadoresDoTexto("O carro não tem rastreador nenhum.")).toEqual([]);
    expect(rastreadoresDoTexto(null)).toEqual([]);
    expect(rotuloDoRastreador(["nao", "avancado"])).toBe("sem rastreador ou rastreador avançado");
    expect(rotuloDoRastreador([])).toBeNull();
  });
  it("filtro e contagem batem, e quem a ficha não diz fica de fora dos três", () => {
    const o = opcoes(vs).rastreadores;
    expect(o.length).toBe(3);
    for (const [k, n] of o) { const f = filtrar(vs, { rastreador: k }); expect(f.length).toBe(n); for (const v of f) expect(v.rastreadores).toContain(k); }
    expect(vs.filter((v) => v.rastreadores.length === 0).length).toBeGreaterThan(5);
    expect(vs.find((v) => v.id === "bravado-youga-xl-canarinho")!.rastreadores).toEqual(["nao"]);
    // ficha com mais de um veículo no catálogo: a linha técnica não diz de qual é, então só vale o catálogo
    for (const v of vs.filter((x) => vs.filter((y) => y.ficha === x.ficha).length > 1)) expect(v.rastreadores).toEqual(v.rastreador ? [v.rastreador] : []);
    expect(primeiro("sem rastreador")).toBeTruthy();
  });
});
