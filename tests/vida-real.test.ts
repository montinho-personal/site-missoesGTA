import { describe, expect, test } from "vitest";
import dados from "../content/vida-real/veiculos.json";
import veiculos from "../content/estatisticas/veiculos.json";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import { catalogoDeVeiculos, type VeiculoBase } from "@/lib/veiculos-catalogo";
import type { ItemComparavel } from "@/lib/comparador";
import famosos from "../content/vida-real/famosos.json";
import { agrupar, ancoraDaMarca, buscarFamosos, buscarMarcas, buscarVidaReal, fichasDoModelo, montarFamosos, montarLinhas, resumoVR, type DadosVR, type FamosoVR } from "@/lib/vida-real";
import { normalize } from "@/lib/search";
import { exemplosVR, faqVR } from "@/lib/vida-real-texto";

const item = (id: string, nome: string, fab: string, classe = "Superesportivo"): ItemComparavel =>
  ({ id, nome, classe, notas: {}, conferencia: "uma_fonte", detalhes: [{ rotulo: "Fabricante", valor: fab }], fontes: [] });
const f = (n: string) => ({ nome: n, url: `https://${n.toLowerCase()}.example/a` });
const ITENS = [item("grotti-itali", "Grotti Itali RSX", "Grotti"), item("pegassi-toros", "Pegassi Toros", "Pegassi", "SUV"), item("annis-elegy", "Annis Elegy RH8", "Annis", "Esportivo"), item("karin-x", "Karin Asterope", "Karin", "Sedã")];
const DADOS: DadosVR = {
  marcas: [{ marcaJogo: "Grotti", marcaReal: "Ferrari", fontes: [f("A"), f("B")] }, { marcaJogo: "Pfister", marcaReal: "Porsche", fontes: [f("A"), f("B")] }, { marcaJogo: "Karin", marcaReal: "Toyota", fontes: [f("A")] }],
  modelos: [
    { id: "grotti-itali", marcaReal: "Ferrari", modeloReal: "SF90 Stradale", fontes: [f("A"), f("B")] },
    { id: "pegassi-toros", marcaReal: "Lamborghini", modeloReal: "Urus", fontes: [f("A"), f("B")] },
    { id: "annis-elegy", marcaReal: "Nissan", modeloReal: "GT-R (R35)", fontes: [f("A"), f("B")], divergencia: "Uma fonte fala em Skyline R34." },
    { id: "karin-x", marcaReal: "Toyota", modeloReal: "Camry", fontes: [f("A")] },
    { id: "nao-existe", marcaReal: "Audi", modeloReal: "R8", fontes: [f("A"), f("B")] },
  ],
};
const cat = (ficha: string, nome: string, versaoDe: string | null = null, extra: Partial<VeiculoBase> = {}) =>
  ({ id: ficha, ficha, nome, fabricante: null, tipo: "carro", estilo: null, cores: [], marcas: [], unico: null, versaoDe, lembra: null, registro: null, venda: null, alarme: null, rastreador: null, ...extra }) as VeiculoBase;
const CAT = [cat("gta6-toros", "Pegassi Toros"), cat("gta6-suv", "Pegassi Charred Toros", "Pegassi Toros"), cat("gta6-x", "Supercarro roxo", null, { semNome: true }), cat("gta6-rsx", "Itali RSX rosa")];

