import { describe, expect, it } from "vitest";
import entries from "../content/seed/entries.json";
import radar from "../content/seed/radar-entries.json";
import dicas from "../content/seed/tips-entries.json";
import { enderecoDoReel, REELS_DO_CANAL } from "../src/lib/reels-do-canal";
import { parseVideoUrl } from "../src/lib/video-url";

describe("Reels do canal nas fichas", () => {
  const ids = new Set([...entries, ...radar, ...dicas].map((e) => e.id));
  const codigos = Object.values(REELS_DO_CANAL).flat().map((r) => r.codigo);
  it("toda chave é uma ficha que existe", () => expect(Object.keys(REELS_DO_CANAL).filter((id) => !ids.has(id))).toEqual([]));
  it("nenhum Reel repetido e todo endereço é de Reel", () => {
    expect(new Set(codigos).size).toBe(codigos.length);
    for (const c of codigos) expect(parseVideoUrl(enderecoDoReel(c))).toMatchObject({ platform: "instagram", id: c });
  });
  it("mais de um Reel na mesma ficha: cada um diz o que é", () => {
    for (const lista of Object.values(REELS_DO_CANAL)) if (lista.length > 1) for (const r of lista) expect(r.rotulo).toBeTruthy();
  });
});
