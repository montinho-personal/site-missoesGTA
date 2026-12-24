import { describe, expect, it } from "vitest";
import { origemDoEndereco } from "@/lib/attribution";
import { caminhoPorOrigem, chegouPelosStories, chaveDaVisita, rotuloDaOrigem, visitaDoEndereco, visitaSchema } from "@/lib/visitas";

describe("visitas por link rastreável", () => {
  it("lê o link do YouTube da descrição do vídeo", () => {
    const p = new URLSearchParams("utm_source=youtube&utm_medium=video&utm_campaign=torre-badger");
    expect(visitaDoEndereco(p, "/gta-6/armas-e-itens/torre-badger/")).toEqual({
      utm_source: "youtube", utm_medium: "video", utm_campaign: "torre-badger", landing: "/gta-6/armas-e-itens/torre-badger/",
    });
  });

  it("padroniza maiúsculas e aceita link sem meio nem campanha", () => {
    const v = visitaDoEndereco(new URLSearchParams("utm_source=Instagram"), "/");
    expect(v).toEqual({ utm_source: "instagram", utm_medium: "", utm_campaign: "", landing: "/" });
  });

  it("não conta visita sem utm_source", () => {
    expect(visitaDoEndereco(new URLSearchParams("utm_campaign=natal"), "/")).toBeNull();
    expect(visitaDoEndereco(new URLSearchParams(""), "/")).toBeNull();
  });

  it("recusa texto estranho, longo demais ou página fora do site", () => {
    expect(visitaSchema.safeParse({ utm_source: "<script>", landing: "/" }).success).toBe(false);
    expect(visitaSchema.safeParse({ utm_source: "a".repeat(61), landing: "/" }).success).toBe(false);
    expect(visitaSchema.safeParse({ utm_source: "youtube", landing: "https://outro.site/" }).success).toBe(false);
    expect(visitaSchema.safeParse({ utm_source: "youtube", landing: "/x?y=1" }).success).toBe(false);
  });

  it("conta uma vez por aba e mostra a origem curta", () => {
    const v = { utm_source: "youtube", utm_medium: "video", utm_campaign: "caranguejo", landing: "/gta-6/dinheiro/caranguejo/" };
    expect(chaveDaVisita(v)).toBe("gs:visita:youtube|video|caranguejo|/gta-6/dinheiro/caranguejo/");
    expect(rotuloDaOrigem(v)).toBe("youtube / video");
    expect(rotuloDaOrigem({ utm_source: "instagram", utm_medium: "" })).toBe("instagram");
  });
  it("chegada no app ganha a marca app: e a de qualquer outro lugar fica como veio", () => {
    expect(caminhoPorOrigem("https://app.missoessecretasgta.com.br", "/s/murais-1010")).toBe("app:/s/murais-1010");
    expect(caminhoPorOrigem("https://missoessecretasgta.com.br", "/app/")).toBe("/app/");
    expect(caminhoPorOrigem("https://outro.site", "/app/")).toBe("/app/");
    expect(caminhoPorOrigem(null, "/")).toBe("/");
  });

  it("abre o spoiler só para quem chega pelos Stories do Instagram", () => {
    expect(chegouPelosStories(new URLSearchParams("utm_source=instagram&utm_medium=stories&utm_campaign=alvan-west"))).toBe(true);
    expect(chegouPelosStories(new URLSearchParams("utm_source=Instagram&utm_medium=Stories"))).toBe(true);
    expect(chegouPelosStories(new URLSearchParams("utm_source=instagram&utm_medium=bio"))).toBe(false);
    expect(chegouPelosStories(new URLSearchParams("utm_source=instagram&utm_medium=reels"))).toBe(false);
    expect(chegouPelosStories(new URLSearchParams("utm_source=youtube&utm_medium=stories"))).toBe(false);
    expect(chegouPelosStories(new URLSearchParams(""))).toBe(false);
  });

  it("tira a origem da compra só do endereço, e só quando é link de campanha", () => {
    expect(origemDoEndereco(new URLSearchParams("utm_source=instagram&utm_medium=bio&utm_campaign=perfil"), "/app/", "2026-12-24T23:10:00.000Z"))
      .toEqual({ utm_source: "instagram", utm_medium: "bio", utm_campaign: "perfil", landing: "/app/", at: "2026-12-24" });
    expect(origemDoEndereco(new URLSearchParams("fbclid=abc"), "/app/", "2026-12-24")).toMatchObject({ fbclid: "abc" });
    expect(origemDoEndereco(new URLSearchParams(""), "/app/", "2026-12-24")).toBeNull();
    expect(origemDoEndereco(new URLSearchParams("aba=sessao"), "/app/", "2026-12-24")).toBeNull();
    expect(origemDoEndereco(new URLSearchParams("utm_source=" + "x".repeat(300)), "/app/", "2026-12-24")?.utm_source).toHaveLength(120);
  });
});
