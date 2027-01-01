import { describe, expect, test } from "vitest";
import modelos from "../content/vida-real/modelos.json";
import estatA from "../content/estatisticas/armas.json";
import estatV from "../content/estatisticas/veiculos.json";
import armas from "../content/vida-real/armas.json";
import veiculos from "../content/vida-real/veiculos.json";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import { buscarCarros, carrosDaFicha, carrosDoTexto, faqDoCarroReal, itensPorModelo, linhasDosCarros, marcaDaBusca, melhorPrimeiro, modeloDoItem, montarArmas, montarCarros, notasDaPagina, origemDa, paraBusca, quaseIgual, reaisDaPagina, realCurto, realDe, realDoCartao, type ModeloBruto, type TextosDaFicha } from "@/lib/carro-real";
import type { ItemComparavel } from "@/lib/comparador";
import type { ModeloArmaVR, ModeloVR } from "@/lib/vida-real";

const brutos = modelos.modelos as ModeloBruto[];
const C = montarCarros(brutos, veiculos.modelos as ModeloVR[]);
const A = montarArmas(armas.modelos as ModeloArmaVR[]);
const por = (id: string) => C.find((c) => c.id === id)!;
type E = TextosDaFicha & { id: string; category_id: string; workflow_status: string };
const fichas = ([...entries, ...radar] as unknown as E[]).filter((e) => e.workflow_status === "publicado");
const ficha = (id: string) => fichas.find((e) => e.id === id)!;
const PROIBIDAS = /youtube\.com|youtu\.be|reddit\.com|instagram\.com|tiktok\.com|facebook\.com|fandom\.com|\/\/x\.com|twitter\.com/;