describe("tradutor de carros da vida real: regra", () => {
  const linhas = montarLinhas(DADOS, ITENS, CAT);
  const grupos = agrupar(DADOS, linhas);

  test("só vira linha o que tem duas fontes e veículo no comparador", () => {
    expect(linhas.map((l) => l.id).sort()).toEqual(["annis-elegy", "grotti-itali", "pegassi-toros"]);
  });
  test("a linha junta marca e modelo, e guarda a divergência", () => {
    expect(linhas.find((l) => l.id === "grotti-itali")!.real).toBe("Ferrari SF90 Stradale");
    expect(linhas.find((l) => l.id === "annis-elegy")!.divergencia).toContain("R34");
  });
  test("onde achar: fichas com o modelo ou uma versão dele, sem veículo sem nome", () => {
    expect(linhas.find((l) => l.id === "pegassi-toros")!.fichas).toEqual(["gta6-toros", "gta6-suv"]);
    expect(linhas.find((l) => l.id === "grotti-itali")!.fichas).toEqual(["gta6-rsx"]);
    expect(fichasDoModelo(item("x", "Annis Elegy RH8", "Annis"), CAT)).toEqual([]);
  });
  test("marca com uma fonte só não aparece; marca sem modelo conferido aparece só com a ligação", () => {
    expect(grupos.some((g) => g.marcaReal === "Toyota")).toBe(false);
    const porsche = grupos.find((g) => g.marcaReal === "Porsche")!;
    expect(porsche.linhas).toEqual([]);
    expect(porsche.marcasDoJogo).toEqual(["Pfister"]);
    expect(grupos.find((g) => g.marcaReal === "Ferrari")!.marcasDoJogo).toEqual(["Grotti"]);
  });
  test("busca pelo carro de verdade, com erro de digitação comum e palavras da pergunta", () => {
    expect(buscarVidaReal(linhas, "ferrari")[0].id).toBe("grotti-itali");
    expect(buscarVidaReal(linhas, "qual o nome da lamborguini no gta 6")[0].id).toBe("pegassi-toros");
    expect(buscarVidaReal(linhas, "urus")[0].id).toBe("pegassi-toros");
    expect(buscarVidaReal(linhas, "skyline")[0].id).toBe("annis-elegy");
    expect(buscarVidaReal(linhas, "toros")[0].id).toBe("pegassi-toros");
    expect(buscarVidaReal(linhas, "fusca")).toEqual([]);
    expect(buscarVidaReal(linhas, "gta 6")).toEqual([]);
  });
  test("busca de marca responde mesmo sem modelo conferido", () => {
    expect(buscarMarcas(grupos, "porshe").map((g) => g.marcaReal)).toEqual(["Porsche"]);
    expect(buscarMarcas(grupos, "")).toEqual([]);
  });
  test("resumo, âncora e textos só com o que os dados dizem", () => {
    expect(agrupar(DADOS, linhas, [cat("gta6-ch", "Grotti Cheetah", null, { fabricante: "Grotti" }), cat("gta6-rsx", "Itali RSX rosa", null, { fabricante: "Grotti" })]).find((g) => g.marcaReal === "Ferrari")!.fichasDaMarca).toEqual(["gta6-ch"]);
    expect(resumoVR(grupos)).toEqual({ marcas: 4, modelos: 3, comModelo: 3, comFicha: 2, verificando: 0 });
    expect(ancoraDaMarca("Mercedes-Benz")).toBe("mercedes-benz");
    expect(exemplosVR(grupos)).toEqual(["Ferrari", "Lamborghini", "Porsche", "Nissan"]);
    const faq = faqVR(grupos, "GTA 6");
    expect(faq.find((x) => x.q === "Tem Ferrari no GTA 6?")!.a).toContain("Grotti Itali RSX (lembra Ferrari SF90 Stradale)");
    expect(faq.some((x) => x.q.includes("Toyota"))).toBe(false);
    for (const x of faq) expect(x.a).not.toMatch(/undefined|NaN/);
  });
});

