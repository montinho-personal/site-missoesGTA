import { fotoDoCarro } from "@/lib/premios";
import { arteDoArtigo, caminhoDaArte, maisNova } from "@/lib/artes-resumo";
import { getEstatisticas } from "@/server/estatisticas";
import { getCentralDeVideos } from "@/server/central-de-videos";
import { getArmasVidaReal, getVidaReal } from "@/server/vida-real";
import type { MetadataRoute } from "next";
import { entryUrl, getCategories, getGames, getPublishedEntries, getRegions } from "@/server/content";
import { abs } from "@/lib/site";
import { getCofres } from "@/server/cofres";
import { getVeiculos } from "@/server/veiculos";
import { getAchados } from "@/server/grana";
import { getCorres } from "@/server/corres";
import { getArsenal } from "@/server/armas";
import { doCapitulo, MIN_POR_RECORTE, regioesComPaginaDeArmas, tiposComPagina as tiposDeArmaComPagina } from "@/lib/armas";
import { regioesComPaginaDeCorres, tiposComPagina } from "@/lib/corres";
import { capitulosComPagina, regioesComPaginaDeAchados } from "@/lib/grana";
import { filtrar, gruposComPagina, regioesComPaginaDeVeiculos } from "@/lib/veiculos";
import { regioesComPagina } from "@/lib/cofres";

