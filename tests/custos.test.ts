import { describe, expect, test } from "vitest";
import { custoAviso, custoCurto, custoTexto, custosDoCarro, precoDaArma, venderOuFicar } from "@/lib/custos";
const L = (s: string) => `## Bom saber\n${s}`;
describe("quanto custa ficar com o prêmio", () => {
  test("duas fontes iguais: um valor só, dito como confirmado", () => {
    const c = custosDoCarro(L("- Ficha técnica: venda US$ 19.900; registro US$ 59.900; rastreador avançado (fonte: a)\n- Ficha técnica: velocidade 8,9; venda US$ 19.900; registro US$ 59.900 (fonte: b)"), null, true)!;
    expect(c.registro).toEqual({ min: 59900, max: 59900, fontes: 2 }); expect(custoAviso(c.registro!)).toContain("2 fontes");
    expect(venderOuFicar(c)).toContain("US$ 40.000"); expect(custoCurto(c)).toBe("Registro: US$ 59.900 · Venda: US$ 19.900");
  });
  test("fontes diferentes: mostra os dois valores e avisa; não dá veredito", () => {
    const c = custosDoCarro(L("- Ficha técnica: venda US$ 15.050; registro US$ 31.400 (fonte: a)\n- Ficha técnica: venda US$ 7.100; registro US$ 31.400 (fonte: b)"), null, true)!;
    expect(custoTexto(c.venda!)).toBe("US$ 7.100 a US$ 15.050"); expect(custoAviso(c.venda!)).toContain("verificação"); expect(venderOuFicar(c)).toBeNull();
  });
  test("ficha com vários carros usa só o catálogo; registro zero não vira de graça", () => {
    const linha = L("- Ficha técnica: venda US$ 1.000; registro US$ 2.000 (fonte: a)");
    expect(custosDoCarro(linha, null, false)).toBeNull();
    expect(custosDoCarro(linha, { registro: { min: 5, max: 5, umaFonte: true } as never, venda: null }, false)!.registro).toEqual({ min: 5, max: 5, fontes: 1 });
    expect(custosDoCarro(L("- Ficha técnica: registro US$ 0; rastreador não (fonte: a)"), null, true)).toBeNull();
  });
  test("arma: preço dela, ou o da versão comum dito como tal", () => {
    const k = (nome: string, v?: string) => ({ nome, detalhes: v ? [{ rotulo: "Preço", valor: v }] : [] });
    expect(precoDaArma(k("Klose K17", "$1,975"), [])).toEqual({ proprio: 1975, comum: null });
    expect(precoDaArma(k("EJ's K17"), [k("EJ's K17"), k("Nite", "$2,050"), k("Klose K17", "$975")])).toEqual({ proprio: null, comum: { nome: "Klose K17", valor: 975 } });
  });
});
