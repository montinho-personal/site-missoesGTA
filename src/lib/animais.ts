// Botão "Animais" das listas (pedido do dono em 30/12/2026): páginas em que um bicho ou criatura é o assunto, conferidas uma a uma.
// As 15 primeiras são as mesmas do botão "Animais" do app; as duas últimas são artigos que só existem no site.
export const FICHAS_DE_ANIMAIS: ReadonlySet<string> = new Set([
  "animais-mutantes", "gato-fantasma-grayson", "cool-dog", "turista-urso", "barco-tubarao", "tootsie", "papagaio", "leviatan", "skunk-ape",
  "isca-candy-cane", "pesca-cal-phoenix", "cacadores", "dica-caca", "camera-turista", "faca-tubarao",
  "pesca", "animais-do-snapmatic",
].map((x) => `gta6-${x}`));

export const ehDeAnimal = (e: { id: string }): boolean => FICHAS_DE_ANIMAIS.has(e.id);
/** Âncora que já abre a lista com o botão ligado. Não cria endereço novo para o Google. */
export const ANCORA_ANIMAIS = "animais";
