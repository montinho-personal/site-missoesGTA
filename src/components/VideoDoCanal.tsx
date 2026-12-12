"use client";
// Shorts do próprio canal numa página sem lugar no app (artigo ou dica): tocam aqui mesmo (pedido do dono em 11/12/2026).
// O player só carrega no toque (página leve, nada roda sem pedido). Quem preferir abre no YouTube.
// Um vídeo: capa ao lado do título. Dois ou mais: lado a lado, cada um com o seu título.
import { useState } from "react";
import { track } from "@/lib/analytics";
import { embedUrl, thumbUrl } from "@/lib/video-url";

interface Video { videoId: string; title: string }

function Player({ v, context }: { v: Video; context: string }) {
  const [on, setOn] = useState(false);
  const ref = { platform: "youtube" as const, id: v.videoId };
  const src = embedUrl(ref);
  const capa = thumbUrl(ref);
  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-violet/40 aspect-[9/16] bg-ink-950">
      {on && src ? (
        <iframe src={src} title={v.title} className="absolute inset-0 size-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" data-video-canal-play className="group absolute inset-0 size-full cursor-pointer" aria-label={`Assistir aqui: ${v.title}`}
          onClick={() => { setOn(true); track("video_play", { video_id: `youtube:${v.videoId}`, placement: "video_do_canal", context }); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {capa && <img src={capa} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
          <span className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-ink-950/20" />
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
            <span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-pink to-gold text-ink-950 shadow-[0_8px_30px_-6px_rgb(255_92_157/0.9)]">
              <svg viewBox="0 0 24 24" width={26} height={26} fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
            </span>
          </span>
          <span className="absolute inset-x-0 bottom-0 bg-ink-950/85 px-2 py-1.5 text-center text-xs font-bold text-fg">Assistir aqui</span>
        </button>
      )}
    </div>
  );
}

const verNoYoutube = (v: Video, context: string, className = "link") => (
  <a className={className} href={`https://www.youtube.com/shorts/${v.videoId}`} target="_blank" rel="noopener noreferrer"
    onClick={() => track("cta_click", { cta_key: "youtube_assistir", placement: "video_do_canal", context })}>Ver no YouTube</a>
);

export function VideoDoCanal({ videos, context, inscrever }: { videos: Video[]; context: string; inscrever: string }) {
  if (videos.length === 0) return null;
  const inscreva = (
    <a className="link font-semibold" href={inscrever} target="_blank" rel="noopener noreferrer"
      onClick={() => track("cta_click", { cta_key: "youtube_inscrever", placement: "video_do_canal", context })}>Inscreva-se</a>
  );
  if (videos.length === 1) {
    const v = videos[0];
    return (
      <section aria-labelledby="h-video-canal" data-video-canal className="max-w-3xl">
        <div className="flex items-stretch gap-4 rounded-2xl border border-pink/50 bg-gradient-to-br from-violet-strong/30 via-ink-900 to-ink-950 p-3 sm:p-4">
          <div className="w-[42%] max-w-[13rem] shrink-0"><Player v={v} context={context} /></div>
          <div className="flex min-w-0 flex-col justify-center gap-2">
            <span className="label text-pink">Vídeo do nosso canal</span>
            <h2 id="h-video-canal" className="font-display text-xl font-extrabold leading-tight text-fg sm:text-2xl">{v.title}</h2>
            <p className="text-[0.95rem] text-fg-muted">Toque no vídeo para assistir aqui mesmo.</p>
            <p className="text-[0.95rem]">{verNoYoutube(v, context)}{" · "}{inscreva}</p>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section aria-labelledby="h-video-canal" data-video-canal className="max-w-3xl rounded-2xl border border-pink/50 bg-gradient-to-br from-violet-strong/30 via-ink-900 to-ink-950 p-3 sm:p-4">
      <span className="label text-pink">Vídeos do nosso canal</span>
      <h2 id="h-video-canal" className="mt-1 font-display text-xl font-extrabold leading-tight text-fg sm:text-2xl">{videos.length} vídeos curtos sobre este assunto</h2>
      <p className="mt-1 text-[0.95rem] text-fg-muted">Toque num vídeo para assistir aqui mesmo.</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {videos.map((v) => (
          <figure key={v.videoId} className="flex min-w-0 flex-col">
            <Player v={v} context={context} />
            <figcaption className="mt-2 text-sm font-semibold leading-snug text-fg">{v.title}</figcaption>
            <span className="mt-1 text-sm">{verNoYoutube(v, context)}</span>
          </figure>
        ))}
      </div>
      <p className="mt-3 text-[0.95rem] text-fg-muted">Os vídeos saem primeiro no canal do YouTube: {inscreva}.</p>
    </section>
  );
}
