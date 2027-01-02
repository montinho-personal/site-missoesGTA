import { describe, expect, it } from "vitest";
import { acessoSchema, nomeDaOrigem, origemDoAcesso, origemDoSite, secaoDaPagina } from "@/lib/acessos";
import { baldeDoDia, baldes, enderecoDoRelatorio, lerFiltros, montarRelatorio, nomeDaOrigemDaVenda, periodoDoBalde, rotuloDoBalde, taxaDe, variacao, type Dados } from "@/lib/relatorios";

describe("contador de acessos do site", () => {
  it("aceita só página e origem limpas", () => {
    expect(acessoSchema.parse({ pagina: "/GTA-6/Veiculos?utm_source=x#a", visita: true, source: "Instagram", medium: "bio" })).toEqual({ pagina: "/gta-6/veiculos/", visita: true, source: "instagram", medium: "bio" });
    expect(acessoSchema.parse({ pagina: "/", visita: "sim", source: "<x>", medium: 3 })).toEqual({ pagina: "/", visita: false, source: "", medium: "" });
    expect(acessoSchema.safeParse({ pagina: "https://outro.com/" }).success).toBe(false);
    expect(acessoSchema.safeParse({ pagina: "/<script>/" }).success).toBe(false);
    expect(acessoSchema.safeParse({ pagina: `/${"a".repeat(200)}/` }).success).toBe(false);
  });
  it("descobre a origem: link rastreado, anúncio, busca, rede, IA, outro site e direto", () => {
    const p = (s: string) => new URLSearchParams(s);
    expect(origemDoAcesso(p("utm_source=Instagram&utm_medium=Stories"), "l.instagram.com")).toEqual({ source: "instagram", medium: "stories" });
    expect(origemDoAcesso(p("gclid=1"), "www.google.com")).toEqual({ source: "google-ads", medium: "" });
    expect(origemDoAcesso(p("fbclid=1"), "")).toEqual({ source: "instagram-ou-facebook", medium: "" });
    expect(origemDoSite("www.google.com.br")).toEqual({ source: "google", medium: "organico" });
    expect(origemDoSite("l.instagram.com")).toEqual({ source: "instagram", medium: "sem-link" });
    expect(origemDoSite("chatgpt.com")).toEqual({ source: "ia", medium: "chatgpt" });
    expect(origemDoSite("gemini.google.com")).toEqual({ source: "ia", medium: "gemini" });
    expect(origemDoSite("www.mercadopago.com.br")).toEqual({ source: "pagamento", medium: "volta" });
    expect(origemDoSite("app.missoessecretasgta.com.br")).toEqual({ source: "app", medium: "" });
    expect(origemDoSite("missoessecretasgta.com.br")).toEqual({ source: "", medium: "" });
    expect(origemDoSite("Blog.Exemplo.com")).toEqual({ source: "outro-site", medium: "blog.exemplo.com" });
    expect(origemDoSite("")).toEqual({ source: "", medium: "" });
  });
  it("dá nome de gente às origens e separa as partes do site", () => {
    expect(nomeDaOrigem({ source: "", medium: "" })).toBe("Direto ou não identificado");
    expect(nomeDaOrigem({ source: "google", medium: "organico" })).toBe("Google (busca)");
    expect(nomeDaOrigem({ source: "instagram", medium: "bio" })).toBe("instagram / bio");
    expect(nomeDaOrigem({ source: "instagram", medium: "sem-link" })).toBe("Instagram, sem link rastreado");
    expect(nomeDaOrigem({ source: "email", medium: "semanal" })).toBe("Nosso e-mail (semanal)");
    expect(secaoDaPagina("/")).toBe("/");
    expect(secaoDaPagina("/app/acesso/")).toBe("/app/");
    expect(secaoDaPagina("/gta-6/veiculos/penumbra/")).toBe("/gta-6/veiculos/");
    expect(secaoDaPagina("/gta-6/")).toBe("/gta-6/");
  });
});

