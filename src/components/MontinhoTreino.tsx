"use client";
// Link para o site do Montinho, dono do guia. Decisão dele em 04/12/2026:
// aparece só nas dicas do Treino de Leonida (etiqueta "treino-de-leonida"), em nenhuma outra página.
import { track } from "@/lib/analytics";

export const MONTINHO_URL = "https://montinhopersonal.com.br/?utm_source=missoessecretasgta&utm_medium=dica&utm_campaign=treino_de_leonida";

export function MontinhoTreino({ context }: { context: string }) {
  return (
    <aside aria-label="Treino fora do jogo" className="max-w-3xl flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-ink-600 p-4 no-print">
      <p className="grow text-[0.97rem]">
        <strong className="font-display">E o treino fora do jogo?</strong>{" "}
        <span className="text-fg-muted">Treino de verdade, com o Montinho, o dono deste guia.</span>
      </p>
      <a href={MONTINHO_URL} target="_blank" rel="noopener" className="btn btn-ghost shrink-0" onClick={() => track("cta_click", { cta_key: "montinho_personal", placement: "dica", context })}>
        montinhopersonal.com.br
      </a>
    </aside>
  );
}
