import Link from "next/link";
import type { VideoDaCentral } from "@/lib/central-de-videos";

/** Cartão de um vídeo da central (docs/29): capa, duração e título, levando à página do vídeo. */
export function CartaoDeVideo({ v }: { v: VideoDaCentral }) {
  return (
    <Link href={`/videos/${v.slug}/`} data-cartao-video className="group flex min-w-0 flex-col">
      <span className="relative block overflow-hidden rounded-xl border border-violet/40 bg-ink-950 aspect-[9/16]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
        <span className="absolute bottom-1.5 right-1.5 rounded bg-ink-950/85 px-1.5 py-0.5 text-xs font-bold text-fg">{v.segundos >= 60 ? `${Math.floor(v.segundos / 60)}:${String(v.segundos % 60).padStart(2, "0")}` : `0:${String(v.segundos).padStart(2, "0")}`}</span>
      </span>
      <span className="mt-2 text-sm font-semibold leading-snug text-fg group-hover:text-cyan">{v.titulo}</span>
    </Link>
  );
}

