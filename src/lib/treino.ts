// Onde aparece o link para o site do Montinho, dono do guia. Decisões dele:
// 04/12/2026, nas dicas do Treino de Leonida; 26/12/2026, também no artigo de Fitness e na página Sobre. Em nenhuma outra.
export function ehTreino(tags: string[] | null | undefined): boolean {
  return (tags ?? []).includes("treino-de-leonida");
}

const ARTIGO_FITNESS = "gta6-fitness";

/** Campanha do quadro "E o treino fora do jogo?" nesta página, ou null quando ele não aparece. */
export function campanhaDoTreino(entry: { id: string; tags?: string[] | null }): string | null {
  return ehTreino(entry.tags) ? "treino_de_leonida" : entry.id === ARTIGO_FITNESS ? "fitness" : null;
}

export const montinhoUrl = (medium: string, campaign: string) =>
  `https://montinhopersonal.com.br/?utm_source=missoessecretasgta&utm_medium=${medium}&utm_campaign=${campaign}`;