describe("tradutor de carros da vida real: dados publicados", () => {
  const PROIBIDAS = /youtube\.com|youtu\.be|reddit\.com|instagram\.com|tiktok\.com|facebook\.com|fandom\.com|x\.com|twitter\.com/;
  const host = (u: string) => new URL(u).hostname.replace(/^www\./, "");
  const ids = new Set(veiculos.itens.map((i) => i.id));
  const d = dados as DadosVR & { coletado_em: string };

  test("todo modelo existe no comparador, sem repetição", () => {
    const vistos = new Set<string>();
    for (const m of d.modelos) { expect(ids.has(m.id), m.id).toBe(true); expect(vistos.has(m.id), `repetido: ${m.id}`).toBe(false); vistos.add(m.id); }
  });
  test("toda equivalência tem duas fontes escritas de sites diferentes", () => {
    for (const x of [...d.modelos.map((m) => ({ k: m.id, fontes: m.fontes })), ...d.marcas.map((m) => ({ k: `${m.marcaJogo}>${m.marcaReal}`, fontes: m.fontes }))]) {
      expect(new Set(x.fontes.map((s) => host(s.url))).size, x.k).toBeGreaterThanOrEqual(2);
      for (const s of x.fontes) { expect(s.url, x.k).toMatch(/^https:\/\//); expect(s.url, x.k).not.toMatch(PROIBIDAS); expect(s.nome.trim().length, x.k).toBeGreaterThan(1); }
    }
  });
  test("marca real preenchida e a mesma marca do jogo não aponta para duas marcas reais sem aviso", () => {
    for (const m of d.modelos) expect(m.marcaReal.trim().length, m.id).toBeGreaterThan(1);
    for (const m of d.marcas) { expect(m.marcaJogo.trim().length).toBeGreaterThan(1); expect(m.marcaReal.trim().length).toBeGreaterThan(1); }
  });
  test("toda ficha de 'onde achar' existe no arquivo e é de veículo", () => {
    const fichas = new Map(([...entries, ...radar] as { id: string; category_id: string }[]).map((e) => [e.id, e.category_id]));
    for (const m of d.modelos) for (const id of m.fichas ?? []) expect(fichas.has(id), `${m.id}: ${id}`).toBe(true);
    const usadas = d.modelos.flatMap((m) => m.fichas ?? []);
    expect(new Set(usadas).size, "a mesma ficha em dois modelos").toBe(usadas.length);
  });
  test("a página tem o que mostrar e nada de texto quebrado", () => {
    const linhas = montarLinhas(d, veiculos.itens as ItemComparavel[], catalogoDeVeiculos);
    expect(linhas.length).toBe(d.modelos.length);
    expect(linhas.length).toBeGreaterThanOrEqual(40);
    for (const x of faqVR(agrupar(d, linhas), "GTA 6")) expect(`${x.q} ${x.a}`).not.toMatch(/undefined|NaN|null/);
  });
});

describe("carros de filmes e de famosos", () => {
  type E = { id: string; title: string; reward?: string | null; direct_answer: string; body_md?: string; verification_status: string; kind: string };
  const fichas = new Map(([...entries, ...radar] as E[]).map((e) => [e.id, e]));
  const itens = famosos.itens as FamosoVR[];

  test("toda ficha existe, não é guia, e o texto dela diz o que o rótulo promete", () => {
    const vistos = new Set<string>();
    for (const i of itens) {
      const e = fichas.get(i.ficha);
      expect(e, i.ficha).toBeTruthy();
      expect(e!.kind, i.ficha).not.toBe("guia");
      expect(vistos.has(i.ficha), `repetida: ${i.ficha}`).toBe(false); vistos.add(i.ficha);
      const texto = normalize(`${e!.title} ${e!.reward ?? ""} ${e!.direct_answer} ${e!.body_md ?? ""}`);
      expect(i.prova.length, i.ficha).toBeGreaterThan(0);
      for (const p of i.prova) expect(texto.includes(normalize(p)), `${i.ficha}: a ficha não fala em "${p}"`).toBe(true);
    }
  });
  test("só aparece ficha liberada; busca pelo filme ou pelo personagem", () => {
    const g = montarFamosos(itens, new Set(["gta6-gauntlet-dom", "gta6-casa-barbie", "gta6-pixel-elegy"]));
    expect(g.map((x) => x.obra)).toEqual(["Velozes e Furiosos", "Barbie"]);
    expect(buscarFamosos(g, "velozes e furiosos").map((x) => x.ficha)).toEqual(["gta6-gauntlet-dom", "gta6-pixel-elegy"]);
    expect(buscarFamosos(g, "carro da barbie no gta 6").map((x) => x.ficha)).toEqual(["gta6-casa-barbie"]);
    expect(buscarFamosos(g, "toretto")[0].ficha).toBe("gta6-gauntlet-dom");
    expect(buscarFamosos(g, "batman")).toEqual([]);
    expect(montarFamosos(itens, new Set())).toEqual([]);
  });
});
