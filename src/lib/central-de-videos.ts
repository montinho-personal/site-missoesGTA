// Central de vídeos (docs/29): regras puras. Quais vídeos ganham página própria, com que endereço e em que grupo.
// Só entra vídeo do próprio canal, aprovado, ligado a uma página publicada e com data e duração vindas do YouTube.
// Sem esses dados não há página: o Google exige data de envio, e o site não inventa número.

export interface VideoBruto { video_id: string; title: string; entry_id: string | null; platform: string; status: string; proprio: boolean }
export interface PaginaLigada { id: string; title: string; url: string; resposta: string; categoria: string; categoriaNome: string; regiao: string | null; appRef: string | null; tipo: string }
export interface DadosDoCanal { publicado?: string; segundos: number }

export interface VideoDaCentral {
  videoId: string; slug: string; titulo: string; publicado: string; segundos: number;
  pagina: PaginaLigada;
}

export type MotivoFora = "nao-e-do-canal" | "nao-aprovado" | "sem-pagina-publicada" | "sem-data-do-youtube" | "repetido";
export const MOTIVOS: Record<MotivoFora, string> = {
  "nao-e-do-canal": "Não é do nosso canal",
  "nao-aprovado": "Ainda não aprovado",
  "sem-pagina-publicada": "Sem página publicada ligada a ele",
  "sem-data-do-youtube": "Falta a data ou a duração do YouTube",
  "repetido": "Vídeo repetido",
};

/** Endereço legível a partir do título: minúsculas, sem acento, sem símbolo. */
export function slugDoVideo(titulo: string): string {
  return titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/us\$\s*/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");
}

/** Por que um vídeo fica fora da central; null quando entra. */
export function motivoFora(v: VideoBruto, pagina: PaginaLigada | undefined, dados: DadosDoCanal | undefined): MotivoFora | null {
  if (v.platform !== "youtube" || !v.proprio) return "nao-e-do-canal";
  if (v.status !== "aprovado") return "nao-aprovado";
  if (!pagina) return "sem-pagina-publicada";
  if (!dados?.publicado || !dados.segundos) return "sem-data-do-youtube";
  return null;
}

/** Monta a central: um endereço por vídeo, estável (o id do vídeo desempata títulos iguais), do mais novo para o mais antigo. */
export function montarCentral(videos: VideoBruto[], paginas: Map<string, PaginaLigada>, canal: Record<string, DadosDoCanal>, limpar: (t: string) => string): { dentro: VideoDaCentral[]; fora: { video: VideoBruto; motivo: MotivoFora }[] } {
  const dentro: VideoDaCentral[] = []; const fora: { video: VideoBruto; motivo: MotivoFora }[] = [];
  const vistos = new Set<string>(); const slugs = new Set<string>();
  for (const v of [...videos].sort((a, b) => a.video_id.localeCompare(b.video_id))) {
    const pagina = v.entry_id ? paginas.get(v.entry_id) : undefined;
    const dados = canal[v.video_id];
    const motivo = vistos.has(v.video_id) ? "repetido" : motivoFora(v, pagina, dados);
    if (motivo) { fora.push({ video: v, motivo }); continue; }
    vistos.add(v.video_id);
    const titulo = limpar(v.title);
    let slug = slugDoVideo(titulo) || v.video_id.toLowerCase();
    if (slugs.has(slug)) slug = `${slug}-${v.video_id.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    slugs.add(slug);
    dentro.push({ videoId: v.video_id, slug, titulo, publicado: dados!.publicado!, segundos: dados!.segundos, pagina: pagina! });
  }
  dentro.sort((a, b) => b.publicado.localeCompare(a.publicado) || a.slug.localeCompare(b.slug));
  return { dentro, fora };
}

/** Grupos da central, na ordem das categorias do site; grupo vazio não aparece. */
export function agruparPorCategoria(videos: VideoDaCentral[], ordem: string[]): { slug: string; nome: string; videos: VideoDaCentral[] }[] {
  const mapa = new Map<string, { slug: string; nome: string; videos: VideoDaCentral[] }>();
  for (const v of videos) {
    const g = mapa.get(v.pagina.categoria) ?? { slug: v.pagina.categoria, nome: v.pagina.categoriaNome, videos: [] };
    g.videos.push(v); mapa.set(v.pagina.categoria, g);
  }
  const pos = (s: string) => { const i = ordem.indexOf(s); return i < 0 ? 999 : i; };
  return [...mapa.values()].sort((a, b) => pos(a.slug) - pos(b.slug) || a.nome.localeCompare(b.nome));
}

/** Vídeos parecidos: primeiro a mesma categoria, depois a mesma região; nunca o próprio. */
export function relacionados(v: VideoDaCentral, todos: VideoDaCentral[], limite = 4): VideoDaCentral[] {
  const outros = todos.filter((o) => o.videoId !== v.videoId);
  const nota = (o: VideoDaCentral) => (o.pagina.categoria === v.pagina.categoria ? 2 : 0) + (o.pagina.regiao && o.pagina.regiao === v.pagina.regiao ? 1 : 0);
  return outros.filter((o) => nota(o) > 0).sort((a, b) => nota(b) - nota(a) || b.publicado.localeCompare(a.publicado)).slice(0, limite);
}

export const duracaoIso = (seg: number) => `PT${Math.floor(seg / 60) ? `${Math.floor(seg / 60)}M` : ""}${seg % 60}S`;
export const duracaoLegivel = (seg: number) => (seg >= 60 ? `${Math.floor(seg / 60)} min ${seg % 60 ? `${seg % 60} s` : ""}`.trim() : `${seg} segundos`);

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** Sitemap de vídeos no formato do Google: a página é a nossa; o player é o do YouTube. */
export function sitemapDeVideos(videos: VideoDaCentral[], abs: (p: string) => string): string {
  const itens = videos.map((v) => `  <url>
    <loc>${xml(abs(`/videos/${v.slug}/`))}</loc>
    <video:video>
      <video:thumbnail_loc>https://i.ytimg.com/vi/${xml(v.videoId)}/hqdefault.jpg</video:thumbnail_loc>
      <video:title>${xml(v.titulo.slice(0, 100))}</video:title>
      <video:description>${xml(v.pagina.resposta.slice(0, 2000))}</video:description>
      <video:player_loc>https://www.youtube.com/embed/${xml(v.videoId)}</video:player_loc>
      <video:duration>${v.segundos}</video:duration>
      <video:publication_date>${xml(v.publicado)}</video:publication_date>
    </video:video>
  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${itens}\n</urlset>\n`;
}
