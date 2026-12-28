// Home: as últimas missões que entraram no app, em destaque logo abaixo da abertura (pedido do Renato em 11/12/2026).
// Cada cartão leva à página da missão no site; o botão do fim leva ao app.
import Link from "next/link";
import type { Entry } from "@/lib/types";
import { entryUrl } from "@/server/content";
import { getApprovedTipVideos, ehProprio } from "@/server/tips";
import { appUrl } from "@/server/access";
import { appSecretCount } from "@/server/app-count";
import { novasDaSemana, ultimasDoApp } from "@/lib/novidades";
import { formatDate } from "@/lib/labels";
import { thumbUrl } from "@/lib/video-url";
import { Icon } from "./Icon";
import { TrackLink } from "./client";

export async function NovidadesDoApp({ entries }: { entries: Entry[] }) {
  const novas = ultimasDoApp(entries, 6);
  if (novas.length === 0) return null;
  const [videos, app, total] = await Promise.all([getApprovedTipVideos(), appUrl(), appSecretCount()]);
  const semana = novasDaSemana(entries);
  const ultima = formatDate(novas[0].published_at, true);
  const destino = `${app.replace(/\/$/, "")}/app?utm_source=site&utm_medium=home_novidades&utm_campaign=novidades`;

  return (
    <section data-novidades className="wrap pt-12 sm:pt-16" aria-labelledby="h-novidades">
      <div className="card overflow-hidden border-pink/50 bg-gradient-to-br from-violet-strong/25 via-ink-900 to-ink-950 p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="max-w-2xl">
            <p className="label text-pink inline-flex items-center gap-2">
              <span className="relative inline-flex size-2.5" aria-hidden="true"><span className="absolute inset-0 animate-ping rounded-full bg-pink/70 motion-reduce:hidden" /><span className="relative size-2.5 rounded-full bg-pink" /></span>
              Informação quente no app · {ultima}
            </p>
            <h2 id="h-novidades" className="mt-2 text-[1.7rem] sm:text-4xl font-extrabold">Novidades: as últimas missões que subiram</h2>
            <p className="mt-3 text-fg-muted">
              O guia cresce todo dia.{semana > 0 && <> <strong className="text-fg">{semana === 1 ? "1 missão nova" : `${semana} missões novas`}</strong> nos últimos 7 dias</>}{total ? <>, e o app já tem <strong className="text-fg">{total} segredos</strong>.</> : "."}
            </p>
          </div>
        </div>

        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {novas.map((e, i) => {
            const v = (videos.get(e.id) ?? []).find((x) => ehProprio(x) && x.platform === "youtube");
            const capa = v ? thumbUrl({ platform: "youtube", id: v.video_id }) : null;
            const historia = e.spoiler_level === "historia";
            return (
              // No celular, 4 cartões bastam; as 6 aparecem a partir do tablet.
              <li key={e.id} className={i >= 4 ? "hidden sm:block" : undefined}>
                <Link href={entryUrl(e)} data-novidade={e.app_ref} className="group flex h-full gap-3 rounded-xl border border-ink-600 bg-ink-950/60 p-3 no-underline transition-colors hover:border-pink">
                  <span className="relative grid w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-violet/40 bg-ink-900 aspect-[9/16] self-start">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {capa ? <img src={capa} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" /> : <Icon name={e.category_icon} size={22} className="text-cyan" />}
                    {capa && <span className="absolute inset-x-0 bottom-0 bg-ink-950/85 py-0.5 text-center text-[0.65rem] font-bold text-gold">Vídeo</span>}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-pink px-2 py-0.5 text-[0.7rem] font-bold uppercase tracking-wide text-ink-950">Nova · {formatDate(e.published_at, true)}</span>
                      <span className="text-xs text-fg-subtle">{e.category_name}</span>
                    </span>
                    <span className="font-display text-lg font-bold leading-snug text-fg group-hover:text-pink">{e.title}</span>
                    {!historia && <span className="text-sm text-fg-muted line-clamp-2">{e.direct_answer || e.summary}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <TrackLink href={destino} external className="btn btn-primary" event="cta_click" params={{ cta_key: "novidades_app", placement: "home_novidades" }}>Ver as novidades no app<Icon name="arrow" size={18} /></TrackLink>
          <Link href="/radar/" className="link inline-flex items-center gap-1.5 font-semibold">Tudo o que mudou no radar<Icon name="arrow" size={16} /></Link>
        </div>
      </div>
    </section>
  );
}
