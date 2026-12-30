import { describe, expect, test } from "vitest";
import modelos from "../content/vida-real/modelos.json";
import veiculos from "../content/vida-real/veiculos.json";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import { buscarCarros, carrosDaFicha, carrosDoTexto, faqDoCarroReal, linhasDosCarros, marcaDaBusca, montarCarros, origemDa, paraBusca, quaseIgual, realCurto, realDe, realDoCartao, type ModeloBruto, type TextosDaFicha } from "@/lib/carro-real";
import type { ModeloVR } from "@/lib/vida-real";

const brutos = modelos.modelos as ModeloBruto[];
const C = montarCarros(brutos, veiculos.modelos as ModeloVR[]);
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
    // Base militar (tanque e caças) e heliponto: não têm carro.
    expect(sem.sort()).toEqual(["gta6-maven", "gta6-mile-zero"]);
  });
});

describe("carro real: busca", () => {
  const B = C.map((c) => paraBusca(c, [{ url: `/x/${c.id}/`, title: c.nome }]));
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