describe("relatórios do painel", () => {
  const HOJE = "2027-01-02";
  it("lê o período, com padrão de 30 dias e agrupamento automático", () => {
    const f = lerFiltros({}, HOJE, "2026-12-03");
    expect([f.periodo, f.de, f.ate, f.antDe, f.antAte, f.grupo, f.metrica]).toEqual(["30", "2026-12-04", HOJE, "2026-11-04", "2026-12-03", "dia", "vendas"]);
    expect(lerFiltros({ periodo: "hoje" }, HOJE, HOJE)).toMatchObject({ de: HOJE, ate: HOJE, antDe: "2027-01-01", antAte: "2027-01-01" });
    expect(lerFiltros({ periodo: "mes-passado" }, HOJE, HOJE)).toMatchObject({ de: "2026-12-01", ate: "2026-12-31" });
    expect(lerFiltros({ periodo: "mes" }, HOJE, HOJE)).toMatchObject({ de: "2027-01-01", ate: HOJE });
    expect(lerFiltros({ periodo: "90" }, HOJE, HOJE).grupo).toBe("semana");
    expect(lerFiltros({ periodo: "tudo" }, HOJE, "2026-06-01")).toMatchObject({ de: "2026-06-01", grupo: "mes" });
    expect(lerFiltros({ periodo: "90", grupo: "mes" }, HOJE, HOJE).grupo).toBe("mes");
  });
  it("datas escolhidas: conserta ordem trocada, futuro e lixo", () => {
    expect(lerFiltros({ periodo: "datas", de: "2026-12-20", ate: "2026-12-25" }, HOJE, HOJE)).toMatchObject({ de: "2026-12-20", ate: "2026-12-25", antDe: "2026-12-14", antAte: "2026-12-19" });
    expect(lerFiltros({ periodo: "datas", de: "2027-03-01", ate: "2027-05-01" }, HOJE, HOJE)).toMatchObject({ de: HOJE, ate: HOJE });
    expect(lerFiltros({ periodo: "datas", de: "x", ate: "2026-13-45" }, HOJE, HOJE)).toMatchObject({ ate: HOJE });
    expect(lerFiltros({ periodo: "x", metrica: "y", pagamento: "boleto", secao: "<a>", grupo: "ano" }, HOJE, HOJE)).toMatchObject({ periodo: "30", metrica: "vendas", pagamento: "", secao: "", grupo: "dia" });
  });
  it("agrupa por dia, semana (de segunda a domingo) e mês", () => {
    expect(baldeDoDia("2027-01-02", "semana")).toBe("2026-12-28");
    expect(baldeDoDia("2026-12-28", "semana")).toBe("2026-12-28");
    expect(baldeDoDia("2027-01-03", "semana")).toBe("2026-12-28");
    expect(baldeDoDia("2027-01-02", "mes")).toBe("2027-01-01");
    expect(baldes("2026-12-30", "2027-01-02", "dia")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(baldes("2026-12-20", "2027-01-02", "semana")).toEqual(["2026-12-14", "2026-12-21", "2026-12-28"]);
    expect(baldes("2026-11-15", "2027-01-02", "mes")).toEqual(["2026-11-01", "2026-12-01", "2027-01-01"]);
    expect([rotuloDoBalde("2026-12-28", "semana"), rotuloDoBalde("2027-01-01", "mes"), rotuloDoBalde("2027-01-02", "dia")]).toEqual(["sem. 28/12", "jan/27", "02/01"]);
    expect([periodoDoBalde("2026-12-28", "semana"), periodoDoBalde("2027-01-01", "mes")]).toEqual(["28/12 a 03/01", "jan de 2027"]);
  });
  const dados: Dados = {
    vendas: [
      { dia: "2027-01-02", hora: 13, cents: 420, origem: "instagram / bio", pix: true },
      { dia: "2027-01-01", hora: 3, cents: 420, origem: "instagram / bio", pix: false },
      { dia: "2027-01-01", hora: 16, cents: 420, origem: "Direto ou não identificado", pix: true },
      { dia: "2026-12-25", hora: 10, cents: 420, origem: "instagram / bio", pix: true }, // período anterior
      { dia: "2026-11-01", hora: 10, cents: 420, origem: "instagram / bio", pix: true }, // fora de tudo
    ],
    acessos: [
      { dia: "2027-01-02", pagina: "/app/", origem: "instagram / bio", visitas: 10, paginas: 12 },
      { dia: "2027-01-02", pagina: "/gta-6/veiculos/penumbra/", origem: "Google (busca)", visitas: 3, paginas: 5 },
      { dia: "2026-12-26", pagina: "/", origem: "Google (busca)", visitas: 2, paginas: 2 },
    ],
    app: [{ dia: "2027-01-02", origem: "instagram / bio", total: 30 }, { dia: "2027-01-01", origem: "Direto ou não identificado", total: 10 }],
  };
  it("soma o período, compara com o anterior e quebra por origem, página, pagamento, hora e dia da semana", () => {
    const r = montarRelatorio(dados, lerFiltros({ periodo: "7" }, HOJE, "2026-11-01"));
    expect(r.total).toMatchObject({ vendas: 3, receita: 1260, visitas: 13, paginas: 17, app: 40 });
    expect(r.anterior).toMatchObject({ vendas: 1, receita: 420, visitas: 2, paginas: 2 });
    expect(taxaDe(r.total)).toBeCloseTo(3 / 40);
    expect(variacao(r.total.vendas, r.anterior.vendas)).toBe(2);
    expect(r.serie).toHaveLength(7);
    expect(r.serie.at(-1)).toMatchObject({ balde: HOJE, rotulo: "02/01", t: { vendas: 1, visitas: 13 } });
    expect(r.origens.map((o) => [o.nome, o.vendas, o.visitas])).toEqual([["instagram / bio", 2, 10], ["Direto ou não identificado", 1, 0], ["Google (busca)", 0, 3]]);
    expect(r.paginas[0]).toEqual({ pagina: "/app/", visitas: 10, paginas: 12 });
    expect(r.pagamentos).toEqual({ pix: { n: 2, cents: 840 }, cartao: { n: 1, cents: 420 } });
    expect([r.horas[13], r.horas[3], r.horas[16], r.horas[10]]).toEqual([1, 1, 1, 0]);
    expect([r.diasDaSemana[6], r.diasDaSemana[5]]).toEqual([1, 2]); // 02/01/2027 é sábado
    expect(r.opcoes).toEqual({ origens: ["Direto ou não identificado", "Google (busca)", "instagram / bio"], secoes: ["/app/", "/gta-6/veiculos/"] });
  });
  it("filtra por origem, forma de pagamento e parte do site", () => {
    const f = (sp: Record<string, string>) => montarRelatorio(dados, lerFiltros({ periodo: "7", ...sp }, HOJE, "2026-11-01"));
    expect(f({ origem: "instagram / bio" }).total).toMatchObject({ vendas: 2, visitas: 10, app: 30 });
    expect(f({ pagamento: "cartao" }).total).toMatchObject({ vendas: 1, receita: 420, visitas: 13 });
    expect(f({ secao: "/gta-6/veiculos/" }).total).toMatchObject({ vendas: 3, visitas: 3, paginas: 5 });
    expect(f({ origem: "instagram / bio" }).opcoes.origens).toHaveLength(3);
  });
  it("não inventa taxa com pouca visita nem variação sem base", () => {
    expect(taxaDe({ app: 19, vendasDaTaxa: 2 })).toBeNull();
    expect(taxaDe({ app: 20, vendasDaTaxa: 30 })).toBeNull();
    expect(variacao(5, 0)).toBeNull();
    expect(variacao(null, 3)).toBeNull();
    expect(variacao(3, 6)).toBe(-0.5);
  });
  it("dá à venda o mesmo nome de origem que o contador de acessos", () => {
    expect(nomeDaOrigemDaVenda(null)).toBe("Direto ou não identificado");
    expect(nomeDaOrigemDaVenda({ ultimo: { utm_source: "Instagram", utm_medium: "bio" } })).toBe("instagram / bio");
    expect(nomeDaOrigemDaVenda({ ultimo: { ref: "www.google.com" } })).toBe("Google (busca)");
    expect(nomeDaOrigemDaVenda({ primeiro: { fbclid: "1" } })).toBe("Instagram ou Facebook, sem link rastreado");
  });
  it("monta o endereço da tela sem carregar o que é padrão", () => {
    const f = lerFiltros({ periodo: "7", origem: "instagram / bio", grupo: "dia" }, HOJE, HOJE);
    expect(enderecoDoRelatorio(lerFiltros({}, HOJE, HOJE))).toBe("/admin/relatorios/");
    expect(enderecoDoRelatorio(f, { metrica: "receita" }, true)).toBe("/admin/relatorios/?periodo=7&grupo=dia&metrica=receita&origem=instagram+%2F+bio");
    expect(enderecoDoRelatorio(f, { periodo: "90" }, true)).toBe("/admin/relatorios/?periodo=90&origem=instagram+%2F+bio");
  });
});
