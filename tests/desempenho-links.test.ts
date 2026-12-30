import { describe, expect, it } from "vitest";
import { calcular, centavos, filtrar, gastoNoPeriodo, gastoSchema, lerFiltros, lerGasto, linkDaCompra, tipoDoLink } from "@/lib/desempenho-links";

const bio = { source: "instagram", medium: "bio", campaign: "perfil" };
const pago = { source: "instagram", medium: "paid", campaign: "murais" };
const de = "2026-12-23", ate = "2026-12-29";
const compra = (l: typeof bio) => ({ cents: 420, attribution: { ultimo: { utm_source: l.source, utm_medium: l.medium, utm_campaign: l.campaign } } });

describe("desempenho dos links", () => {
  it("separa anúncio, grátis e interno", () => {
    expect([tipoDoLink(pago), tipoDoLink(bio), tipoDoLink({ source: "email", medium: "compra", campaign: "x" })]).toEqual(["anuncio", "gratis", "interno"]);
  });

  it("dá cada compra a um link só, preferindo o de fora", () => {
    expect(linkDaCompra({ ultimo: { utm_source: "site", utm_medium: "mapa" }, primeiro: { utm_source: "Instagram", utm_medium: "bio", utm_campaign: "perfil" } })).toEqual(bio);
    expect(linkDaCompra({ ultimo: { ref: "google.com" } })).toBeNull();
    expect(linkDaCompra(null)).toBeNull();
  });

  it("soma as páginas do mesmo link sem repetir a compra", () => {
    const r = calcular([{ ...bio, landing: "/app/", visitas: 90 }, { ...bio, landing: "/", visitas: 10 }], [compra(bio), compra(bio), compra(bio), { cents: 420, attribution: null }], [], de, ate);
    expect(r.links).toHaveLength(1);
    expect(r.links[0]).toMatchObject({ visitas: 100, compras: 3, receita: 1260, taxa: 0.03, tetoPorVisita: 12, veredito: "vende" });
    expect(r.semLink).toEqual({ compras: 1, receita: 420 });
  });

  it("dá o veredito com o gasto e não julga amostra pequena", () => {
    const g = (l: typeof bio, cents: number) => ({ ...l, id: "1", de, ate, cents });
    const v = (visitas: number, compras: number, gasto: number) => calcular([{ ...pago, landing: "/", visitas }], Array.from({ length: compras }, () => compra(pago)), gasto ? [g(pago, gasto)] : [], de, ate).links[0].veredito;
    expect(v(200, 5, 1000)).toBe("lucro");
    expect(v(200, 1, 1000)).toBe("prejuizo");
    expect(v(200, 0, 1000)).toBe("prejuizo");
    expect(v(30, 0, 1000)).toBe("cedo");
    expect(v(200, 0, 0)).toBe("so-visita");
    expect(v(30, 1, 0)).toBe("poucas-vendas");
  });

  it("não inventa taxa quando há mais compras que visitas", () => {
    expect(calcular([], [compra(bio)], [], de, ate).links[0]).toMatchObject({ taxa: null, tetoPorVisita: null, custoPorVenda: null });
  });

  it("divide o gasto pelos dias do período", () => {
    const g = { de: "2026-12-20", ate: "2026-12-29", cents: 1000 };
    expect(gastoNoPeriodo(g, "2026-12-28", "2026-12-31")).toBe(200);
    expect(gastoNoPeriodo(g, "2026-12-01", "2026-12-31")).toBe(1000);
    expect(gastoNoPeriodo(g, "2027-01-01", "2027-01-02")).toBe(0);
  });

  it("lê os filtros e cai no padrão com valor estranho", () => {
    expect(lerFiltros({ periodo: "x", tipo: "<b>" }, ate)).toMatchObject({ periodo: "contador", de, ate, tipo: "fora", ordem: "compras" });
    expect(lerFiltros({ periodo: "7" }, ate).de).toBe("2026-12-23");
    expect(lerFiltros({ periodo: "datas", de: "2026-12-28", ate: "2026-12-25" }, ate)).toMatchObject({ de: "2026-12-25", ate: "2026-12-28" });
  });

  it("filtra por tipo, canal e texto, e ordena", () => {
    const { links } = calcular([{ ...bio, landing: "/app/", visitas: 50 }, { ...pago, landing: "/x/", visitas: 80 }, { source: "site", medium: "mapa", campaign: "m", landing: "/", visitas: 99 }], [compra(bio)], [], de, ate);
    const f = { tipo: "fora", canal: "", busca: "", ordem: "compras" } as const;
    expect(filtrar(links, f).map((l) => l.campaign)).toEqual(["perfil", "murais"]);
    expect(filtrar(links, { ...f, ordem: "visitas" })[0].campaign).toBe("murais");
    expect(filtrar(links, { ...f, tipo: "anuncio" })).toHaveLength(1);
    expect(filtrar(links, { ...f, busca: "/app/" })).toHaveLength(1);
    expect(filtrar(links, { ...f, canal: "youtube" })).toHaveLength(0);
  });

  it("entende valor em real e recusa o resto", () => {
    expect(["548,27", "R$ 1.234,56", "548.27", "1.234", "50", "abc", "-5", ""].map(centavos)).toEqual([54827, 123456, 54827, 123400, 5000, null, null, null]);
    expect(gastoSchema.safeParse({ link: "instagram|bio|perfil", valor: "0", de, ate }).success).toBe(false);
    expect(gastoSchema.safeParse({ link: "instagram|bio|perfil", valor: "10", de: ate, ate: de }).success).toBe(false);
    expect(lerGasto("1", "{estragado")).toBeNull();
  });
});
