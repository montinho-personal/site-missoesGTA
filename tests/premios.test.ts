import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fotoDoPremio, PREMIOS_COM_FOTO } from "@/lib/premios";

describe("foto do prêmio", () => {
  it("a lista e a pasta têm as mesmas fotos", () => {
    const arquivos = readdirSync("public/arte/premios").filter((f) => f.endsWith(".webp")).map((f) => f.replace(/\.webp$/, "")).sort();
    expect([...PREMIOS_COM_FOTO].sort()).toEqual(arquivos);
  });
  it("só devolve foto para ficha que tem", () => {
    expect(fotoDoPremio("revista-1159")).toBe("/arte/premios/revista-1159.webp");
    expect(fotoDoPremio("blista-liv")).toBeNull();
    expect(fotoDoPremio(null)).toBeNull();
  });
});
