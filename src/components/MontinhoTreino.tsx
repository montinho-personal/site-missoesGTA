"use client";
// Quadro com o link para o site do Montinho, dono do guia. Onde ele aparece: src/lib/treino.ts.
import { track } from "@/lib/analytics";
import { montinhoUrl } from "@/lib/treino";

export function MontinhoTreino({ context, campaign }: { context: string; campaign: string }) {
  return (
    <aside aria-label="Treino fora do jogo" className="max-w-3xl flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-ink-600 p-4 no-print">
      <p className="grow text-[0.97rem]">
        <strong className="font-display">E o treino fora do jogo?</strong>{" "}
        <span className="text-fg-muted">Treino de verdade, com o Montinho, o dono deste guia.</span>
      </p>
      <a href={montinhoUrl("dica", campaign)} target="_blank" rel="noopener" className="btn btn-ghost shrink-0" onClick={() => track("cta_click", { cta_key: "montinho_personal", placement: "dica", context })}>
        montinhopersonal.com.br
      </a>
    </aside>
  );
}
