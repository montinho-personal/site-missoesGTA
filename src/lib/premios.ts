// Foto do prêmio de cada missão, para o círculo nos cartões de novidades da home e, desde o "pode" de 30/12/2026, na página da missão e nos cartões das listas (D-102 do app).
// As fotos são feitas na sessão do app (public/premios/v1 de lá) e copiadas para public/arte/premios/<app_ref>.webp, 400 x 400, sem texto.
// Ficha que não está aqui segue só com o selo. São imagens do jogo: se a Rockstar reclamar, saem junto com o mapa.
export const PREMIOS_COM_FOTO = new Set([
  "casa-pintada-capri", "crimsonpalms", "dolce-vita-rsx", "emerus-ocean-beach", "flusher",
  "furia-dragon-gate", "growler-vanessa", "ovo", "revista-1159", "spiderweb-coquette",
  "bloodless-jugular", "smokescreen-carbon-rs", "starfish", "van-canarinho",
  "fonte-juventude", "muckspreader-bandito",
  "armazem-bluegrass", "chameleon-elegy", "fr36-gellhorn", "status-rsx",
  "vitello", "penumbra", "princess-jubilee",
  "bubblegum-growler", "casanova", "picape-palafita-gellhorn", "schutzen-catalan", "vice-vinyl-coquette",
]);
export const fotoDoPremio = (appRef: string | null) => (appRef && PREMIOS_COM_FOTO.has(appRef) ? `/arte/premios/${appRef}.webp` : null);

// Foto grande do carro no alto da ficha (pedido do dono em 30/12/2026: "a melhor imagem, que dê vontade de ter aquele carro e saiba identificar bem").
// Em public/arte/carros/<app_ref>.webp. O padrão é 1080 x 810; foto menor diz o tamanho em `lado` e não é esticada na tela. Só entra carro inteiro, de frente ou três quartos, nítido, sem gente na frente e na VERSÃO
// que a ficha entrega: foto da versão pintada não serve para a ficha do modelo comum.
const CARROS_COM_FOTO: Record<string, { nome: string; alt: string; lado?: [number, number] }> = {
  "alvino-starfish": { nome: "Principe Burnished Alvino", alt: "Principe Burnished Alvino no GTA 6: moto esportiva roxa e preta com rodas douradas, vista de lado" },
  "crimsonpalms": { nome: "Pegassi Gold Rush Tempesta", alt: "Pegassi Gold Rush Tempesta no GTA 6: supercarro todo dourado, visto de frente em três quartos" },
  "emerus-ocean-beach": { nome: "Progen Emerus de Ocean Beach", alt: "Progen Emerus de Ocean Beach no GTA 6: supercarro cinza-escuro com detalhe verde-limão, dentro da garagem" },
  "furia-dragon-gate": { nome: "Piccia Dragon Gate Furia", alt: "Piccia Dragon Gate Furia no GTA 6: supercarro com pintura de dragão em laranja e cinza, visto de frente em três quartos" },
  "growler-vanessa": { nome: "Pfister Growler rosa da Vanessa", alt: "Pfister Growler rosa da Vanessa no GTA 6: esportivo rosa-claro, visto de frente em três quartos" },
  "gauntlet-dom": { nome: "Bravado DriveShaft Gauntlet", alt: "Bravado DriveShaft Gauntlet no GTA 6: muscle car azul enferrujado, com o compressor saindo do capô, visto de frente em três quartos", lado: [860, 645] },
  "casa-pintada-capri": { nome: "Pegassi Splattered Vitello", alt: "Pegassi Splattered Vitello no GTA 6: supercarro com pintura respingada em rosa, amarelo e laranja, visto de frente em três quartos" },
  "spiderweb-coquette": { nome: "Spiderweb Coquette", alt: "Spiderweb Coquette no GTA 6: esportivo clássico vermelho, visto de frente em três quartos", lado: [400, 300] },
  "dolce-vita-rsx": { nome: "Grotti Dolce Vita RSX", alt: "Grotti Dolce Vita RSX no GTA 6: supercarro cinza e vermelho com faixas verde e branca, visto de frente em três quartos", lado: [400, 300] },
  "flusher": { nome: "Truffade Thrax de Andrew Node", alt: "Truffade Thrax de Andrew Node no GTA 6: hipercarro preto com detalhes alaranjados, visto de frente em três quartos", lado: [400, 400] },
};
export const REFS_COM_CARRO = Object.keys(CARROS_COM_FOTO);
export const fotoDoCarro = (appRef: string | null) => (appRef && CARROS_COM_FOTO[appRef] ? { src: `/arte/carros/${appRef}.webp`, ...CARROS_COM_FOTO[appRef] } : null);
