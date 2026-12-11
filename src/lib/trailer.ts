// O trailer do aplicativo (Short publicado no YouTube do Montinho em 11/12/2026;
// substitui o de 27/11/2026, 5ust0uuEm50).
// Uma fonte só para o player, o JSON-LD e os testes.
import { abs } from "./site";
export const trailer = {
  youtubeId: "AbUoiu7UQ80",
  title: "Trailer do app Missões Secretas GTA 6: 197 missões secretas por R$ 4,20",
  description: "Em pouco mais de 1 minuto: o que o app Missões Secretas GTA 6 faz, com telas reais do aplicativo, as novidades (ficha criminal, ranking, garagem e GPS do Corre) e missão nova todo dia. Guia não oficial, feito por fãs; as cenas de ação foram criadas por IA e não são imagens do jogo.",
  /** Duração do vídeo publicado (83 s). */
  duration: "PT1M23S",
  durationLabel: "1 min",
  uploadDate: "2026-12-11",
  poster: "/video/trailer-app.webp",
  posterJpg: "/video/trailer-app.jpg",
  watchUrl: "https://www.youtube.com/shorts/AbUoiu7UQ80",
  embedUrl: "https://www.youtube-nocookie.com/embed/AbUoiu7UQ80",
};

export function trailerLd() {
  return {
    "@type": "VideoObject",
    name: trailer.title,
    description: trailer.description,
    thumbnailUrl: [abs(trailer.posterJpg)],
    uploadDate: trailer.uploadDate,
    duration: trailer.duration,
    embedUrl: trailer.embedUrl,
    url: trailer.watchUrl,
    inLanguage: "pt-BR",
  };
}
