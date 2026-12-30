import { describe, expect, it } from "vitest";
import { ehRobo, funilSchema, lerPeriodo, maiorPerda, montarFunil, nomeDaOrigem, origemDoFunil, parteDe, type Contagem } from "@/lib/funil-app";

const bio = { source: "instagram", medium: "bio", campaign: "perfil" }, nada = { source: "", medium: "", campaign: "" };
const c = (etapa: Contagem["etapa"], total: number, l = bio, dia = "2026-12-30"): Contagem => ({ ...l, dia, etapa, total });
const compra = { dia: "2026-12-30", attribution: { ultimo: { utm_source: "Instagram", utm_medium: "bio", utm_campaign: "perfil" } } };

describe("conversão da página do app", () => {
  it("só aceita etapa conhecida e troca origem estranha por vazio, sem perder a visita", () => {
    expect(funilSchema.safeParse({ etapa: "pago", ...nada }).success).toBe(false);
    expect(funilSchema.parse({ etapa: "visita", source: "<x>", medium: "a b", campaign: 3 })).toEqual({ etapa: "visita", ...nada });
    expect(funilSchema.parse({ etapa: "comprar", source: "Instagram", medium: "bio", campaign: "perfil" })).toEqual({ etapa: "comprar", ...bio });
  });
  it("robô e prévia de link não contam; celular e navegador do Instagram contam", () => {
    for (const ua of [null, "", "Mozilla/5.0 (compatible; Googlebot/2.1)", "facebookexternalhit/1.1", "WhatsApp/2.23.20", "Mozilla/5.0 HeadlessChrome/140", "curl/8", "Mozilla/5.0 Chrome-Lighthouse"]) expect(ehRobo(ua), String(ua)).toBe(true);
    for (const ua of ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0", "Mozilla/5.0 (Linux; Android 15; CUBOT X70) Chrome/140 Mobile Safari/537.36", "Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537.36"]) expect(ehRobo(ua), ua).toBe(false);
  });
  it("visita e compra caem na mesma origem", () => {
    expect(origemDoFunil(compra.attribution)).toEqual(bio);
    expect(nomeDaOrigem(origemDoFunil({ ultimo: { fbclid: "x" } }))).toMatch(/Instagram ou Facebook/);
    expect(origemDoFunil({ ultimo: { ref: "www.google.com" } })).toEqual(nada);
    expect(origemDoFunil(null)).toEqual(nada);
    expect(nomeDaOrigem({ source: "site", medium: "artigo" })).toBe("Nosso site (artigo)");
  });
  it("soma as etapas no total, por dia e por origem", () => {
    const f = montarFunil([c("visita", 80), c("visita", 40, nada, "2026-12-31"), c("formulario", 20), c("comprar", 12)], [compra, compra, compra], [compra, { dia: "2026-12-31", attribution: null }]);
    expect(f.total).toEqual({ visitas: 120, formulario: 20, comprar: 12, pedidos: 3, pagos: 2 });
    expect(f.dias.map((d) => [d.dia, d.visitas, d.pagos])).toEqual([["2026-12-31", 40, 1], ["2026-12-30", 80, 1]]);
    expect(f.origens[0]).toMatchObject({ nome: "instagram / bio", visitas: 80, comprar: 12, pagos: 1 });
    expect(maiorPerda(f.total)).toMatchObject({ n: 100, base: 120 });
  });
  it("não inventa taxa com pouca visita nem quando há mais compra que visita", () => {
    expect(parteDe(1, 19)).toBeNull(); expect(parteDe(30, 20)).toBeNull(); expect(parteDe(5, 100)).toBe(0.05);
    expect(maiorPerda({ visitas: 50, formulario: 1, comprar: 1, pedidos: 1, pagos: 1 })).toBeNull();
  });
  it("período do endereço, com 7 dias como padrão", () => {
    expect(lerPeriodo(undefined, "2026-12-30")).toEqual({ id: "7", de: "2026-12-24" });
    expect(lerPeriodo("hoje", "2026-12-30").de).toBe("2026-12-30");
    expect(lerPeriodo("xx", "2026-12-30").id).toBe("7");
  });
});
