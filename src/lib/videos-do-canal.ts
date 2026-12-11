// Dados dos Shorts do próprio canal para a página da ficha: título legível e o VideoObject do schema.org.
// A data e a duração vêm do YouTube e ficam em content/seed/videos-do-canal.json (scripts/video-do-guia.py grava).
import dados from "../../content/seed/videos-do-canal.json";

const canal = dados as Record<string, { publicado: string; segundos: number }>;

const SIGLAS = new Set(["GTA", "US$", "SM-69", "J+L", "CPD"]);
const NOMES = ["Homem-Aranha", "Jason", "Lucia", "Vanessa", "Capri", "Ferrari", "Porsche", "Leonida", "Vice City"];

/** Tira os emojis e a caixa alta do título do YouTube ("CARRO DO HOMEM-ARANHA DE GRAÇA 🕷️" vira "Carro do Homem-Aranha de graça"). */
export function tituloLimpo(t: string): string {
  // O emoji no meio do título separa duas ideias: vira dois-pontos.
  let s = t.replace(/\s*[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+\s*(?=\S)/gu, ": ").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/\s{2,}/g, " ").trim();
  // Palavra toda em maiúsculas vira minúscula; sigla e o que já vem em caixa normal ficam como estão.
  s = s.replace(/[\p{L}$+\-]+/gu, (w) => (w.length > 1 && w === w.toUpperCase() && /\p{L}/u.test(w) && !SIGLAS.has(w) ? w.toLowerCase() : w));
  for (const n of NOMES) s = s.replace(new RegExp(`(?<![\\p{L}])${n}(?![\\p{L}])`, "giu"), n);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const iso8601 = (seg: number) => `PT${Math.floor(seg / 60) ? `${Math.floor(seg / 60)}M` : ""}${seg % 60}S`;

/** VideoObject do Short ligado à ficha. Sem data conhecida, não monta (o Google exige uploadDate).
 *  Sem embedUrl: no site o vídeo não toca (D-073); a página assiste no YouTube ou no app. */
export function videoDoGuiaLd(v: { video_id: string; title: string }, descricao: string) {
  const d = canal[v.video_id];
  if (!d) return null;
  return {
    "@type": "VideoObject",
    name: tituloLimpo(v.title),
    description: descricao,
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.video_id}/hqdefault.jpg`],
    uploadDate: d.publicado,
    duration: iso8601(d.segundos),
    url: `https://www.youtube.com/shorts/${v.video_id}`,
    inLanguage: "pt-BR",
    publisher: { "@type": "Organization", name: "Missões Secretas GTA", url: "https://www.youtube.com/@missoessecretasgta" },
  };
}
