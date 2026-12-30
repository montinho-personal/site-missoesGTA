// Foto do prêmio de cada missão, para o círculo nos cartões de novidades da home e, desde o "pode" de 30/12/2026, na página da missão e nos cartões das listas (D-102 do app).
// As fotos são feitas na sessão do app (public/premios/v1 de lá) e copiadas para public/arte/premios/<app_ref>.webp, 400 x 400, sem texto.
// Ficha que não está aqui segue só com o selo. São imagens do jogo: se a Rockstar reclamar, saem junto com o mapa.
export const PREMIOS_COM_FOTO = new Set([
  "casa-pintada-capri", "crimsonpalms", "dolce-vita-rsx", "emerus-ocean-beach", "flusher",
  "furia-dragon-gate", "growler-vanessa", "ovo", "revista-1159", "spiderweb-coquette",
]);
export const fotoDoPremio = (appRef: string | null) => (appRef && PREMIOS_COM_FOTO.has(appRef) ? `/arte/premios/${appRef}.webp` : null);

// Foto grande do carro no alto da ficha (pedido do dono em 30/12/2026: "a melhor imagem, que dê vontade de ter aquele carro e saiba identificar bem").
// Em public/arte/carros/<app_ref>.webp, 1080 x 810. Só entra carro inteiro, de frente ou três quartos, nítido, sem gente na frente e na VERSÃO
// que a ficha entrega: foto da versão pintada não serve para a ficha do modelo comum.
const CARROS_COM_FOTO: Record<string, { nome: string; alt: string }> = {
  "alvino-starfish": { nome: "Principe Burnished Alvino", alt: "Principe Burnished Alvino no GTA 6: moto esportiva roxa e preta com rodas douradas, vista de lado" },
  "crimsonpalms": { nome: "Pegassi Gold Rush Tempesta", alt: "Pegassi Gold Rush Tempesta no GTA 6: supercarro todo dourado, visto de frente em três quartos" },
  "emerus-ocean-beach": { nome: "Progen Emerus de Ocean Beach", alt: "Progen Emerus de Ocean Beach no GTA 6: supercarro cinza-escuro com detalhe verde-limão, dentro da garagem" },
  "furia-dragon-gate": { nome: "Piccia Dragon Gate Furia", alt: "Piccia Dragon Gate Furia no GTA 6: supercarro com pintura de dragão em laranja e cinza, visto de frente em três quartos" },
  "growler-vanessa": { nome: "Pfister Growler rosa da Vanessa", alt: "Pfister Growler rosa da Vanessa no GTA 6: esportivo rosa-claro, visto de frente em três quartos" },
};
export const REFS_COM_CARRO = Object.keys(CARROS_COM_FOTO);
export const fotoDoCarro = (appRef: string | null) => (appRef && CARROS_COM_FOTO[appRef] ? { src: `/arte/carros/${appRef}.webp`, ...CARROS_COM_FOTO[appRef] } : null);
