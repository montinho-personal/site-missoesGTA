// Home: as últimas missões que entraram no app, em destaque logo abaixo da abertura (pedido do Renato em 11/12/2026).
// Cada cartão leva à página da missão no site; o botão do fim leva ao app.
import Link from "next/link";
import type { Entry } from "@/lib/types";
import { entryUrl } from "@/server/content";
import { getApprovedTipVideos, ehProprio } from "@/server/tips";
import { appUrl } from "@/server/access";
import { appSecretCount } from "@/server/app-count";
import { novasDaSemana, seloDoPremio, ultimasDoApp } from "@/lib/novidades";
import { formatDate } from "@/lib/labels";
import { thumbUrl } from "@/lib/video-url";
import { categoryArt } from "@/lib/art";
import { QUADRO, recorteDoMapa } from "@/lib/mapa-recorte";
import { fotoDoPremio } from "@/lib/premios";
import { custoDoCartao, realDaFicha } from "@/server/carro-real";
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
            // Ficha de história não mostra onde fica nem o que dá.
            const mapa = !historia && e.coords ? recorteDoMapa(e.coords) : null;
            const exato = e.pin_precision === "exato" || e.pin_precision === "perto";
            const arte = categoryArt[e.category_slug];
            const selo = historia ? null : seloDoPremio(e);
            const foto = historia ? null : fotoDoPremio(e.app_ref);
            return (
              // No celular, 4 cartões bastam; as 6 aparecem a partir do tablet.
              <li key={e.id} className={i >= 4 ? "hidden sm:block" : undefined}>
                <Link href={entryUrl(e)} data-novidade={e.app_ref} className="group flex h-full flex-col overflow-hidden rounded-xl border border-ink-600 bg-ink-950/60 no-underline transition-colors hover:border-pink">
                  {/* Em cima: o mapa com o pino. Ficha sem ponto no mapa usa a ilustração da categoria. */}
                  <span data-novidade-imagem={mapa ? "mapa" : arte ? "arte" : "icone"} className="relative block aspect-[7/3] w-full shrink-0 overflow-hidden bg-[#00a9c8]" aria-hidden="true">
                    {/* eslint-disable @next/next/no-img-element */}
                    {mapa ? mapa.map((m) => <img key={m.src} src={m.src} alt="" loading="lazy" decoding="async" className="absolute max-w-none" style={{ left: `${m.left}%`, top: `${m.top}%`, width: `${m.width}%` }} />)
                      : arte ? <img src={arte.src} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" style={{ objectPosition: arte.position }} />
                      : <span className="absolute inset-0 grid place-items-center bg-ink-900"><Icon name={e.category_icon} size={30} className="text-cyan" /></span>}
                    {mapa && (exato
                      ? <svg viewBox="0 0 24 24" className="absolute size-9 -translate-x-1/2 -translate-y-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.55)]" style={{ left: `${QUADRO.pinoX * 100}%`, top: `${QUADRO.pinoY * 100}%` }}><path d="M12 23s8-8.5 8-14A8 8 0 0 0 4 9c0 5.500 8 14 8 14z" fill="#ff4d9d" stroke="#fff" strokeWidth="1.600" /><circle cx="12" cy="9" r="3" fill="#fff" /></svg>
                      : <span className="absolute size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-white bg-pink/35" style={{ left: `${QUADRO.pinoX * 100}%`, top: `${QUADRO.pinoY * 100}%` }} />)}
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-pink px-2 py-0.5 text-[0.7rem] font-bold uppercase tracking-wide text-ink-950">Nova · {formatDate(e.published_at, true)}</span>
                    {selo && <span data-novidade-selo className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-lg border border-gold bg-ink-950/90 px-2.5 py-1 font-display text-base font-black text-gold shadow-lg"><span className="text-sm">🏆</span>{selo}</span>}
                    {foto && <span data-novidade-foto className="absolute bottom-2 right-2.5 size-[5.75rem] overflow-hidden rounded-full border-[3px] border-gold bg-ink-900 shadow-[0_4px_14px_rgba(0,0,0,0.6)]"><img src={foto} alt="" width={400} height={400} loading="lazy" decoding="async" className="size-full object-cover" /></span>}
                    {capa && !foto && <span className="absolute bottom-2 right-2 top-2 aspect-[9/16] overflow-hidden rounded-md border border-white/70 bg-ink-900 shadow-lg"><img src={capa} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" /><span className="absolute inset-x-0 bottom-0 bg-ink-950/85 py-0.5 text-center text-[0.65rem] font-bold text-gold">Vídeo</span></span>}
                    {/* eslint-enable @next/next/no-img-element */}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1 p-3.5">
                    <span className="text-xs text-fg-subtle">{e.category_name}</span>
                    <span className="font-display text-lg font-bold leading-snug text-fg group-hover:text-pink">{e.title}</span>
                    {!historia && realDaFicha(e) && <span data-real className="text-sm font-semibold text-cyan"><span className="font-normal text-fg-subtle">Na vida real, lembra:</span> {realDaFicha(e)}</span>}
                    {!historia && custoDoCartao(e) && <span data-custo className="text-sm font-semibold text-gold">{custoDoCartao(e)}</span>}
                    {historia ? null : e.reward
                      ? <span data-novidade-premio className="mt-1 flex gap-2 text-sm font-bold text-gold"><span aria-hidden="true">🏆</span><span className="line-clamp-2"><span className="sr-only">Prêmio: </span>{e.reward}</span></span>
                      : <span className="text-sm text-fg-muted line-clamp-2">{e.direct_answer || e.summary}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>

        <p className="mt-3 text-xs text-fg-subtle">Mapa de Leonida: Rockstar Games. Guia não oficial, sem ligação com a Rockstar Games.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <TrackLink href={destino} external className="btn btn-primary" event="cta_click" params={{ cta_key: "novidades_app", placement: "home_novidades" }}>Ver as novidades no app<Icon name="arrow" size={18} /></TrackLink>
          <Link href="/radar/" className="link inline-flex items-center gap-1.5 font-semibold">Tudo o que mudou no radar<Icon name="arrow" size={16} /></Link>
        </div>
      </div>
    </section>
  );
}