describe("carro real: dados", () => {
  test("ids e nomes de procurar não se repetem, e a referência ao tradutor existe", () => {
    expect(new Set(C.map((c) => c.id)).size).toBe(C.length);
    const achar = brutos.flatMap((b) => b.achar);
    expect(new Set(achar).size, achar.filter((a, i) => achar.indexOf(a) !== i).join()).toBe(achar.length);
    const ids = new Set(veiculos.modelos.map((m) => m.id));
    for (const b of brutos) if (b.ref) expect(ids.has(b.ref), b.ref).toBe(true);
  });
  test("toda leitura tem fonte escrita; sem leitura é 'sem-fonte', nunca chute", () => {
    for (const c of C) {
      expect(c.estado === "sem-fonte").toBe(c.leituras.length === 0);
      for (const l of c.leituras) { expect(l.fontes.length, c.id).toBeGreaterThan(0); for (const f of l.fontes) { expect(f.url, c.id).toMatch(/^https:\/\//); expect(f.url).not.toMatch(PROIBIDAS); } }
    }
  });
  test("conferido pede duas origens independentes e nenhuma divergência; quem repete a GTABase conta uma vez", () => {
    expect(origemDa({ nome: "x", url: "https://criticalhits.com.br/a" })).toBe(origemDa({ nome: "y", url: "https://www.gtabase.com/b" }));
    for (const c of C.filter((x) => x.estado === "conferido")) { expect(c.leituras.length, c.id).toBe(1); expect(new Set(c.leituras[0].fontes.map(origemDa)).size, c.id).toBeGreaterThanOrEqual(2); }
    expect(por("grotti-cheetah-95").estado).toBe("conferido");
    expect(por("piccia-furia").estado).toBe("verificando");
  });
  test("fontes que discordam: mostra as duas e avisa", () => {
    const d = por("driveshaft-gauntlet");
    expect(realDe(d)).toContain("Charger"); expect(realDe(d)).toContain("Challenger");
    expect(realCurto(d)).toMatch(/\(em verificação\)$/);
    const a = faqDoCarroReal([d], true)[0].a;
    expect(a).toContain("não concordam"); expect(a).toContain("HotCars"); expect(a).toContain("O Vício"); expect(a).toContain("verificando");
  });
});

describe("carro real: fichas", () => {
  test("o nome mais comprido ganha", () => {
    expect(carrosDoTexto("Vice Vinyl Coquette", C).map((c) => c.id)).toEqual(["coquette-d10"]);
    expect(carrosDoTexto("Spiderweb Coquette", C).map((c) => c.id)).toEqual(["invetero-coquette-64"]);
    expect(carrosDoTexto("vamos lá ver o neon na mesa", C)).toEqual([]);
  });
  test("cada ficha recebe o carro certo", () => {
    expect(realDoCartao(ficha("gta6-toros"), C)).toBe("Lamborghini Urus");
    expect(realDoCartao(ficha("gta6-boone-hipercarro"), C)).toBe("Bugatti Divo");
    expect(carrosDaFicha(ficha("gta6-gauntlet-dom"), C).principais.map((c) => c.id)).toEqual(["driveshaft-gauntlet"]);
    expect(carrosDaFicha(ficha("gta6-carro-gratis-status-auto-imports"), C).citados.length).toBeGreaterThanOrEqual(5);
  });
  test("quase toda ficha da categoria Carros tem o carro real ou o aviso", () => {
    const v = fichas.filter((e) => e.category_id === "gta6-veiculos" && e.kind !== "guia");
    const sem = v.filter((e) => { const r = carrosDaFicha(e, C); return r.principais.length + r.citados.length === 0; }).map((e) => e.id);
    // Iate, base militar (tanque e caças) e heliponto: não têm carro.
    expect(sem.sort()).toEqual(["gta6-dot-matrix-dibnah", "gta6-maven", "gta6-mile-zero"]);
  });
});

describe("arma real: fichas", () => {
  const nomes = (id: string, pag = true) => { const r = reaisDaPagina(ficha(id), C, A, pag); return { p: r.principais.map((c) => c.id), c: r.citados.map((c) => c.id) }; };
  test("a ficha da arma mostra a dela, e gente chamada Morgan não vira revólver", () => {
    expect(nomes("gta6-ej-k17").p).toEqual(["arma-k17", "maibatsu-sanchez"]); // desde 30/12 a ficha entrega também a moto do EJ
    expect(nomes("gta6-laperle-trap").p).toEqual(["toros"]);
    expect(carrosDoTexto("Dexter Morgan e John Morgan", A)).toEqual([]);
    expect(realDoCartao(ficha("gta6-drug-mule"), A)).toBe("AK-47");
  });
  test("no máximo três em destaque; arma só citada fica nas páginas de arma", () => {
    for (const e of fichas) expect(reaisDaPagina(e, C, A, true).principais.length, e.id).toBeLessThanOrEqual(3);
    expect(nomes("gta6-toros", false).c.filter((x) => x.startsWith("arma-"))).toEqual([]);
  });
});

describe("ligação com o comparador", () => {
  const itens = estatV.itens as unknown as ItemComparavel[], itensA = estatA.itens as unknown as ItemComparavel[];
  const mapa = itensPorModelo(itens, C), mapaA = itensPorModelo(itensA, A);
  const modelo = (nome: string) => modeloDoItem(itens.find((i) => i.nome === nome)!, C)?.id;
  test("versão de outro ano não herda o carro errado", () => {
    expect(modelo("'65 Vapid Dominator")).toBe("vapid-dominator-65"); expect(modelo("'95 Bravado Bison 900")).toBe("bravado-bison-900-95"); expect(modelo("'95 Declasse Impaler SZ")).toBe("declasse-impaler-sz-95");
    expect(modelo("Raul's Coquette Classic")).toBe("invetero-coquette-64"); expect(modelo("Dominator ASP")).toBe("vapid-dominator-asp"); expect(modelo("Vapid Dominator")).toBe("vapid-dominator");
  });
  test("a versão de série vem primeiro, e a página mostra as notas da versão dela", () => {
    expect(mapa.get("progen-emerus")![0].nome).toBe("Progen Emerus");
    expect(mapa.get("dinka-enduro-72")![0].nome).toBe("'72 Dinka Enduro");
    expect(notasDaPagina("Black Widow Emerus na garagem", por("progen-emerus"), itens, C, mapa, "veiculos")!.item.nome).toBe("Black Widow Emerus");
    expect(notasDaPagina("Emerus de graça", por("progen-emerus"), itens, C, mapa, "veiculos")!.item.nome).toBe("Progen Emerus");
    expect(notasDaPagina("EJ's K17", A.find((a) => a.id === "arma-k17")!, itensA, A, mapaA, "armas")!.item.nome).toBe("EJ's K17");
  });
  test("o rival é de outro modelo, da mesma classe e existe no comparador", () => {
    for (const c of C) { const n = notasDaPagina("", c, itens, C, mapa, "veiculos"); if (!n?.rival) continue;
      const r = itens.find((i) => i.id === n.rival!.id)!; expect(r.classe, c.id).toBe(n.item.classe); expect(modeloDoItem(r, C)!.id).not.toBe(c.id); }
  });
});

describe("carro real: busca", () => {
  const B = [...C, ...A].map((c) => paraBusca(c, [{ url: `/x/${c.id}/`, title: c.nome }]));
  const ids = (q: string) => buscarCarros(B, q).map((c) => c.id);
  test("acha pelo nome real, pelo do jogo, com pergunta e com erro de digitação", () => {
    expect(ids("urus")).toEqual(["toros"]); expect(ids("Toros")).toEqual(["toros"]);
    expect(ids("onde achar a banshee")).toEqual(["bravado-banshee"]);
    expect(ids("qual o nome da ferrari no gta 6")).toContain("grotti-itali-rsx");
    expect(ids("lamborgini").sort()).toEqual(ids("lamborghini").sort()); expect(ids("lamborgini").length).toBeGreaterThanOrEqual(4);
    expect(ids("skyline")).toContain("90-annis-elegy"); expect(ids("rsx")).toEqual(["grotti-itali-rsx"]); expect(ids("bmw").length).toBeGreaterThan(2);
  });
  test("busca que não é de carro fica como estava", () => {
    for (const q of ["cofre", "casa", "dinheiro", "bunker", "missão da milícia", "cor", "arma", "natal", "gta 6", "carro", "moto", "praia", "dre", "relógio"]) expect(ids(q), q).toEqual([]);
  });
  test("a busca abre a ficha do próprio carro antes da que só dá o carro de prêmio", () => {
    const f = [{ url: "/gta-6/armas-e-itens/laperle-trap/", title: "La Perle Trap House" }, { url: "/gta-6/veiculos/x/", title: "Garagem" }, { url: "/gta-6/veiculos/toros/", title: "Pegassi Toros" }];
    expect(melhorPrimeiro(por("toros"), f).map((x) => x.title)).toEqual(["Pegassi Toros", "Garagem", "La Perle Trap House"]);
    const empate = [{ url: "/gta-6/veiculos/casanova/", title: "Casanova Island: Toros dourado" }, { url: "/gta-6/veiculos/toros/", title: "Pegassi Toros do Pegassi Residences" }];
    expect(melhorPrimeiro(por("toros"), empate)[0].url).toBe("/gta-6/veiculos/toros/");
  });
  test("arma também: nome do jogo ou de verdade", () => {
    expect(ids("ak-47")).toEqual(["arma-kz-59"]); expect(ids("kz-59")).toEqual(["arma-kz-59"]); expect(ids("glock")).toContain("arma-k17"); expect(ids("desert eagle")).toEqual(["arma-kalinga-50"]);
  });
  test("marca inteira leva à prateleira dela", () => {
    expect(marcaDaBusca(buscarCarros(B, "ferrari"), "ferrari")).toBe("Ferrari");
    expect(marcaDaBusca(buscarCarros(B, "toros"), "toros")).toBeNull();
    expect(quaseIgual("infernus", "infernos")).toBe(true); expect(quaseIgual("ford", "fort")).toBe(false);
  });
  test("na lista, o que está em verificação vai marcado e sem link de notas inventado", () => {
    const l = linhasDosCarros(C, () => []);
    expect(l.find((x) => x.id === "pegassi-infernus-96")).toMatchObject({ verificando: true, semNotas: true });
    expect(l.some((x) => x.id === "toros")).toBe(false);
  });
});
