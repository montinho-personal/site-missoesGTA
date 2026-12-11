// Vídeo de apresentação do app nos artigos (guias): toca aqui mesmo, logo depois da resposta, com o botão do app embaixo.
// Pedido do dono em 10/12/2026. Só a capa carrega; o YouTube (sem cookies) abre no toque.
import { Icon } from "./Icon";
import { TrackLink } from "./client";
import { TrailerCompact } from "./TrailerVideo";

export function VideoDoApp({ slug, total, context }: { slug: string; total: number; context: string }) {
  return (
    <aside data-video-app aria-labelledby="h-video-app" className="card max-w-3xl overflow-hidden border-violet/50 bg-gradient-to-br from-violet-strong/25 via-ink-800 to-ink-800 p-5 sm:p-6 no-print">
      <p className="label text-violet inline-flex items-center gap-2"><Icon name="phone" size={15} />O app em 1 minuto</p>
      <h2 id="h-video-app" className="mt-2 font-display text-xl sm:text-2xl font-extrabold leading-tight">Tudo isto no mapa, com o passo a passo de {total} segredos</h2>
      <div className="mt-4"><TrailerCompact placement="article_after_answer_video" /></div>
      <div className="mt-4">
        <TrackLink href={`/app/?utm_source=site&utm_medium=video-app&utm_campaign=${encodeURIComponent(slug)}`} className="btn btn-app" event="cta_click" params={{ cta_key: "video_app", placement: "article_after_answer", context }}>
          Conhecer o app<Icon name="arrow" size={18} />
        </TrackLink>
      </div>
    </aside>
  );
}
