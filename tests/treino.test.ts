import { describe, expect, it } from "vitest";
import { campanhaDoTreino, montinhoUrl } from "@/lib/treino";

describe("link para o site do Montinho", () => {
  it("aparece nas dicas do Treino de Leonida e no artigo de Fitness", () => {
    expect(campanhaDoTreino({ id: "gta6-dica-mira", tags: ["gta6", "treino-de-leonida"] })).toBe("treino_de_leonida");
    expect(campanhaDoTreino({ id: "gta6-fitness", tags: [] })).toBe("fitness");
  });
  it("não aparece nas outras páginas", () => {
    expect(campanhaDoTreino({ id: "gta6-pesca", tags: ["gta6"] })).toBeNull();
    expect(campanhaDoTreino({ id: "gta6-pesca", tags: null })).toBeNull();
  });
  it("leva a etiqueta de origem", () => {
    expect(montinhoUrl("dica", "fitness")).toBe("https://montinhopersonal.com.br/?utm_source=missoessecretasgta&utm_medium=dica&utm_campaign=fitness");
  });
});