export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const out: MetadataRoute.Sitemap = [];
  const latest = (dates: string[]) => (dates.length ? new Date(dates.sort().at(-1)!) : undefined);
  let allDates: string[] = [];
  for (const g of await getGames()) {
    const [entries, cats, regions] = await Promise.all([getPublishedEntries(g.slug), getCategories(g.slug), getRegions(g.slug)]);
    const dates = entries.map((e) => e.updated_at);
    allDates = allDates.concat(dates);
    out.push({ url: abs(`/${g.slug}/`), lastModified: latest([...dates]) });
    out.push({ url: abs(`/${g.slug}/segredos/`), lastModified: latest([...dates]) });
    out.push({ url: abs(`/${g.slug}/perdiveis/`), lastModified: latest([...dates]) });
    out.push({ url: abs(`/${g.slug}/mapa/`) });
    // Ferramentas: a central, o buscador de códigos e só as regiões com conteúdo suficiente para página própria.
    const cofres = await getCofres(g.slug);
    out.push({ url: abs(`/${g.slug}/ferramentas/`) });
    // Comparadores: as notas vêm de content/estatisticas/ (só GTA 6).
    for (const t of ["veiculos", "armas"] as const) if (getEstatisticas(t, g.slug).itens.length > 0) out.push({ url: abs(`/${g.slug}/comparar-${t}/`), lastModified: getEstatisticas(t, g.slug).coletadoEm ?? undefined });
    // Carros da vida real: só quando há equivalência conferida (content/vida-real/, só GTA 6).
    if (getVidaReal(g.slug).dados.modelos.length > 0) out.push({ url: abs(`/${g.slug}/carros-da-vida-real/`), lastModified: getVidaReal(g.slug).coletadoEm ?? undefined });
    if (getArmasVidaReal(g.slug).dados.modelos.length > 0) out.push({ url: abs(`/${g.slug}/armas-da-vida-real/`), lastModified: getArmasVidaReal(g.slug).coletadoEm ?? undefined });
    if (cofres.length > 0) {
      out.push({ url: abs(`/${g.slug}/codigos-de-cofres/`), lastModified: latest(cofres.map((l) => l.atualizado)) });
      for (const r of regioesComPagina(cofres)) out.push({ url: abs(`/${g.slug}/codigos-de-cofres/regiao/${r.slug}/`), lastModified: latest(cofres.filter((l) => l.regiao === r.slug).map((l) => l.atualizado)) });
    }
    if (entries.some((e) => e.kind !== "guia" && (e.reward_value ?? 0) > 0)) out.push({ url: abs(`/${g.slug}/calculadora-de-dinheiro/`), lastModified: latest([...dates]) });
    const achados = await getAchados(g.slug);
    if (achados.length > 0) {
      const dataDos = (as: typeof achados) => latest(as.map((a) => a.atualizado));
      out.push({ url: abs(`/${g.slug}/dinheiro-escondido/`), lastModified: dataDos(achados) });
      for (const r of regioesComPaginaDeAchados(achados)) out.push({ url: abs(`/${g.slug}/dinheiro-escondido/regiao/${r.slug}/`), lastModified: dataDos(achados.filter((a) => a.regiao === r.slug)) });
      for (const c of capitulosComPagina(achados)) out.push({ url: abs(`/${g.slug}/dinheiro-escondido/capitulo-${c.capitulo}/`), lastModified: dataDos(achados.filter((a) => a.capitulo === c.capitulo)) });
    }
    const armas = await getArsenal(g.slug);
    if (armas.length > 0) {
      const dataDas = (as: typeof armas) => latest(as.map((a) => a.atualizado));
      out.push({ url: abs(`/${g.slug}/armas-secretas/`), lastModified: dataDas(armas) });
      if (doCapitulo(armas, 1).length >= MIN_POR_RECORTE) out.push({ url: abs(`/${g.slug}/armas-secretas/capitulo-1/`), lastModified: dataDas(doCapitulo(armas, 1)) });
      for (const t of tiposDeArmaComPagina(armas)) out.push({ url: abs(`/${g.slug}/armas-secretas/${t.slug}/`), lastModified: dataDas(armas.filter((a) => a.tipos.includes(t.tipo))) });
      for (const r of regioesComPaginaDeArmas(armas)) out.push({ url: abs(`/${g.slug}/armas-secretas/regiao/${r.slug}/`), lastModified: dataDas(armas.filter((a) => a.regiao === r.slug)) });
    }
    const corres = await getCorres(g.slug);
    if (corres.length > 0) {
      const dataDos = (cs: typeof corres) => latest(cs.map((c) => c.atualizado));
      out.push({ url: abs(`/${g.slug}/missoes-e-eventos/`), lastModified: dataDos(corres) });
      for (const r of regioesComPaginaDeCorres(corres)) out.push({ url: abs(`/${g.slug}/missoes-e-eventos/regiao/${r.slug}/`), lastModified: dataDos(corres.filter((c) => c.regiao === r.slug)) });
      for (const t of tiposComPagina(corres)) out.push({ url: abs(`/${g.slug}/missoes-e-eventos/${t.slug}/`), lastModified: dataDos(corres.filter((c) => c.tipo === t.tipo)) });
    }
    const veiculos = await getVeiculos(g.slug);
    if (veiculos.length > 0) {
      const dataDe = (vs: typeof veiculos) => latest(vs.map((v) => v.atualizado));
      out.push({ url: abs(`/${g.slug}/carros-raros/`), lastModified: dataDe(veiculos) });
      if (veiculos.some((v) => v.venda)) out.push({ url: abs(`/${g.slug}/calculadora-de-venda-de-carros/`), lastModified: dataDe(veiculos.filter((v) => v.venda)) });
      for (const x of gruposComPagina(veiculos)) out.push({ url: abs(`/${g.slug}/carros-raros/${x.slug}/`), lastModified: dataDe(filtrar(veiculos, x.filtro)) });
      for (const r of regioesComPaginaDeVeiculos(veiculos)) out.push({ url: abs(`/${g.slug}/carros-raros/regiao/${r.slug}/`), lastModified: dataDe(veiculos.filter((v) => v.regiao === r.slug)) });
    }
    for (const c of cats) out.push({ url: abs(`/${g.slug}/${c.slug}/`), lastModified: latest(entries.filter((e) => e.category_id === c.id).map((e) => e.updated_at)) });
    // região vazia fica fora do sitemap (e com noindex) até ter conteúdo
    for (const r of regions) if ((r.entry_count ?? 0) > 0) out.push({ url: abs(`/${g.slug}/mapa/${r.slug}/`), lastModified: latest(entries.filter((e) => e.region_id === r.id).map((e) => e.updated_at)) });
    for (const e of entries) {
      const arte = arteDoArtigo(e.id), carro = fotoDoCarro(e.app_ref);
      const images = [...(arte ? [abs(caminhoDaArte(arte))] : []), ...(carro ? [abs(carro.src)] : []), ...e.media.filter((m) => m.tipo === "imagem").map((m) => m.url)];
      out.push({ url: abs(entryUrl(e)), lastModified: new Date(maisNova(e.updated_at, arte)), ...(images.length ? { images } : {}) });
    }
  }
  out.unshift({ url: abs("/"), lastModified: latest([...allDates]) });
  for (const p of ["/app/", "/app/como-baixar-e-usar/", "/sobre/", "/metodologia/", "/radar/", "/ajuda/", "/grupo/", "/enviar-descoberta/", "/contato/", "/privacidade/", "/termos/"]) out.push({ url: abs(p) });
  // Central de vídeos (docs/29): a central e uma página por vídeo elegível. O detalhe de cada vídeo vai em /video-sitemap.xml.
  const { dentro: videos } = await getCentralDeVideos();
  if (videos.length > 0) {
    out.push({ url: abs("/videos/"), lastModified: new Date(videos[0].publicado) });
    for (const v of videos) out.push({ url: abs(`/videos/${v.slug}/`), lastModified: new Date(v.publicado) });
  }
  return out;
}
