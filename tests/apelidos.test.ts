import { describe, expect, it } from "vitest";
import { APELIDOS, apelidosDe } from "@/lib/apelidos";
import { buildIndex, runSearch, type SearchDoc } from "@/lib/search";

const doc = (id: string, title: string, aliases = "", text = ""): SearchDoc =>
  ({ id, url: `/${id}/`, title, answer: "", catName: "Missões", icon: "", regionName: "", status: "confirmado", spoiler: false, kind: "segredo", tags: [], aliases, text }) as unknown as SearchDoc;

const docs = [
  doc("capri", "Policiais de Capri: a missão By Invitation Only", apelidosDe("capri-cops").join(" | ")),
  doc("spider", "Spiderweb Coquette: a casa da festa de Key Lento", apelidosDe("spiderweb-coquette").join(" | ")),
  doc("jason", "Ganado do Jason: o carro de volta", apelidosDe("ganado-mcclane").join(" | ")),
  doc("cofre", "Posto de pesquisa do caranguejo", apelidosDe("caranguejo").join(" | ")),
  doc("tommy", "Portal para a Vice City de 2002", apelidosDe("portal-vice-city").join(" | ")),
  doc("outra", "Missão do barco em Leonida Keys", "", "missão secreta no barco"),
];
const ms = buildIndex(docs);
const primeiro = (q: string) => runSearch(ms, q)[0]?.id;

describe("apelidos na busca", () => {
  it("acha a ficha pelo nome popular", () => {
    expect(primeiro("milícia")).toBe("capri");
    expect(primeiro("missão da milícia")).toBe("capri");
    expect(primeiro("carro do homem-aranha")).toBe("spider");
    expect(primeiro("spider man")).toBe("spider");
  });
  it("aceita erro de digitação e falta de acento", () => {
    expect(primeiro("milisia")).toBe("capri");
    expect(primeiro("homen aranha")).toBe("spider");
  });
  it("a frase inteira do apelido vence palavras soltas", () => {
    expect(primeiro("carro do jason")).toBe("jason");
  });
  it("acha pelos termos da pesquisa de 11/12", () => {
    expect(primeiro("caranguejo gigante")).toBe("cofre");
    expect(primeiro("tommy vercetti")).toBe("tommy");
  });
  it("o nome do jogo continua achando", () => {
    expect(primeiro("spiderweb")).toBe("spider");
    expect(primeiro("capri")).toBe("capri");
  });
  it("ficha sem apelido não ganha nenhum", () => {
    expect(apelidosDe(null)).toEqual([]);
    expect(apelidosDe("nao-existe")).toEqual([]);
    for (const lista of Object.values(APELIDOS)) expect(lista.length).toBeGreaterThan(0);
  });
});
