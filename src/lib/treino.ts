// O link para o site do Montinho aparece só nas dicas do Treino de Leonida (decisão dele em 04/12/2026).
export function ehTreino(tags: string[] | null | undefined): boolean {
  return (tags ?? []).includes("treino-de-leonida");
}
