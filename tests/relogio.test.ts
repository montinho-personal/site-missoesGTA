import { describe, expect, it } from "vitest";
import { temRelogio } from "@/lib/relogio";

describe("filtro de relógios", () => {
  it("acha relógio na recompensa, na etiqueta ou no título", () => {
    expect(temRelogio({ reward: "Cofre e dinheiro solto, escopeta e relógio de luxo" })).toBe(true);
    expect(temRelogio({ reward: "Cofre", tags: ["relógio"] })).toBe(true);
    expect(temRelogio({ reward: null, title: "Relógios de luxo de Vespucci Island" })).toBe(true);
  });
  it("não confunde com outras palavras", () => {
    expect(temRelogio({ reward: "Fuzil e carro", tags: ["relojoaria-fake"], title: "Watson Bay" })).toBe(false);
    expect(temRelogio({})).toBe(false);
  });
});
