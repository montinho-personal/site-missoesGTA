import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fotoDoCarro, fotoDoPremio, PREMIOS_COM_FOTO, REFS_COM_CARRO } from "@/lib/premios";

describe("foto do prêmio", () => {
  it("a lista e a pasta têm as mesmas fotos", () => {
    const arquivos = readdirSync("public/arte/premios").filter((f) => f.endsWith(".webp")).map((f) => f.replace(/\.webp$/, "")).sort();
    expect([...PREMIOS_COM_FOTO].sort()).toEqual(arquivos);
  });
  it("foto grande: a lista e a pasta batem, e o alt diz o carro e o jogo", () => {
    expect([...REFS_COM_CARRO].sort()).toEqual(readdirSync("public/arte/carros").map((f) => f.replace(/\.webp$/, "")).sort());
    for (const r of REFS_COM_CARRO) expect(fotoDoCarro(r)!.alt).toContain("GTA 6");
    expect(fotoDoCarro("furia")).toBeNull();
  });
  it("só devolve foto para ficha que tem", () => {
    expect(fotoDoPremio("revista-1159")).toBe("/arte/premios/revista-1159.webp");
    expect(fotoDoPremio("blista-liv")).toBeNull();
    expect(fotoDoPremio(null)).toBeNull();
  });
});
