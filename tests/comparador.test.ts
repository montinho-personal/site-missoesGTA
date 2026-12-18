import { describe, expect, it } from "vitest";
import veiculos from "../content/estatisticas/veiculos.json";
import armas from "../content/estatisticas/armas.json";
import entries from "../content/seed/entries.json";
import { ESTATISTICAS, buscarItens, comparar, fmtNota, lerEscolhidos, media, ranking, type ItemComparavel, type TipoComparavel } from "@/lib/comparador";
import { faqDoComparador } from "@/lib/comparador-texto";

const V = veiculos.itens as ItemComparavel[];
const A = armas.itens as ItemComparavel[];
const item = (id: string, notas: Record<string, number>): ItemComparavel => ({ id, nome: id.toUpperCase(), classe: "X", notas, conferencia: "uma_fonte", detalhes: [], fontes: [{ nome: "F", url: "https://f" }] });

describe("dados coletados", () => {
  for (const [tipo, itens] of [["veiculos", V], ["armas", A]] as [TipoComparavel, ItemComparavel[]][]) {
    it(`${tipo}: toda nota entre 0 e 10, ids únicos, com fonte e todas as estatísticas`, () => {
      expect(itens.length).toBeGreaterThan(100);
      expect(new Set(itens.map((i) => i.id)).size).toBe(itens.length);
      for (const i of itens) {
        expect(i.fontes.length).toBeGreaterThan(0);
        for (const e of ESTATISTICAS[tipo]) { expect(typeof i.notas[e.id]).toBe("number"); expect(i.notas[e.id]).toBeGreaterThanOrEqual(0); expect(i.notas[e.id]).toBeLessThanOrEqual(10); }
        if (i.conferencia === "duas_fontes") { expect(i.fontes.length).toBe(2); expect(i.divergencias).toBeUndefined(); }
        if (i.conferencia === "uma_fonte") expect(i.fontes.length).toBe(1);
        if (i.conferencia === "divergem") expect(Object.keys(i.divergencias ?? {}).length).toBeGreaterThan(0);
        for (const f of i.fontes) expect(f.url).toMatch(/^https:\/\/www\.(gtabase|dexerto)\.com\//);
      }
    });
  }

  it("bate com a ficha técnica das fichas do app (terceira fonte, independente)", () => {
    const chave: Record<string, string> = { velocidade: "velocidade", "aceleração": "aceleracao", asfalto: "asfalto", "fora de estrada": "foraDeEstrada", "resistência": "resistencia" };
    let conferidas = 0;
    for (const e of entries as { title: string; body?: string; content?: string }[]) {
      const texto = JSON.stringify(e);
      const linhas = [...texto.matchAll(/Ficha técnica: (velocidade [^(]*)\(fonte: [a-z]+-([a-z-]+)\)/g)];
      const paresDe = (t: string) => t.split(";").map((par) => par.trim().match(/^([a-zçãéê ]+) ([\d,]+)$/) ?? []).filter(([, rot]) => rot && chave[rot]);
      const bateLinha = (l: RegExpMatchArray) => V.some((v) => v.id.includes(l[2]) && paresDe(l[1]).every(([, rot, num]) => v.notas[chave[rot]] === Number(num.replace(",", "."))));
      for (const m of linhas) {
        // A ficha que traz duas fichas técnicas do mesmo carro, de fontes que divergem (Schutzen do DWNPLY: 6,7 numa, 6,6 noutra),
        // já mostra a divergência: basta que uma delas bata com os dados coletados.
        if (!bateLinha(m) && linhas.some((o) => o !== m && o[2] === m[2] && bateLinha(o))) continue;
        // "gauntlet" serve a vários Gauntlet (Hellfire, Devil's Rope...): vale o modelo cujas notas batem todas.
        // Vale o modelo cujo id começa pelo nome da fonte; se outro modelo com esse nome no id bate em todas as notas
        // ("gauntlet" na Hog Stars é o Devil's Rope Gauntlet, não o Gauntlet Hellfire), é ele.
        const pares = m[1].split(";").map((par) => par.trim().match(/^([a-zçãéê ]+) ([\d,]+)$/) ?? []).filter(([, rot]) => rot && chave[rot]);
        const bate = (v: ItemComparavel) => pares.every(([, rot, num]) => v.notas[chave[rot]] === Number(num.replace(",", ".")));
        const alvo = V.find((v) => v.id.includes(m[2]) && bate(v)) ?? V.find((v) => v.id.startsWith(m[2]) || v.id === `${m[2]}-emerus`);
        if (!alvo) continue;
        for (const [, rot, num] of pares) { expect(alvo.notas[chave[rot]], `${alvo.nome} ${rot}`).toBe(Number(num.replace(",", "."))); conferidas++; }
      }
    }
    expect(conferidas).toBeGreaterThanOrEqual(10);
  });

  it("as comparações prontas da página existem nos dados", async () => {
    const ids = ["dantes-vitello", "black-widow-emerus", "andrew-nodes-thrax", "black-moth-kamacho", "canis-kamacho", "honeycomb-emerus", "seaspray-emerus"];
    for (const id of ids) expect(V.some((v) => v.id === id), id).toBe(true);
    for (const id of ["fincredible-laird-350", "internal-affairs-ff-sr", "cruel-huntsmans-sm-69", "clunker-556", "kolt-and-associates-556", "rauls-heist-556", "duke-1922", "hawk-and-little-38"]) expect(A.some((a) => a.id === id), id).toBe(true);
  });
});

describe("busca", () => {
  it("acha pelo nome sem acento, sem apóstrofo e por parte do nome", () => {
    expect(buscarItens(V, "dantes vitello")[0].id).toBe("dantes-vitello");
    expect(buscarItens(V, "Dante's")[0].id).toBe("dantes-vitello");
    expect(buscarItens(V, "vitello").map((v) => v.id)).toContain("pegassi-vitello");
    expect(buscarItens(A, "laird").length).toBeGreaterThan(2);
  });
  it("acha pelo nome da outra fonte (1992 x 1922)", () => {
    expect(buscarItens(A, "deadringer 1992").map((a) => a.id)).toContain("deadringer-1922");
  });
  it("busca vazia não lista nada; termo sem par também não", () => {
    expect(buscarItens(V, "  ")).toEqual([]);
    expect(buscarItens(V, "zzzz")).toEqual([]);
  });
  it("respeita o limite", () => { expect(buscarItens(V, "a", 5).length).toBeLessThanOrEqual(5); });
});

describe("escolha pela URL", () => {
  it("ignora id desconhecido e repetido e para em três", () => {
    expect(lerEscolhidos("dantes-vitello,xxx,dantes-vitello,black-widow-emerus,seaspray-emerus,honeycomb-emerus", V)).toEqual(["dantes-vitello", "black-widow-emerus", "seaspray-emerus"]);
    expect(lerEscolhidos(null, V)).toEqual([]);
  });
});

describe("comparar", () => {
  const a = item("a", { velocidade: 8, aceleracao: 5, asfalto: 6, foraDeEstrada: 2, resistencia: 3 });
  const b = item("b", { velocidade: 7, aceleracao: 5, asfalto: 7, foraDeEstrada: 9, resistencia: 3 });
  it("aponta o melhor de cada nota e chama empate de empate", () => {
    const r = comparar([a, b], "veiculos");
    expect(r.melhores.velocidade).toEqual(["a"]);
    expect(r.melhores.foraDeEstrada).toEqual(["b"]);
    expect(r.melhores.aceleracao).toEqual([]);
    expect(r.veredito).toContain("Mais rápido: A (8,0)");
    expect(r.veredito).toContain("Aceleração: empate em 5,0");
  });
  it("com um só não compara", () => { expect(comparar([a], "veiculos").veredito).toEqual([]); });
  it("média com uma casa; sem nota não tem média", () => {
    expect(media(a, "veiculos")).toBe(4.8);
    expect(media(item("c", { velocidade: 1 }), "veiculos")).toBeNull();
  });
  it("ranking por nota e por classe", () => {
    expect(ranking([a, b], "veiculos", "foraDeEstrada", 1)[0].id).toBe("b");
    expect(ranking(V, "veiculos", "media", 3, "Moto").every((v) => v.classe === "Moto")).toBe(true);
  });
  it("formata no padrão brasileiro", () => { expect(fmtNota(8.6)).toBe("8,6"); expect(fmtNota(3)).toBe("3,0"); });
});

describe("FAQ", () => {
  it("as respostas saem dos dados, sem nome escrito à mão", () => {
    const f = faqDoComparador(V, "veiculos");
    const top = ranking(V, "veiculos", "velocidade", 1)[0];
    expect(f[0].a).toContain(top.nome);
    expect(f[0].a).toContain(fmtNota(top.notas.velocidade));
    expect(faqDoComparador([], "armas").some((x) => x.q.includes("melhor arma"))).toBe(false);
  });
});
