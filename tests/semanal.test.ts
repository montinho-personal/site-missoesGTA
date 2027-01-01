import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EDICOES, edicaoDaVez, semanalEmail } from "@/lib/semanal";

const fichas = JSON.parse(readFileSync("content/seed/entries.json", "utf8")) as { app_ref: string | null }[];
const liberada = { ...EDICOES[0], dia: "2027-01-02", liberado: true };

describe("e-mail semanal", () => {
  it("todo arquivo de edição está na lista, com missões e imagens que existem", () => {
    expect(EDICOES.map((e) => `${e.dia}.json`).sort()).toEqual(readdirSync("content/semanal").sort());
    for (const e of EDICOES) {
      for (const r of [e.carro.ref, ...e.missoes.map((m) => m.ref)]) expect(fichas.some((f) => f.app_ref === r), r).toBe(true);
      for (const i of [e.carro.imagem, e.video.imagem]) expect(existsSync(`public${i}`), i).toBe(true);
    }
  });
  it("edição não liberada nunca sai", () => {
    expect(edicaoDaVez(new Date("2027-01-02T15:00:00Z"), [{ ...liberada, liberado: false }])).toBeNull();
  });
  it("edição liberada sai no dia e no seguinte, das 9h às 21h de Brasília", () => {
    const sai = (d: string) => Boolean(edicaoDaVez(new Date(d), [liberada]));
    expect(["2027-01-02T12:00:00Z", "2027-01-02T23:59:00Z", "2027-01-03T12:00:00Z"].map(sai)).toEqual([true, true, true]);
    expect(["2027-01-02T11:59:00Z", "2027-01-03T00:00:00Z", "2027-01-01T15:00:00Z", "2027-01-04T15:00:00Z"].map(sai)).toEqual([false, false, false, false]);
  });
  it("o preço sai inteiro, sem quebrar a linha", () => {
    expect(semanalEmail(liberada, "https://x.test/", "https://app.test").html).toContain("paga US$&nbsp;30.000;");
  });
  it("tem o link de sair da lista, no HTML e no texto", () => {
    const m = semanalEmail(liberada, "https://x.test/sair-da-lista/?t=abc", "https://app.test");
    for (const c of [m.html, m.text]) { expect(c).toContain("https://x.test/sair-da-lista/?t=abc"); expect(c).toContain("não oficial"); }
  });
});
