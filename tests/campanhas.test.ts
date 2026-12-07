import { describe, expect, it } from "vitest";
import { campanhaSchema, idDaCampanha, linkDaCampanha, nomeDoCanal, pessoaSchema, situacaoDaCampanha } from "@/lib/campanhas";

describe("campanhas", () => {
  it("gera o id do utm sem acento nem espaço", () => {
    expect(idDaCampanha("Nina Gamer — Dezembro!")).toBe("nina-gamer-dezembro");
    expect(idDaCampanha("Promoção de Natal 2026")).toBe("promocao-de-natal-2026");
  });

  it("valida o formulário", () => {
    const ok = campanhaSchema.safeParse({ nome: "Nina Gamer", canal: "influenciador", inicio: "2026-12-07", fim: "", anotacao: "" });
    expect(ok.success && ok.data).toMatchObject({ nome: "Nina Gamer", canal: "influenciador", inicio: "2026-12-07", fim: null });
    expect(campanhaSchema.safeParse({ nome: "ab", canal: "instagram", inicio: "", fim: "" }).success).toBe(false);
    expect(campanhaSchema.safeParse({ nome: "!!!", canal: "instagram", inicio: "", fim: "" }).success).toBe(false);
    expect(campanhaSchema.safeParse({ nome: "Natal", canal: "orkut", inicio: "", fim: "" }).success).toBe(false);
    const datas = campanhaSchema.safeParse({ nome: "Natal", canal: "instagram", inicio: "2026-12-20", fim: "2026-12-10" });
    expect(datas.success).toBe(false);
  });

  it("monta o link com a campanha marcada", () => {
    expect(linkDaCampanha("https://missoessecretasgta.com.br", { id: "nina-gamer", canal: "influenciador" }))
      .toBe("https://missoessecretasgta.com.br/app/?utm_source=influenciador&utm_medium=campanha&utm_campaign=nina-gamer");
  });

  it("diz a situação pelo período, com a data de quem chama", () => {
    expect(situacaoDaCampanha({ inicio: "2026-12-10", fim: null }, "2026-12-07")).toBe("agendada");
    expect(situacaoDaCampanha({ inicio: null, fim: "2026-12-06" }, "2026-12-07")).toBe("encerrada");
    expect(situacaoDaCampanha({ inicio: "2026-12-01", fim: "2026-12-07" }, "2026-12-07")).toBe("ativa");
    expect(nomeDoCanal("tiktok")).toBe("TikTok");
    expect(nomeDoCanal(null)).toBe("Sem canal");
  });

  it("libera pessoa só com e-mail válido", () => {
    const p = pessoaSchema.safeParse({ nome: "João", email: "Joao@Exemplo.com", tel: "(11) 98765-4321", campanha: "", duracao: "0", anotacao: "" });
    expect(p.success && p.data).toMatchObject({ email: "joao@exemplo.com", tel: "11987654321" });
    expect(pessoaSchema.safeParse({ email: "sem-arroba" }).success).toBe(false);
    expect(pessoaSchema.safeParse({ email: "a@b.com", duracao: "5" }).success).toBe(false);
  });
});
