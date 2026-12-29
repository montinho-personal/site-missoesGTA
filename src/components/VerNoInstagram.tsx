// Linha discreta embaixo do vídeo: o mesmo conteúdo em Reel, para quem prefere o Instagram (pedido do dono em 29/12/2026).
// O convite principal da ficha continua sendo o app.
import { enderecoDoReel, reelsDe } from "@/lib/reels-do-canal";
import { Icon } from "./Icon";
import { TrackLink } from "./client";

export function VerNoInstagram({ context }: { context: string }) {
  const reels = reelsDe(context);
  if (reels.length === 0) return null;
  return (
    <p data-reels-do-canal className="no-print max-w-3xl flex flex-wrap items-center gap-x-4 gap-y-1">
      {reels.map((v) => (
        <TrackLink key={v.codigo} href={enderecoDoReel(v.codigo)} external className="link inline-flex min-h-11 items-center gap-2 text-[0.95rem]"
          event="cta_click" params={{ cta_key: "instagram_reel", placement: "ficha", context }}>
          <Icon name="instagram" size={18} />Ver no Instagram{v.rotulo ? `: ${v.rotulo}` : ""}
        </TrackLink>
      ))}
    </p>
  );
}
