import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { FICHAS_DE_ANIMAIS, ehDeAnimal } from "@/lib/animais";

const ler = (p: string) => JSON.parse(fs.readFileSync(p, "utf8")) as { id: string; workflow_status: string }[];
const fichas = [...ler("content/seed/entries.json"), ...ler("content/seed/radar-entries.json")].filter((e) => e.workflow_status === "publicado");

describe("botão Animais", () => {
  it("toda página da lista está publicada e fala de um bicho", () => {
    expect(FICHAS_DE_ANIMAIS.size).toBe(17);
    for (const id of FICHAS_DE_ANIMAIS) {
      const e = fichas.find((x) => x.id === id);
      expect(e, id).toBeTruthy();
      expect(JSON.stringify(e), id).toMatch(/anima|bicho|jacar|crocodil|gato|cachorr|urso|tubar|vaca|papagaio|monstro|skunk|peixe|pesca|caça/i);
    }
  });
  it("carcaça de carro e caça de avião ficam de fora", () => {
    expect(ehDeAnimal({ id: "gta6-mile-zero" })).toBe(false);
    expect(ehDeAnimal({ id: "gta6-mamba-gt-wyman" })).toBe(false);
  });
});
