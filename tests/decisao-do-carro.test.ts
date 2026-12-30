import { describe, expect, it } from "vitest";
import { diferenca, type ItemComparavel } from "@/lib/comparador";
import { decidir, sugestoesMelhores } from "@/lib/decisao-do-carro";

const item = (id: string, n: number, classe = "Sedã"): ItemComparavel => ({ id, nome: id.toUpperCase(), classe, notas: { velocidade: n, aceleracao: n, asfalto: n, foraDeEstrada: n, resistencia: n }, conferencia: "uma_fonte", detalhes: [], fontes: [] });
const v = (min: number, max = min, fontes = 2) => ({ min, max, fontes });
const A = item("a", 8), B = item("b", 6), C = item("c", 9), D = item("d", 9.5, "Van");

describe("diferença por nota", () => {
  it("diz quem está na frente e por quanto, empate e falta de par", () => {
    expect(diferenca([B, A], "velocidade")).toMatchObject({ lider: { id: "a" }, valor: 2 });
    expect(diferenca([A, A], "velocidade")).toEqual({ lider: null, valor: 0 });
    expect(diferenca([A], "velocidade")).toBeNull();
  });
});
describe("qual ficar, registrar e vender", () => {
  const por = (c: Parameters<typeof decidir>[2], l = [A, B]) => Object.fromEntries(decidir(l, "veiculos", c).map((r) => [r.id, r]));
  it("escolhe pela média, pelo registro menor e pela venda maior", () => {
    const r = por({ a: { registro: v(500), venda: v(100) }, b: { registro: v(200), venda: v(900, 900, 1) } });
    expect([r.ficar.escolhido, r.registrar.escolhido, r.vender.escolhido]).toEqual(["a", "b", "b"]);
    expect(r.registrar.frase).toContain("US$ 300 mais barato que A");
    expect(r.vender.valores).toContain("B: US$ 900 (uma fonte só, em verificação)");
  });
  it("não escolhe sem preço, com faixas que se cruzam ou em empate", () => {
    const r = por({ a: { registro: v(100, 300), venda: null }, b: { registro: v(200), venda: v(900) } });
    expect(r.registrar.escolhido).toBeNull(); expect(r.registrar.frase).toContain("não cravamos");
    expect(r.vender.escolhido).toBeNull(); expect(r.vender.frase).toContain("a venda de A");
    expect(por({ a: { registro: v(5), venda: v(5) }, b: { registro: v(5), venda: v(5) } }).vender.escolhido).toBeNull();
  });
  it("arma e item sozinho não têm decisão", () => { expect(decidir([A], "veiculos", {})).toEqual([]); expect(decidir([A, B], "armas", {})).toEqual([]); });
});
describe("sugestões melhores", () => {
  it("só da mesma classe e só quem passa do melhor escolhido", () => {
    expect(sugestoesMelhores([A, B], [A, B, C, D], "veiculos", "velocidade").map((s) => [s.item.id, s.ganho])).toEqual([["c", 1]]);
    expect(sugestoesMelhores([C], [A, B, C, D], "veiculos", "media")).toEqual([]);
  });
});
