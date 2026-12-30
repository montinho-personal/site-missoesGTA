// Foto do prêmio de cada missão, para o círculo nos cartões de novidades da home e, desde o "pode" de 30/12/2026, na página da missão e nos cartões das listas (D-102 do app).
// As fotos são feitas na sessão do app (public/premios/v1 de lá) e copiadas para public/arte/premios/<app_ref>.webp, 400 x 400, sem texto.
// Ficha que não está aqui segue só com o selo. São imagens do jogo: se a Rockstar reclamar, saem junto com o mapa.
export const PREMIOS_COM_FOTO = new Set([
  "casa-pintada-capri", "crimsonpalms", "dolce-vita-rsx", "emerus-ocean-beach", "flusher",
  "furia-dragon-gate", "growler-vanessa", "ovo", "revista-1159", "spiderweb-coquette",
]);
export const fotoDoPremio = (appRef: string | null) => (appRef && PREMIOS_COM_FOTO.has(appRef) ? `/arte/premios/${appRef}.webp` : null);
