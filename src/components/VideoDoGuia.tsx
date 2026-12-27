// Vídeo do próprio guia: no site ele não toca. A capa leva para a página da missão no app, onde o vídeo abre no alto
// (pedido do dono em 10/12/2026). O quadro diz para onde leva: "Assistir no app".
import { thumbUrl } from "@/lib/video-url";
import { SeguirCanalLinha } from "./SeguirCanal";

// Sem a duração conhecida, vale a dos Shorts do canal (menos de 1 minuto); o vídeo deitado passa disso e diz quanto dura.
const duracao = (seg?: number) => !seg || seg <= 60 ? "Menos de 1 minuto" : seg < 120 ? "Pouco mais de 1 minuto" : `Uns ${Math.round(seg / 60)} minutos`;

export function VideoDoGuia({ videoId, title, href, context, segundos }: { videoId: string; title: string; href: string; context: string; segundos?: number }) {
  const capa = thumbUrl({ platform: "youtube", id: videoId });
  return (
    <section aria-labelledby="h-video-guia" className="max-w-3xl">
      <a href={href} data-video-guia className="group flex items-stretch gap-4 rounded-2xl border border-pink/50 bg-gradient-to-br from-violet-strong/30 via-ink-900 to-ink-950 p-3 sm:p-4 no-underline transition-colors hover:border-pink">
        <span className="relative block w-[42%] max-w-[13rem] shrink-0 overflow-hidden rounded-xl border border-violet/40 aspect-[9/16]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {capa && <img src={capa} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
          <span className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-ink-950/20" />
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
            <span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-pink to-gold text-ink-950 shadow-[0_8px_30px_-6px_rgb(255_92_157/0.9)]">
              <svg viewBox="0 0 24 24" width={26} height={26} fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
            </span>
          </span>
          <span className="absolute inset-x-0 bottom-0 bg-ink-950/85 px-2 py-1.5 text-center text-xs font-bold text-fg">Assistir no app</span>
        </span>
        <span className="flex min-w-0 flex-col justify-center gap-2">
          <span className="label text-pink">Vídeo do guia</span>
          <span id="h-video-guia" className="font-display text-xl font-extrabold leading-tight text-fg sm:text-2xl">{title}</span>
          <span className="text-[0.95rem] text-fg-muted">{duracao(segundos)}, com o mapa e o passo a passo. O vídeo abre no app.</span>
          <span className="btn btn-primary mt-1 self-start">Assistir no app</span>
        </span>
      </a>
      <SeguirCanalLinha context={context} />
    </section>
  );
}
