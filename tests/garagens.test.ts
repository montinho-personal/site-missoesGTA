import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { FICHAS_EM_GARAGEM, GARAGENS, ficaEmGaragem, filtrarGaragens } from "@/lib/garagens";

type F = { id: string; title: string; slug: string; kind: string; category_id: string; workflow_status: string; direct_answer?: string; landmark?: string; location_text?: string; steps?: string[] };
const ler = (p: string) => JSON.parse(fs.readFileSync(p, "utf8")) as F[];
const fichas = [...ler("content/seed/entries.json"), ...ler("content/seed/radar-entries.json")].filter((e) => e.workflow_status === "publicado");
const regioes = new Set((JSON.parse(fs.readFileSync("content/seed/regions.json", "utf8")) as { slug: string }[]).map((r) => r.slug));

describe("garagens", () => {
  it("o quadro bate com as fontes: 21 garagens, 25 vagas e US$ 200.000 nas oito à venda", () => {
    expect(GARAGENS).toHaveLength(21);
    expect(new Set(GARAGENS.map((g) => g.id)).size).toBe(21);
    expect(GARAGENS.reduce((s, g) => s + g.vagas, 0)).toBe(25);
    const venda = filtrarGaragens(GARAGENS, { como: "venda" });
    expect(venda).toHaveLength(8);
    expect(venda.reduce((s, g) => s + (g.preco ?? 0), 0)).toBe(200000);
    expect(GARAGENS.filter((g) => g.como !== "venda" && g.preco)).toEqual([]);
  });
  it("regiões existem e os links levam a páginas publicadas", () => {
    const urls = new Set(fichas.map((e) => `/gta-6/${e.category_id.replace("gta6-", "")}/${e.slug}/`));
    for (const g of GARAGENS) { expect(regioes.has(g.regiao), g.id).toBe(true); if (g.url) expect(urls.has(g.url), g.url).toBe(true); }
  });
  it("os filtros combinam", () => {
    expect(filtrarGaragens(GARAGENS, { como: "historia", maisDeUma: true }).map((g) => g.id)).toEqual(["thompson-court", "ne-15th-street", "pegassi-residences"]);
    expect(filtrarGaragens(GARAGENS, { como: "venda", regiao: "hamlet" })).toEqual([]);
  });
  it("toda ficha do filtro 'Em garagem' existe e fala de garagem", () => {
    for (const id of FICHAS_EM_GARAGEM) {
      const e = fichas.find((x) => x.id === id);
      expect(e, id).toBeTruthy();
      expect(JSON.stringify(e), id).toMatch(/garage/i);
    }
  });
  it("edifício-garagem, artigo e ficha comum ficam de fora", () => {
    expect(ficaEmGaragem({ id: "x", title: "Carro na garagem do motel" })).toBe(true);
    expect(ficaEmGaragem({ id: "x", title: "Terraço do edifício-garagem" })).toBe(false);
    expect(ficaEmGaragem({ id: "gta6-garagens", kind: "guia", title: "Garagens do GTA 6" })).toBe(false);
    expect(ficaEmGaragem({ id: "gta6-growler", title: "Pfister Growler da Fig Street" })).toBe(false);
  });
});
