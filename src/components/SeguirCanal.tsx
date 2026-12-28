// Convite para seguir o canal do YouTube (pedido do dono em 10/12/2026) e o Instagram (11/12/2026). Sem número inflado e
// sem promessa que as redes não cumprem: diz o que cada uma tem. Todo clique vira evento cta_click com rede, lugar e página.
import { Icon } from "./Icon";
import { TrackLink } from "./client";
import { ConviteGrupo } from "./Grupo";
import { canal, grupo, instagram } from "@/lib/site";

const ext = { external: true } as const;

/** Cartão no fim de artigos, missões, ferramentas e categorias: quem chegou até aqui quer mais. */
export function SeguirCanal({ context, placement = "fim_do_artigo" }: { context?: string; placement?: string }) {
  const p = { placement, ...(context ? { context } : {}) };
  return (
    <div className="grid max-w-3xl gap-4">
    <ConviteGrupo placement={placement} context={context} />
    <aside data-seguir-canal data-seguir-redes aria-labelledby="h-redes" className="card max-w-3xl border-pink/40 bg-gradient-to-br from-pink/10 via-ink-800 to-ink-800 p-5 sm:p-6 no-print">
      <p className="label text-pink inline-flex items-center gap-2"><Icon name="play" size={16} />YouTube e Instagram</p>
      <h2 id="h-redes" className="mt-2 font-display text-xl sm:text-2xl font-extrabold leading-tight">Missões secretas em vídeos de menos de 1 minuto</h2>
      <p className="mt-2 text-fg-muted">O lugar no mapa, o passo a passo e o prêmio, direto ao ponto. Siga para ver as próximas antes de todo mundo.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <TrackLink {...ext} href={canal.inscrever} className="btn btn-primary" event="cta_click" params={{ cta_key: "youtube_inscrever", ...p }}>
          <Icon name="play" size={18} />Inscrever no YouTube
        </TrackLink>
        <TrackLink {...ext} href={instagram.url} className="btn border border-pink/60 bg-gradient-to-r from-pink/15 to-violet/15 text-fg hover:border-pink" event="cta_click" params={{ cta_key: "instagram_seguir", ...p }}>
          <Icon name="instagram" size={18} />Seguir no Instagram
        </TrackLink>
      </div>
      <p className="mt-3 text-sm text-fg-subtle">No Instagram: os Reels das missões e as novidades do app, em {instagram.usuario}.</p>
    </aside>
    </div>
  );
}

/** Linha curta logo abaixo da capa do vídeo do guia: quem quis ver o vídeo é o melhor público do canal. */
export function SeguirCanalLinha({ context }: { context: string }) {
  return (
    <p className="mt-2.5 text-[0.95rem] text-fg-muted no-print">
      Os vídeos das missões saem primeiro no{" "}
      <TrackLink {...ext} href={canal.inscrever} className="link font-semibold" event="cta_click" params={{ cta_key: "youtube_inscrever", placement: "video_do_guia", context }}>canal do YouTube: inscreva-se</TrackLink>.
    </p>
  );
}

/** Rodapé de todas as páginas. */
export function SeguirCanalRodape() {
  const pill = "inline-flex items-center gap-2 rounded-full border border-pink/50 px-4 py-2 text-[0.95rem] font-semibold text-fg hover:border-pink";
  return (
    <div className="mt-5 flex flex-wrap gap-2.5">
      <TrackLink {...ext} href={canal.inscrever} className={pill} event="cta_click" params={{ cta_key: "youtube_inscrever", placement: "rodape" }}>
        <Icon name="play" size={18} />Siga no YouTube
      </TrackLink>
      <TrackLink {...ext} href={instagram.url} className={pill} event="cta_click" params={{ cta_key: "instagram_seguir", placement: "rodape" }}>
        <Icon name="instagram" size={18} />Siga no Instagram
      </TrackLink>
      <TrackLink {...ext} href={grupo.url} className={pill} event="cta_click" params={{ cta_key: "whatsapp_grupo", placement: "rodape" }}>
        <Icon name="chat" size={18} />Grupo no WhatsApp
      </TrackLink>
    </div>
  );
}

/** Atalho no cabeçalho, em todas as páginas: ícone ao lado da busca. */
export function SeguirCanalCabecalho() {
  return (
    <TrackLink {...ext} href={canal.inscrever} className="size-10 sm:size-11 hidden min-[385px]:inline-flex xl:hidden 2xl:inline-flex items-center justify-center rounded-full text-pink hover:text-fg" event="cta_click" params={{ cta_key: "youtube_inscrever", placement: "cabecalho" }}>
      <Icon name="play" size={24} /><span className="sr-only">Siga o canal no YouTube</span>
    </TrackLink>
  );
}

/** No menu do celular, logo abaixo do cartão do app. */
export function SeguirCanalMenu() {
  const box = "flex items-center gap-3 rounded-[14px] border border-pink/50 bg-pink/5 p-3.5 no-underline";
  return (
    <div className="mt-3 grid gap-2.5">
      <TrackLink {...ext} href={canal.inscrever} className={box} event="cta_click" params={{ cta_key: "youtube_inscrever", placement: "menu_mobile" }}>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pink/15 text-pink"><Icon name="play" size={22} /></span>
        <span className="min-w-0">
          <span className="block font-display text-lg font-bold leading-tight text-fg">Siga no YouTube</span>
          <span className="block text-sm text-fg-muted">Missões secretas em vídeos de menos de 1 minuto</span>
        </span>
      </TrackLink>
      <TrackLink {...ext} href={instagram.url} className={box} event="cta_click" params={{ cta_key: "instagram_seguir", placement: "menu_mobile" }}>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pink/15 text-pink"><Icon name="instagram" size={22} /></span>
        <span className="min-w-0">
          <span className="block font-display text-lg font-bold leading-tight text-fg">Siga no Instagram</span>
          <span className="block text-sm text-fg-muted">Reels das missões e novidades do app</span>
        </span>
      </TrackLink>
      <TrackLink {...ext} href={grupo.url} className="flex items-center gap-3 rounded-[14px] border border-[#25d366]/50 bg-[#25d366]/5 p-3.5 no-underline" event="cta_click" params={{ cta_key: "whatsapp_grupo", placement: "menu_mobile" }}>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#25d366]/15 text-[#5fe39a]"><Icon name="chat" size={22} /></span>
        <span className="min-w-0">
          <span className="block font-display text-lg font-bold leading-tight text-fg">Grupo no WhatsApp</span>
          <span className="block text-sm text-fg-muted">Travou? Pergunta pra rapaziada</span>
        </span>
      </TrackLink>
    </div>
  );
}
