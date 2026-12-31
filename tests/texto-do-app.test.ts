import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { semInterno, temInterno } from "@/lib/texto-do-app";

describe("texto que vem do app", () => {
  it("troca a anotação interna por texto de leitor", () => {
    expect(semInterno("Segundo o reel que o Montinho mandou em 29/12: abre.")).toBe("Segundo um vídeo em rede social: abre.");
    expect(semInterno("Segundo um reel que você mandou em 17/12 (vídeo é pista), o painel")).toBe("Segundo um vídeo em rede social (vídeo é pista), o painel");
    expect(semInterno("O reel do Montinho de 17/12 mostra")).toBe("Um vídeo em rede social mostra");
  });
  it("nenhuma ficha importada publica anotação interna", () => {
    const fichas = JSON.parse(readFileSync("content/seed/entries.json", "utf8")) as { id: string }[];
    expect(fichas.filter((f) => temInterno(JSON.stringify(f))).map((f) => f.id)).toEqual([]);
  });
});
