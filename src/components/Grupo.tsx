// Convite para o grupo de WhatsApp (pedido do dono em 28/12/2026). Aparece onde a pessoa tem uma dúvida ou já é cliente:
// fim de artigo e ferramenta, busca sem resultado, ajuda, menu, rodapé e depois da compra. Fica fora do miolo da página de
// venda do app e da barra fixa, para não disputar com a compra. Todo clique vira cta_click com cta_key "whatsapp_grupo".
import { Icon } from "./Icon";
import { TrackLink } from "./client";
import { grupo } from "@/lib/site";

const evento = (placement: string, context?: string) => ({ cta_key: "whatsapp_grupo", placement, ...(context ? { context } : {}) });
const verde = "border border-[#25d366]/60 text-[#5fe39a] hover:bg-[#25d366]/10";

/** Botão direto para o WhatsApp. */
export function BotaoGrupo({ placement, context, children = "Entrar no grupo", className = "" }: { placement: string; context?: string; children?: React.ReactNode; className?: string }) {
  return (
    <TrackLink external href={grupo.url} className={`btn ${verde} ${className}`} event="cta_click" params={evento(placement, context)}>
      <Icon name="chat" size={18} />{children}
    </TrackLink>
  );
}

/** Cartão curto: quem leu tudo e ainda ficou com dúvida. */
export function ConviteGrupo({ placement, context, titulo = "Ainda travou? Pergunta no grupo", texto = "A rapaziada se ajuda no WhatsApp: dúvida, segredo novo e carro raro. É de graça." }: { placement: string; context?: string; titulo?: string; texto?: string }) {
  return (
    <aside data-grupo aria-label="Grupo de WhatsApp" className="card max-w-3xl border-[#25d366]/40 p-5 sm:flex sm:items-center sm:gap-5 no-print">
      <div className="flex gap-3.5 grow">
        <span className="mt-0.5 shrink-0 text-[#5fe39a]"><Icon name="chat" size={26} /></span>
        <div>
          <p className="font-display text-lg font-bold leading-snug">{titulo}</p>
          <p className="mt-1 text-[0.95rem] text-fg-muted">{texto}</p>
        </div>
      </div>
      <BotaoGrupo placement={placement} context={context} className="mt-4 w-full shrink-0 sm:mt-0 sm:w-auto" />
    </aside>
  );
}
