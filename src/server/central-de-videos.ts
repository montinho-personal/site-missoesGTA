import "server-only";
import { cache } from "react";
import { q } from "./db";
import { entryUrl, getCategories, getPublishedEntries } from "./content";
import { ehProprio, type TipVideo } from "./tips";
import { montarCentral, type PaginaLigada } from "@/lib/central-de-videos";
import { tituloLimpo } from "@/lib/videos-do-canal";
import dados from "../../content/seed/videos-do-canal.json";

/** A central de vídeos (docs/29): o que entra, o que fica de fora e por quê. Só GTA 6 por enquanto. */
export const getCentralDeVideos = cache(async () => {
  const [linhas, entradas, categorias] = await Promise.all([
    q<TipVideo>(`select * from tip_videos order by id`).catch(() => [] as TipVideo[]),
    getPublishedEntries("gta-6"), getCategories("gta-6"),
  ]);
  const paginas = new Map<string, PaginaLigada>(entradas.map((e) => [e.id, {
    id: e.id, title: e.title, url: entryUrl(e), resposta: e.direct_answer || e.summary, categoria: e.category_slug, categoriaNome: e.category_name,
    regiao: e.region_name, appRef: e.app_ref, tipo: e.kind,
  }]));
  const brutos = linhas.map((v) => ({ video_id: v.video_id, title: v.title, entry_id: v.entry_id, platform: v.platform, status: v.status, proprio: ehProprio(v) }));
  const central = montarCentral(brutos, paginas, dados as Record<string, { publicado?: string; segundos: number }>, tituloLimpo);
  return { ...central, ordem: categorias.map((c) => c.slug) };
});
