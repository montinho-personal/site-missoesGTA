// Convite para seguir o canal do YouTube (pedido do dono em 10/12/2026). Sem número inflado e sem promessa que o canal
// não cumpre: diz o que o canal tem e abre o pedido de inscrição do próprio YouTube.
import { Icon } from "./Icon";
import { TrackLink } from "./client";
import { canal } from "@/lib/site";

const ext = { external: true } as const;

/** Cartão no fim do artigo: quem leu até aqui quer mais. */
export function SeguirCanal({ context, placement = "fim_do_artigo" }: { context: string; placement?: string }) {
  return (
    <aside data-seguir-canal aria-labelledby="h-canal" className="card max-w-3xl border-pink/40 bg-gradient-to-br from-pink/10 via-ink-800 to-ink-800 p-5 sm:p-6 no-print">
      <p className="label text-pink inline-flex items-center gap-2"><Icon name="play" size={16} />No YouTube</p>
      <h2 id="h-canal" className="mt-2 font-display text-xl sm:text-2xl font-extrabold leading-tight">Missões secretas em vídeos de 40 segundos</h2>
      <p className="mt-2 text-fg-muted">O lugar no mapa, o passo a passo e o prêmio, direto ao ponto. Inscreva-se no canal para ver as próximas antes de todo mundo.</p>
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <TrackLink {...ext} href={canal.inscrever} className="btn btn-primary" event="cta_click" params={{ cta_key: "youtube_inscrever", placement, context }}>
          <Icon name="play" size={18} />Inscrever-se no canal
        </TrackLink>
        <TrackLink {...ext} href={canal.url} className="link text-[0.97rem]" event="cta_click" params={{ cta_key: "youtube_canal", placement, context }}>Ver os vídeos do canal</TrackLink>
      </div>
    </aside>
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
  return (
    <TrackLink {...ext} href={canal.inscrever} className="mt-5 inline-flex items-center gap-2 rounded-full border border-pink/50 px-4 py-2 text-[0.95rem] font-semibold text-fg hover:border-pink" event="cta_click" params={{ cta_key: "youtube_inscrever", placement: "rodape" }}>
      <Icon name="play" size={18} />Siga no YouTube
    </TrackLink>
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
  return (
    <TrackLink {...ext} href={canal.inscrever} className="mt-3 flex items-center gap-3 rounded-[14px] border border-pink/50 bg-pink/5 p-3.5 no-underline" event="cta_click" params={{ cta_key: "youtube_inscrever", placement: "menu_mobile" }}>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pink/15 text-pink"><Icon name="play" size={22} /></span>
      <span className="min-w-0">
        <span className="block font-display text-lg font-bold leading-tight text-fg">Siga no YouTube</span>
        <span className="block text-sm text-fg-muted">Missões secretas em vídeos de 40 segundos</span>
      </span>
    </TrackLink>
  );
}
