import { describe, expect, test } from "vitest";
import dados from "../content/vida-real/armas.json";
import armas from "../content/estatisticas/armas.json";
import type { ItemComparavel } from "@/lib/comparador";
import { agrupar, buscarVidaReal, fichasDaArma, montarLinhasDeArmas, type DadosArmasVR } from "@/lib/vida-real";
import { exemplosArmasVR, faqArmasVR } from "@/lib/vida-real-texto";

const item = (id: string, nome: string, classe = "Pistola"): ItemComparavel => ({ id, nome, classe, notas: {}, conferencia: "uma_fonte", detalhes: [], fontes: [] });
const f = (n: string) => ({ nome: n, url: `https://${n.toLowerCase()}.example/a` });
const ITENS = [item("k17", "Klose K17"), item("ej-k17", "EJ's K17"), item("kz59", "Kozlov KZ-59", "Fuzil de assalto"), item("x", "Duke 1922")];
const DADOS: DadosArmasVR = {
  marcas: [{ marcaJogo: "Klose", marcaReal: "Glock", fontes: [f("A"), f("B")] }],
  modelos: [
    { modelo: "K17", classe: "Pistola", ids: ["k17", "ej-k17", "sumiu"], marcaReal: "Glock", modeloReal: "17", fontes: [f("A"), f("B")] },
    { modelo: "KZ-59", classe: "Fuzil de assalto", ids: ["kz59"], marcaReal: "Kalashnikov", modeloReal: "AK-47", fontes: [f("A"), f("B")], tambem: "AKM" },
    { modelo: "1922", classe: "Pistola", ids: ["x"], marcaReal: "Colt", modeloReal: "1911", fontes: [f("A")] },
    { modelo: "Fantasma", classe: "Pistola", ids: ["nao-existe"], marcaReal: "Beretta", modeloReal: "92", fontes: [f("A"), f("B")] },
  ],
};

describe("armas da vida real: a regra", () => {
  const linhas = montarLinhasDeArmas(DADOS, ITENS);
  test("uma linha por modelo base, com as versões do comparador; uma fonte só ou sem versão fica de fora", () => {
    expect(linhas.map((l) => l.nomeJogo)).toEqual(["K17", "KZ-59"]);
    expect(linhas[0]).toMatchObject({ real: "Glock 17", versoes: ["Klose K17", "EJ's K17"], comparar: ["k17", "ej-k17"], id: "k17" });
    expect(linhas[1].tambem).toBe("AKM");
  });
  test("busca pelo nome real, pelo apelido e pela versão do jogo", () => {
    expect(buscarVidaReal(linhas, "glock")[0].nomeJogo).toBe("K17");
    expect(buscarVidaReal(linhas, "qual a ak 47 do gta 6")[0].nomeJogo).toBe("KZ-59");
    expect(buscarVidaReal(linhas, "ak47")[0].nomeJogo).toBe("KZ-59");
    expect(buscarVidaReal(linhas, "ej k17")[0].nomeJogo).toBe("K17");
    expect(buscarVidaReal(linhas, "colt 1911")).toEqual([]);
    expect(buscarVidaReal(montarLinhasDeArmas({ marcas: [], modelos: [{ ...DADOS.modelos[2], fontes: [f("A"), f("B")], marcaReal: "M1911", modeloReal: null, busca: ["colt 1911"] }] }, ITENS), "colt 1911")[0].nomeJogo).toBe("1922");
  });
  test("onde achar: só ficha que cita a versão pelo nome inteiro", () => {
    const fichas = [{ id: "a", texto: "Pistola do EJ. Recompensa: EJ's K17" }, { id: "b", texto: "Uma K17 qualquer" }, { id: "c", texto: "Klose K17 dourada" }];
    expect(fichasDaArma(["Klose K17", "EJ's K17", "K17"], fichas)).toEqual(["a", "c"]);
  });
  test("grupo por fabricante real, com o fabricante do jogo", () => {
    const g = agrupar(DADOS, linhas);
    expect(g.find((x) => x.marcaReal === "Glock")).toMatchObject({ marcasDoJogo: ["Klose"] });
    expect(exemplosArmasVR(g)).toEqual(["AK-47", "Glock"]);
  });
});

describe("armas da vida real: dados publicados", () => {
  const PROIBIDAS = /youtube\.com|youtu\.be|reddit\.com|instagram\.com|tiktok\.com|facebook\.com|fandom\.com|imfdb\.org|x\.com|twitter\.com/;
  const host = (u: string) => new URL(u).hostname.replace(/^www\./, "");
  const ids = new Set(armas.itens.map((i) => i.id));
  const d = dados as DadosArmasVR & { coletado_em: string };

  test("toda versão existe no comparador e não aparece em dois modelos", () => {
    const vistos = new Set<string>(), modelos = new Set<string>();
    for (const m of d.modelos) {
      expect(modelos.has(m.modelo), `modelo repetido: ${m.modelo}`).toBe(false); modelos.add(m.modelo);
      expect(m.ids.length, m.modelo).toBeGreaterThan(0);
      for (const id of m.ids) { expect(ids.has(id), `${m.modelo}: ${id}`).toBe(true); expect(vistos.has(id), `repetido: ${id}`).toBe(false); vistos.add(id); }
    }
  });
  test("toda equivalência tem duas fontes escritas de sites diferentes", () => {
    for (const x of [...d.modelos.map((m) => ({ k: m.modelo, fontes: m.fontes })), ...d.marcas.map((m) => ({ k: `${m.marcaJogo}>${m.marcaReal}`, fontes: m.fontes }))]) {
      expect(new Set(x.fontes.map((s) => host(s.url))).size, x.k).toBeGreaterThanOrEqual(2);
      for (const s of x.fontes) { expect(s.url, x.k).toMatch(/^https:\/\//); expect(s.url, x.k).not.toMatch(PROIBIDAS); expect(s.nome.trim().length, x.k).toBeGreaterThan(1); }
    }
  });
  test("a página não tem texto quebrado", () => {
    const linhas = montarLinhasDeArmas(d, armas.itens as ItemComparavel[]);
    expect(linhas.length).toBe(d.modelos.length);
    for (const m of d.modelos) expect(m.marcaReal.trim().length, m.modelo).toBeGreaterThan(1);
    expect(linhas.length).toBeGreaterThanOrEqual(44);
    const achar = (q: string) => buscarVidaReal(linhas, q)[0]?.nomeJogo;
    expect([achar("ak 47"), achar("glock"), achar("desert eagle"), achar("colt 1911"), achar("uzi"), achar("mp5"), achar("ar15"), achar("remington 870")]).toEqual(["KZ-59", "K17", "Kalinga .50", "1922", "Vatra", "VF5", "556", "Moreland 850"]);
    expect([achar("taurus"), achar("spas 12"), achar("fal"), achar("tec 9"), achar("bazuca")]).toEqual(["Akulus", "Comshot 12", "FRA", "Type 9", "H-AT"]);
    expect(achar("barrett")).toBeUndefined();
    expect(exemplosArmasVR(agrupar(d, linhas))).toEqual(["AK-47", "Glock", "Desert Eagle", "AR-15", "Colt 1911", "Uzi"]);
    for (const x of faqArmasVR(agrupar(d, linhas), "GTA 6", (dados as { brasil: { texto: string } }).brasil.texto)) expect(`${x.q} ${x.a}`).not.toMatch(/undefined|NaN|null/);
  });
});
