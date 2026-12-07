import { describe, expect, it } from "vitest";
import { codigoDoCupom, cupomSchema, descricaoDoDesconto, precoComCupom, reaisEmCentavos, type Cupom } from "@/lib/cupons";

const base: Cupom = { code: "NINA10", kind: "percentual", value: 10, starts_on: null, ends_on: null, max_uses: null, active: true };

describe("cupons", () => {
  it("normaliza o código", () => {
    expect(codigoDoCupom(" nina 10 ")).toBe("NINA10");
    expect(codigoDoCupom("natal-ção")).toBe("NATAL-CAO");
    expect(codigoDoCupom("ab")).toBeNull();
    expect(codigoDoCupom("-NINA")).toBeNull();
    expect(codigoDoCupom("A".repeat(25))).toBeNull();
  });

  it("calcula percentual e valor fixo", () => {
    expect(precoComCupom(420, base, "2026-12-07", 0)).toEqual({ ok: true, cents: 378, descontoCents: 42 });
    expect(precoComCupom(420, { ...base, kind: "valor", value: 150 }, "2026-12-07", 0)).toEqual({ ok: true, cents: 270, descontoCents: 150 });
  });

  it("nunca deixa abaixo de R$ 1,00 nem passa de 90%", () => {
    expect(precoComCupom(420, { ...base, value: 90 }, "2026-12-07", 0)).toEqual({ ok: true, cents: 100, descontoCents: 320 });
    expect(precoComCupom(420, { ...base, kind: "valor", value: 5000 }, "2026-12-07", 0)).toEqual({ ok: true, cents: 100, descontoCents: 320 });
    expect(precoComCupom(2000, { ...base, value: 99 }, "2026-12-07", 0)).toEqual({ ok: true, cents: 200, descontoCents: 1800 });
    // Preço já abaixo do mínimo: não sobe o preço, só não dá desconto.
    expect(precoComCupom(80, base, "2026-12-07", 0)).toEqual({ ok: true, cents: 80, descontoCents: 0 });
  });

  it("recusa pausado, fora do período e esgotado", () => {
    expect(precoComCupom(420, { ...base, active: false }, "2026-12-07", 0)).toEqual({ ok: false, motivo: "pausado" });
    expect(precoComCupom(420, { ...base, starts_on: "2026-12-08" }, "2026-12-07", 0)).toEqual({ ok: false, motivo: "antes" });
    expect(precoComCupom(420, { ...base, ends_on: "2026-12-06" }, "2026-12-07", 0)).toEqual({ ok: false, motivo: "vencido" });
    expect(precoComCupom(420, { ...base, ends_on: "2026-12-07" }, "2026-12-07", 0).ok).toBe(true);
    expect(precoComCupom(420, { ...base, max_uses: 50 }, "2026-12-07", 50)).toEqual({ ok: false, motivo: "esgotado" });
    expect(precoComCupom(420, { ...base, max_uses: 50 }, "2026-12-07", 49).ok).toBe(true);
  });

  it("lê reais", () => {
    expect(reaisEmCentavos("1,50")).toBe(150);
    expect(reaisEmCentavos("R$ 2")).toBe(200);
    expect(reaisEmCentavos("1.000,00")).toBe(100000);
    expect(reaisEmCentavos("abc")).toBeNull();
    expect(descricaoDoDesconto({ kind: "valor", value: 150 })).toMatch(/1,50 de desconto/);
  });

  it("valida o formulário do painel", () => {
    const ok = cupomSchema.safeParse({ codigo: "nina10", tipo: "percentual", valor: "10%", campanha: "", inicio: "", fim: "2026-12-31", limite: "50", anotacao: "" });
    expect(ok.success && ok.data).toMatchObject({ codigo: "NINA10", value: 10, limite: 50, fim: "2026-12-31" });
    expect(cupomSchema.safeParse({ codigo: "NINA", tipo: "percentual", valor: "95", inicio: "", fim: "" }).success).toBe(false);
    expect(cupomSchema.safeParse({ codigo: "NINA", tipo: "valor", valor: "zero", inicio: "", fim: "" }).success).toBe(false);
    expect(cupomSchema.safeParse({ codigo: "x", tipo: "valor", valor: "1", inicio: "", fim: "" }).success).toBe(false);
    expect(cupomSchema.safeParse({ codigo: "NINA", tipo: "valor", valor: "1", inicio: "", fim: "", limite: "0" }).success).toBe(false);
    const v = cupomSchema.safeParse({ codigo: "DOIS", tipo: "valor", valor: "2,00", inicio: "", fim: "" });
    expect(v.success && v.data.value).toBe(200);
  });
});
