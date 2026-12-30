import { existsSync, statSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import { ALTURA_COMPARTILHAR, ARTES_RESUMO, caminhoDaArte, caminhoDeCompartilhar, LADO, maisNova } from "../src/lib/artes-resumo";

const artigos = new Map([...entries, ...radar].map((e) => [e.id, e as { id: string; kind?: string; body_md?: string; direct_answer?: string | null; title: string; summary?: string | null }]));
const lista = Object.entries(ARTES_RESUMO);
const disco = (c: string) => `public${c.split("?")[0]}`;

describe("artes-resumo dos artigos", () => {
  it("toda chave é um artigo que existe, e nenhum arquivo se repete", () => {
    for (const [id] of lista) expect(artigos.get(id)?.kind, id).toBe("guia");
    expect(new Set(lista.map(([, a]) => a.arquivo)).size).toBe(lista.length);
  });
  it.each(lista)("%s: nome de arquivo limpo, alt que descreve e textos curtos", (_id, a) => {
    expect(a.arquivo).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(a.arquivo).toContain("gta-6");
    expect(a.alt.length).toBeGreaterThan(60); expect(a.alt.length).toBeLessThanOrEqual(210);
    expect(a.alt).not.toMatch(/^(imagem|foto|arte) d/i);
    expect([5, 6]).toContain(a.itens.length); expect(a.link).toHaveLength(3);
    expect(existsSync(a.fundo), a.fundo).toBe(true);
  });
  // A arte não pode dizer número que o artigo não diz. Os que são soma nossa ficam nesta lista, com a conta.
  const CONTAS: Record<string, string[]> = {
    "gta6-base-jump": ["21"], // 7 + 7 + 3 + 4
    "gta6-cabelos-e-barbas": [], "gta6-garagens": [], "gta6-relogios-de-luxo": [],
  };
  it.each(lista)("%s: os números dos quadros com três dígitos ou mais e as porcentagens estão no artigo", (id, a) => {
    const e = artigos.get(id)!, texto = `${e.title} ${e.direct_answer} ${e.summary} ${e.body_md}`;
    const numeros = [...a.itens.map((i) => `${i.n} ${i.t} ${i.d}`), a.titulo, ...a.link.map((l) => l[0])].join(" ").match(/\d+(?:[.,]\d+)*%?/g) ?? [];
    const faltam = numeros.filter((n) => (n.length > 2 || n.endsWith("%")) && !texto.includes(n) && !(CONTAS[id] ?? []).includes(n));
    expect(faltam).toEqual([]);
  });
  it("as somas fecham", () => {
    const soma = (id: string, ate: number) => ARTES_RESUMO[id].itens.slice(0, ate).reduce((s, i) => s + parseInt(i.n), 0);
    expect(soma("gta6-base-jump", 5)).toBe(25); expect(soma("gta6-tatuagens-secretas", 3)).toBe(17); expect(soma("gta6-cabelos-e-barbas", 4)).toBe(28);
    expect(soma("gta6-garagens", 4)).toBe(21); expect(soma("gta6-como-fazer-100", 4)).toBe(100); expect(soma("gta6-relogios-de-luxo", 6)).toBe(34);
  });
  it.each(lista)("%s: os dois arquivos existem, no tamanho certo e leves", async (_id, a) => {
    for (const [c, h, max] of [[caminhoDaArte(a), LADO, 200], [caminhoDeCompartilhar(a), ALTURA_COMPARTILHAR, 200]] as const) {
      const m = await sharp(disco(c)).metadata();
      expect([m.width, m.height]).toEqual([LADO, h]);
      expect(statSync(disco(c)).size / 1024).toBeLessThan(max);
    }
  });
  it("a data da página é a mais nova entre o texto e a arte", () => {
    const a = lista[0][1];
    expect(maisNova("2026-12-01T10:00:00.000Z", a)).toBe(a.data);
    expect(maisNova("2027-01-05T10:00:00.000Z", a)).toBe("2027-01-05T10:00:00.000Z");
    expect(maisNova("2026-12-01T10:00:00.000Z", null)).toBe("2026-12-01T10:00:00.000Z");
  });
});
