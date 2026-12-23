"use client";
// Player da página de vídeo (docs/29): o vídeo é o conteúdo principal. Só a capa carrega; o YouTube (sem cookies) abre no toque.
import { useState } from "react";
import { track } from "@/lib/analytics";

export function PlayerDaCentral({ videoId, titulo, slug }: { videoId: string; titulo: string; slug: string }) {
  const [on, setOn] = useState(false);
  return (
    <div data-player-central className="relative mx-auto w-full max-w-[22rem] overflow-hidden rounded-2xl border border-violet/40 bg-ink-950 aspect-[9/16]">
      {on ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`} title={titulo} className="absolute inset-0 size-full"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" data-player-central-play className="group absolute inset-0 size-full cursor-pointer" aria-label={`Assistir: ${titulo}`}
          onClick={() => { setOn(true); track("video_play", { video_id: `youtube:${videoId}`, placement: "central_de_videos", context: slug }); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          <span className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-ink-950/20" />
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
            <span className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-pink to-gold text-ink-950 shadow-[0_8px_30px_-6px_rgb(255_92_157/0.9)]">
              <svg viewBox="0 0 24 24" width={30} height={30} fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
            </span>
          </span>
          <span className="absolute inset-x-0 bottom-0 bg-ink-950/85 px-2 py-2 text-center text-sm font-bold text-fg">Toque para assistir</span>
        </button>
      )}
    </div>
  );
}
