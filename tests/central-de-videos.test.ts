import { describe, expect, it } from "vitest";
import { agruparPorCategoria, duracaoIso, montarCentral, relacionados, sitemapDeVideos, slugDoVideo, type PaginaLigada, type VideoBruto } from "@/lib/central-de-videos";
import seedVideos from "../content/seed/tip-videos.json";
import canalDados from "../content/seed/videos-do-canal.json";
import { tituloLimpo } from "@/lib/videos-do-canal";

const pagina = (id: string, categoria = "missoes-secretas", regiao: string | null = "Vice City"): PaginaLigada => ({ id, title: `Guia ${id}`, url: `/gta-6/${categoria}/${id}/`, resposta: `Resposta de ${id} & "aspas" <b>`, categoria, categoriaNome: categoria, regiao, appRef: id, tipo: "descoberta" });
const video = (video_id: string, entry_id: string | null, o: Partial<VideoBruto> = {}): VideoBruto => ({ video_id, title: `Título ${video_id}`, entry_id, platform: "youtube", status: "aprovado", proprio: true, ...o });

describe("central de vídeos", () => {
  it("endereço sai do título, sem acento nem símbolo", () => {
    expect(slugDoVideo("Carro do Homem-Aranha de graça: onde fica?")).toBe("carro-do-homem-aranha-de-graca-onde-fica");
    expect(slugDoVideo("US$ 15 mil em 1 minuto!")).toBe("15-mil-em-1-minuto");
  });
  it("só entra vídeo do canal, aprovado, com página publicada e data do YouTube", () => {
    const paginas = new Map([["a", pagina("a")], ["b", pagina("b")]]);
    const canal = { v1: { publicado: "2026-12-10", segundos: 52 }, v2: { segundos: 40 }, v3: { publicado: "2026-12-11", segundos: 30 }, v5: { publicado: "2026-12-12", segundos: 30 } };
    const r = montarCentral([video("v1", "a"), video("v2", "a"), video("v3", "sumiu"), video("v4", "b", { proprio: false }), video("v5", "b", { status: "rascunho" }), video("v1", "b")], paginas, canal, (t) => t);
    expect(r.dentro.map((v) => v.videoId)).toEqual(["v1"]);
    expect(Object.fromEntries(r.fora.map((f) => [f.video.video_id + (f.video.entry_id ?? ""), f.motivo]))).toMatchObject({ v2a: "sem-data-do-youtube", v3sumiu: "sem-pagina-publicada", v4b: "nao-e-do-canal", v5b: "nao-aprovado", v1b: "repetido" });
  });
  it("títulos iguais não dividem o mesmo endereço", () => {
    const paginas = new Map([["a", pagina("a")]]);
    const canal = { x1: { publicado: "2026-12-10", segundos: 52 }, x2: { publicado: "2026-12-11", segundos: 52 } };
    const r = montarCentral([video("x1", "a", { title: "Igual" }), video("x2", "a", { title: "Igual" })], paginas, canal, (t) => t);
    expect(new Set(r.dentro.map((v) => v.slug)).size).toBe(2);
    expect(r.dentro[0].videoId).toBe("x2"); // o mais novo primeiro
  });
  it("sitemap escapa o texto e usa a página própria, nunca o YouTube, como endereço", () => {
    const paginas = new Map([["a", pagina("a")]]);
    const r = montarCentral([video("v1", "a")], paginas, { v1: { publicado: "2026-12-10T05:53:00-08:00", segundos: 52 } }, (t) => t);
    const xml = sitemapDeVideos(r.dentro, (p) => `https://exemplo.com${p}`);
    expect(xml).toContain("<loc>https://exemplo.com/videos/titulo-v1/</loc>");
    expect(xml).toContain("&amp; &quot;aspas&quot; &lt;b&gt;");
    expect(xml).toContain("<video:duration>52</video:duration>");
    expect(xml).not.toMatch(/<loc>https:\/\/(www\.)?youtube/);
    expect(duracaoIso(52)).toBe("PT52S"); expect(duracaoIso(75)).toBe("PT1M15S");
  });
  it("agrupa na ordem das categorias e sugere parecidos sem repetir o próprio", () => {
    const paginas = new Map([["a", pagina("a", "dinheiro")], ["b", pagina("b", "veiculos")], ["c", pagina("c", "veiculos", "Capri")]]);
    const canal = Object.fromEntries(["v1", "v2", "v3"].map((k) => [k, { publicado: "2026-12-10", segundos: 30 }]));
    const r = montarCentral([video("v1", "a"), video("v2", "b"), video("v3", "c")], paginas, canal, (t) => t);
    expect(agruparPorCategoria(r.dentro, ["veiculos", "dinheiro"]).map((g) => g.slug)).toEqual(["veiculos", "dinheiro"]);
    const v2 = r.dentro.find((v) => v.videoId === "v2")!;
    expect(relacionados(v2, r.dentro).map((v) => v.videoId)).toEqual(["v3", "v1"]);
  });
  it("dados de verdade: todo vídeo do canal com data vira endereço único e válido", () => {
    const proprios = (seedVideos as { video_id: string; title: string; entry_id: string | null; platform: string; status: string; creator_url: string | null }[])
      .filter((v) => v.creator_url?.toLowerCase().includes("@missoessecretasgta"));
    const paginas = new Map(proprios.filter((v) => v.entry_id).map((v) => [v.entry_id!, pagina(v.entry_id!)]));
    const r = montarCentral(proprios.map((v) => ({ ...v, proprio: true })), paginas, canalDados as Record<string, { publicado?: string; segundos: number }>, tituloLimpo);
    expect(r.dentro.length).toBeGreaterThanOrEqual(25);
    expect(new Set(r.dentro.map((v) => v.slug)).size).toBe(r.dentro.length);
    for (const v of r.dentro) { expect(v.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/); expect(v.segundos).toBeGreaterThan(0); expect(Number.isNaN(Date.parse(v.publicado))).toBe(false); }
  });
});
