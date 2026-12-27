import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import ctas from "../content/seed/ctas.json";
import { appStory } from "../src/lib/app-story";
import { PIADAS_420, comPiada420, ehPreco420, piada420 } from "../src/lib/preco-420";
import { allStickyCopies } from "../src/lib/sticky-copy";

const brinca = /sim[,…]*\s*4,20|ntendedores|😏/i;

describe("a brincadeira do 4,20 (docs/30)", () => {
  it("só vale quando o preço é mesmo R$ 4,20", () => {
    for (const p of ["R$ 4,20", "R$\u00a04,20", "4,20"]) expect(ehPreco420(p), p).toBe(true);
    for (const p of ["R$ 14,20", "R$ 4,205", "R$ 9,90", "R$ 24,20", "", null, undefined]) expect(ehPreco420(p), String(p)).toBe(false);
    expect(piada420("R$ 9,90", "x")).toBe("");
  });
  it("a frase é sempre a mesma para a mesma ficha, e varia entre as fichas", () => {
    expect(piada420("R$ 4,20", "gta6-papagaio")).toBe(piada420("R$ 4,20", "gta6-papagaio"));
    expect(new Set(Array.from({ length: 60 }, (_, i) => piada420("R$ 4,20", `ficha-${i}`))).size).toBe(PIADAS_420.length);
  });
  it("completa o texto do painel uma vez só e não mexe em quem não cita o preço", () => {
    const t = comPiada420("Mapa e vídeo. R$ 4,20, uma vez só.");
    expect(t).toMatch(brinca);
    expect(comPiada420(t)).toBe(t);
    expect(comPiada420("O app mostra a porta.")).toBe("O app mostra a porta.");
    expect(comPiada420("Agora por R$ 9,90.")).toBe("Agora por R$ 9,90.");
  });
  it("toda chamada do app e todo texto da barra que cita o preço brinca com ele", () => {
    for (const c of ctas as { key: string; body: string }[]) if (/4,20/.test(c.body)) expect(comPiada420(c.body), c.key).toMatch(brinca);
    for (const s of allStickyCopies()) if (/4,20/.test(s.line)) expect(s.line, s.context).toMatch(brinca);
  });
  it("nenhum texto novo do site mostra R$ 4,20 sem a brincadeira", () => {
    // De fora, de propósito: painel interno, banco, valores padrão e o título do vídeo que está no YouTube.
    const fora = [/src\/app\/admin\//, /src\/server\//, /src\/lib\/(trailer|app-config|preco-420|app-story)\.ts$/];
    const arquivos = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? arquivos(p) : /\.tsx?$/.test(p) ? [p] : []; });
    const falhas = arquivos("src").filter((p) => !fora.some((r) => r.test(p))).flatMap((p) => readFileSync(p, "utf8").split("\n").map((l, i) => ({ l, onde: `${p}:${i + 1}` })))
      .filter(({ l }) => /R\$\s?4,20/.test(l) && !brinca.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l) && !/\?\?\s*"R\$ 4,20"/.test(l)).map((x) => x.onde);
    expect(falhas).toEqual([]);
  });
});

describe("assinatura da marca", () => {
  it("a assinatura nova convive com a dos títulos", () => {
    expect(appStory.signature).toBe("A gente passa a visão. O corre é contigo.");
    expect(appStory.tagline).toBe("O segredo a gente revela. A aventura é você quem vive.");
  });
});
