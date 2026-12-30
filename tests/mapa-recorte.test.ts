import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { paraMapa, QUADRO, recorteDoMapa } from "@/lib/mapa-recorte";

describe("recorte do mapa em volta do pino", () => {
  it("usa a mesma conta do app, na metade do tamanho", () => {
    expect(paraMapa(0, 0)).toEqual({ x: 4049.69 / 2, y: 4054.09 / 2 });
    expect(paraMapa(1000, 1000).y).toBeLessThan(paraMapa(0, 0).y);
  });
  it("cobre o quadro inteiro com ladrilhos que existem, e o pino cai no lugar marcado", () => {
    for (const c of [{ x: -4318, y: 2006 }, { x: 642, y: 1052 }, { x: -50, y: 3600 }, { x: 0, y: 0 }]) {
      const pecas = recorteDoMapa(c)!;
      expect(pecas.length).toBeGreaterThan(0);
      expect(pecas.length).toBeLessThanOrEqual(4);
      for (const p of pecas) expect(existsSync(`public${p.src}`), p.src).toBe(true);
      expect(Math.min(...pecas.map((p) => p.left))).toBeLessThanOrEqual(0);
      expect(Math.min(...pecas.map((p) => p.top))).toBeLessThanOrEqual(0);
    }
    expect(QUADRO.pinoY).toBeGreaterThan(0.5);
  });
  it("ponto fora do mapa não ganha recorte", () => {
    expect(recorteDoMapa({ x: 99999, y: 0 })).toBeNull();
    expect(recorteDoMapa({ x: 0, y: -99999 })).toBeNull();
  });
});
