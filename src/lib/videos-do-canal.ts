// Dados dos Shorts do próprio canal para a página da ficha: título legível e o VideoObject do schema.org.
// A data e a duração vêm do YouTube e ficam em content/seed/videos-do-canal.json (scripts/video-do-guia.py grava).
import dados from "../../content/seed/videos-do-canal.json";

// Vídeo deitado (não Short) pode vir só com a duração, dada pelo app: sem data, a página não monta o VideoObject.
const canal = dados as Record<string, { publicado?: string; segundos: number }>;

/** Duração do vídeo do canal, em segundos, quando conhecida. */
export const segundosDoVideo = (videoId: string): number | undefined => canal[videoId]?.segundos;

const SIGLAS = new Set(["GTA", "GT", "US$", "SM-69", "J+L", "CPD", "PS", "PC", "OVNI"]);
const NOMES = ["GT-R", "SF90", "W-10", "SM-69", "RSX", "TMR", "SUV", "Scarface", "Homem-Aranha", "Jason", "Lucia", "Vanessa", "Capri", "Ferrari", "Porsche", "Leonida", "Vice City"];

/** Tira os emojis e a caixa alta do título do YouTube ("CARRO DO HOMEM-ARANHA DE GRAÇA 🕷️" vira "Carro do Homem-Aranha de graça"). */
export function tituloLimpo(t: string): string {
  // O emoji no meio do título separa duas ideias: vira dois-pontos.
  let s = t.replace(/\s*[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+\s*(?=\S)/gu, ": ").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s{2,}/g, " ").trim();
  // Palavra toda em maiúsculas vira minúscula; sigla e o que já vem em caixa normal ficam como estão.
  // A palavra de uma letra no meio de um trecho em maiúsculas ("QUE O GTA", "6 É IGUAL") também desce.
  s = s.replace(/[\p{L}$+\-]+/gu, (w, i: number, todo: string) => {
    const seguinte = /^\s+([\p{L}$+\-]{2,})/u.exec(todo.slice(i + w.length))?.[1];
    const letraNoTrecho = w.length === 1 && i > 0 && seguinte !== undefined && seguinte === seguinte.toUpperCase();
    return (w.length > 1 || letraNoTrecho) && w === w.toUpperCase() && /\p{L}/u.test(w) && !SIGLAS.has(w) ? w.toLowerCase() : w;
  });
  // Pergunta ou exclamação antes do emoji já separa: "GTA 5?: Olha" vira "GTA 5? Olha".
  s = s.replace(/([?!.]):\s/g, "$1 ");
  for (const n of NOMES) s = s.replace(new RegExp(`(?<![\\p{L}])${n}(?![\\p{L}])`, "giu"), n);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const iso8601 = (seg: number) => `PT${Math.floor(seg / 60) ? `${Math.floor(seg / 60)}M` : ""}${seg % 60}S`;

/** VideoObject do Short ligado à ficha. Sem data conhecida, não monta (o Google exige uploadDate).
 *  Ficha com lugar no app: sem embedUrl, o vídeo não toca no site (D-073) e a capa leva ao app.
 *  Artigo ou dica sem lugar no app: o vídeo toca na página (pedido do dono em 11/12/2026), com embedUrl. */
export function videoDoGuiaLd(v: { video_id: string; title: string }, descricao: string, tocaAqui = false) {
  const d = canal[v.video_id];
  if (!d?.publicado) return null;
  return {
    "@type": "VideoObject",
    name: tituloLimpo(v.title),
    description: descricao,
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.video_id}/hqdefault.jpg`],
    uploadDate: d.publicado,
    duration: iso8601(d.segundos),
    url: `https://www.youtube.com/shorts/${v.video_id}`,
    ...(tocaAqui ? { embedUrl: `https://www.youtube-nocookie.com/embed/${v.video_id}` } : {}),
    inLanguage: "pt-BR",
    publisher: { "@type": "Organization", name: "Missões Secretas GTA", url: "https://www.youtube.com/@missoessecretasgta" },
  };
}
