// Catálogo automotivo: a fonte central de dados de veículos do site (docs/21).
// Cada registro aponta para a FICHA de onde saiu (campo `ficha`). Nada aqui é inventado nem trazido de GTA V ou GTA Online:
// um teste (tests/veiculos.test.ts) confere que nome, fabricante, estilo, cor e valores aparecem no texto da ficha.
// O que a ficha não diz fica `null` (desconhecido), nunca "não" nem zero.
// Lugar, região, capítulo, requisitos, horário, selo e spoiler NÃO moram aqui: vêm da ficha na hora, para não duplicar.

export type TipoDeVeiculo = "carro" | "moto" | "militar" | "aeronave" | "barco";
export type Estilo = "supercarro" | "esportivo" | "muscle" | "suv" | "picape" | "sedan" | "conversivel" | "perua";
export type Cor = "rosa" | "roxo" | "dourado" | "preto" | "verde" | "vermelho" | "azul" | "amarelo";
/** Faixa de valor: quando as fontes divergem, guardamos o menor e o maior. `umaFonte` = só uma fonte dá o número. */
export interface Valor { min: number; max: number; umaFonte?: boolean; para?: string }

export interface VeiculoBase {
  id: string; ficha: string;
  /** Nome como a ficha escreve. Quando a ficha não dá o nome do modelo, é uma descrição e `semNome` é true. */
  nome: string; semNome?: boolean;
  fabricante: string | null; tipo: TipoDeVeiculo; estilo: Estilo | null; cores: Cor[];
  /** Detalhes para reconhecer o carro, com as palavras da ficha. */
  marcas: string[];
  /** true = a ficha diz que é único. null = a ficha não diz (não quer dizer que é comum). */
  unico: true | null;
  /** Versão especial de qual modelo, quando a ficha diz. */
  versaoDe: string | null;
  /** Comparação com carro real ou de filme que a FONTE faz. É semelhança apontada, não licença oficial. */
  lembra: string | null;
  /** Custo para registrar (ficar com o carro) e valor de venda, quando a ficha traz. */
  registro: Valor | null; venda: Valor | null;
  alarme: boolean | null; rastreador: "nao" | "sim" | "avancado" | null;
  /** A própria existência do veículo ali vem de fonte única ou não testada. */
  incerto?: true;
}

const v = (id: string, ficha: string, nome: string, fabricante: string | null, tipo: TipoDeVeiculo, extra: Partial<VeiculoBase> = {}): VeiculoBase =>
  ({ id, ficha, nome, fabricante, tipo, estilo: null, cores: [], marcas: [], unico: null, versaoDe: null, lembra: null, registro: null, venda: null, alarme: null, rastreador: null, ...extra });
const um = (n: number, extra: Partial<Valor> = {}): Valor => ({ min: n, max: n, ...extra });

export const catalogoDeVeiculos: VeiculoBase[] = [
  v("turbo-ruiner", "gta6-ruiner", "Turbo Ruiner", "Imponte", "carro", { estilo: "muscle", marcas: ["nitro"], alarme: false, registro: um(6000) }),
  v("hauners-rhino", "gta6-mile-zero", "Hauners Rhino", "Hauners", "militar", { marcas: ["tanque"] }),
  v("cacas-mile-zero", "gta6-mile-zero", "Caças da Mile Zero Air Station", null, "aeronave", { semNome: true, marcas: ["caças"] }),
  v("teniente-manana", "gta6-m7-junkyard", "Teniente Manana", "Teniente", "carro", { estilo: "conversivel" }),
  v("gauntlet-hellfire", "gta6-m7-junkyard", "Gauntlet Hellfire", null, "carro", { incerto: true }),
  v("hipercarro-boone", "gta6-boone-hipercarro", "Hipercarro do reboque do Boone Speedway", null, "carro", { semNome: true, estilo: "supercarro", marcas: ["hipercarro", "em cima de um reboque"], rastreador: "sim" }),
  v("royal-sanchez", "gta6-conteineres", "Royal Sanchez", null, "moto"),
  v("caliente-picador", "gta6-conteineres", "Caliente Picador", null, "carro", { estilo: "picape" }),
  v("bravado-banshee", "gta6-banshee", "Bravado Banshee", "Bravado", "carro", { estilo: "esportivo", registro: um(24500, { umaFonte: true }), venda: um(6650, { umaFonte: true }), alarme: true, rastreador: "sim" }),
  v("elegy-de-drift", "gta6-elegy-drift", "Elegy de drift", null, "carro", { marcas: ["preparado para drift"], alarme: true, rastreador: "sim" }),
  v("emperor-sultan", "gta6-sultan-moses", "Emperor Sultan", "Emperor", "carro", { registro: um(1600) }),
  v("lcc-monarch-avarus", "gta6-motoqueiros", "LCC Monarch Avarus", "LCC", "moto", { cores: ["roxo"], marcas: ["chopper"] }),
  v("pegassi-vitello", "gta6-vitello", "Pegassi Vitello", "Pegassi", "carro", { venda: um(17150, { para: "Randy" }), rastreador: "avancado" }),
  v("hauners-ridgway", "gta6-russo", "Hauners Ridgway", "Hauners", "militar", { marcas: ["blindado"] }),
  v("canis-gunrunner-kamacho", "gta6-carrier", "Canis Gunrunner Kamacho", "Canis", "carro", { registro: { min: 6700, max: 9000 }, venda: um(14825, { para: "Randy", umaFonte: true }), alarme: false, rastreador: "nao" }),
  v("anarchist-dominator", "gta6-dominator-anarchist", "Anarchist Dominator", "Vapid", "carro", { versaoDe: "Vapid Dominator 1965", marcas: ["melhorias modernas", "pintura fosca"] }),
  v("declasse-gin-tulip", "gta6-janjak", "Declasse Gin Tulip", "Declasse", "carro", { cores: ["rosa"] }),
  v("pegassi-charred-toros", "gta6-suv-la-perle", "Pegassi Charred Toros", "Pegassi", "carro", { estilo: "suv", cores: ["amarelo", "preto"], versaoDe: "Pegassi Toros", marcas: ["donk", "preto fosco", "neon amarelo", "placa GNG-5TA"], registro: { min: 8950, max: 14000 }, alarme: false, rastreador: "nao" }),
  v("pegassi-infernus-1996", "gta6-infernus", "Pegassi Infernus 1996", "Pegassi", "carro", { cores: ["roxo"], venda: um(15600, { para: "Randy", umaFonte: true }), rastreador: "avancado" }),
  v("pegassi-tempesta", "gta6-tempesta", "Pegassi Tempesta", "Pegassi", "carro"),
  v("pegassi-toros", "gta6-toros", "Pegassi Toros", "Pegassi", "carro"),
  v("piccia-furia", "gta6-furia", "Piccia Furia", "Piccia", "carro", { venda: um(20200, { para: "Randy", umaFonte: true }), rastreador: "avancado" }),
  v("piccia-dragon-gate-furia", "gta6-furia-dragon-gate", "Piccia Dragon Gate Furia", "Piccia", "carro", { unico: true, versaoDe: "Piccia Furia", marcas: ["desenho de dragão"], registro: um(36250), venda: um(30000, { para: "Randy" }), rastreador: "avancado" }),
  // Retrato de 12/12: a ficha passou a dar o modelo (Buckingham Bourbon Windsor) e a venda de US$ 22.150. O id fica (progresso salvo).
  v("seda-dourado-sound4sound", "gta6-sound4sound", "Bourbon Windsor dourado do Sound4Sound", "Buckingham", "carro", { cores: ["dourado"], venda: um(22150) }),
  v("supercarro-roxo-chatfield", "gta6-chatfield", "Supercarro roxo com nitro do Chatfield", null, "carro", { semNome: true, estilo: "supercarro", cores: ["roxo"], marcas: ["nitro"] }),
  v("maibatsu-penumbra-ff", "gta6-penumbra", "Maibatsu '97 Penumbra FF", "Maibatsu", "carro", { cores: ["verde"], lembra: "o Eclipse de Velozes e Furiosos", registro: um(6750, { para: "Moses" }), alarme: true }),
  v("progen-emerus", "gta6-vespucci-mansao", "Progen Emerus", "Progen", "carro", { marcas: ["rubi"] }),
  // Retrato do app de 08/12: três Emerus e o Cheetah dos murais do 1010.
  v("progen-honeycomb-emerus", "gta6-emerus-honeycomb", "Progen Honeycomb Emerus", "Progen", "carro", { estilo: "supercarro", cores: ["amarelo", "preto"], marcas: ["Ultra-Luxe"], registro: um(59900), venda: um(19900), alarme: true, rastreador: "avancado" }),
  v("progen-seaspray-emerus", "gta6-emerus-seaspray", "Progen Seaspray Emerus", "Progen", "carro", { cores: ["azul"], marcas: ["Stock Car"], registro: um(59900), venda: um(19900, { umaFonte: true }), alarme: true, rastreador: "avancado" }),
  v("progen-black-widow-emerus", "gta6-emerus-black-widow", "Progen Black Widow Emerus", "Progen", "carro", { marcas: ["destrancado"], registro: um(29900, { umaFonte: true }), rastreador: "nao" }),
  v("grotti-cheetah-1010", "gta6-murais-1010", "Grotti Cheetah '95", "Grotti", "carro", { marcas: ["pintura 1010"], registro: um(32750) }),
  v("pegassi-lustrous-toros", "gta6-casanova", "Pegassi Lustrous Toros", "Pegassi", "carro", { cores: ["dourado"], versaoDe: "Pegassi Toros", marcas: ["placa CASHTLKS"], registro: um(29900), alarme: true, rastreador: "avancado" }),
  v("grotti-itali-rsx", "gta6-rsx", "Grotti Itali RSX", "Grotti", "carro", { venda: um(16600, { para: "Randy", umaFonte: true }), registro: um(40650, { umaFonte: true }), alarme: true, rastreador: "avancado" }),
  v("elegy-anime-starfish", "gta6-starfish", "Elegy com pintura de anime", null, "carro", { marcas: ["pintura de anime exclusiva"] }),
  v("supercarro-leopardo-starfish", "gta6-starfish", "Supercarro com estampa de leopardo", null, "carro", { semNome: true, estilo: "supercarro", marcas: ["estampa de leopardo"] }),
  v("truffade-thrax-andrew-node", "gta6-flusher", "Truffade Thrax de Andrew Node", "Truffade", "carro", { unico: true, versaoDe: "Truffade Thrax", marcas: ["personalizado"], registro: um(70000), venda: um(20000, { umaFonte: true }), rastreador: "nao" }),
  v("pegassi-gold-rush-tempesta", "gta6-crimsonpalms", "Pegassi Gold Rush Tempesta", "Pegassi", "carro", { estilo: "supercarro", cores: ["dourado"], versaoDe: "Pegassi Tempesta", marcas: ["todo dourado"], lembra: "o Lamborghini Huracán, segundo uma fonte", rastreador: "avancado" }),
  v("pfister-growler", "gta6-growler", "Pfister Growler", "Pfister", "carro"),
  v("ascot-paragon", "gta6-paragon", "Ascot Paragon", "Ascot", "carro"),
  v("iates-leaf-links", "gta6-leaf-links", "Iates de luxo do Leaf Links", null, "barco", { semNome: true, marcas: ["iates"] }),
  v("helicoptero-tallaloko", "gta6-tallaloko", "Helicóptero grande do Lake Tallaloko", null, "aeronave", { semNome: true, marcas: ["helicóptero"] }),
  v("vapid-32-hustler", "gta6-hustler", "'32 Hustler", "Vapid", "carro"),
  v("dubsta-do-freddie", "gta6-freddie", "Dubsta do Freddie", null, "carro"),
  v("zombie-bobber-tommy", "gta6-portal-vice-city", "Zombie Bobber (a moto do Tommy)", null, "moto", { unico: true, marcas: ["bandeira americana"] }),
  v("bravado-driveshaft-gauntlet", "gta6-gauntlet-dom", "Bravado DriveShaft Gauntlet", "Bravado", "carro", { unico: true, estilo: "muscle", cores: ["azul"], versaoDe: "'69 Bravado Gauntlet Custom", marcas: ["azul desbotado e enferrujado", "compressor saindo do capô"], lembra: "o Dodge Charger de Dom Toretto" }),
  v("declasse-74-vamos-dom", "gta6-vamos-dom", "Declasse '74 Vamos", "Declasse", "carro", { cores: ["vermelho"], marcas: ["duas faixas pretas", "compressor exposto", "nitro"], lembra: "o Chevrolet Chevelle de Dom Toretto" }),
  v("declasse-ghosts-exposed-parkland", "gta6-ecto-parkland", "Declasse Ghosts Exposed Parkland", "Declasse", "carro", { estilo: "perua", marcas: ["pintura de caça-fantasmas"], lembra: "o Ecto-1", registro: um(10500), venda: um(2850), alarme: false, rastreador: "nao" }),
  v("imponte-bloodbath-phoenix", "gta6-slator-towing", "Imponte Bloodbath Phoenix", "Imponte", "carro", { unico: true }),
  v("declasse-vamos-moses", "gta6-vamos-moses", "Declasse Vamos do pedido do Moses", "Declasse", "carro", { venda: um(4200, { para: "Moses" }) }),
  v("principe-emilios-lectro", "gta6-emilios-lectro", "Principe Emilio's Lectro", "Principe", "moto", { unico: true, rastreador: "nao" }),
  v("pfister-growler-rosa", "gta6-growler-vanessa", "Pfister Growler rosa da Vanessa", "Pfister", "carro", { unico: true, cores: ["rosa"], versaoDe: "Pfister Growler", marcas: ["laço rosa na porta da garagem"], lembra: "um Porsche (a Pfister é a marca do jogo inspirada na Porsche)" }),
  v("spiderweb-coquette", "gta6-spiderweb-coquette", "Spiderweb Coquette", null, "carro", { venda: um(11200, { umaFonte: true }), registro: um(8750, { umaFonte: true }) }),
  v("declasse-impaler-80", "gta6-bad-driver-felipe", "Declasse Impaler '80", "Declasse", "carro", { unico: true }),
  // Veículos que vêm dentro de fichas de esconderijo (Missão 04): entram pelo valor de venda ou de registro que a ficha traz.
  v("vapid-cultivator-sandking", "gta6-weed-big-pine", "Vapid Cultivator Sandking", "Vapid", "carro", { estilo: "picape", alarme: false, registro: um(6300, { umaFonte: true }), venda: um(16170, { umaFonte: true }) }),
  v("canis-black-moth-kamacho", "gta6-watson-mansao", "Canis Black Moth Kamacho", "Canis", "carro", { estilo: "picape", registro: um(6700, { umaFonte: true }), venda: um(16315, { para: "Moses", umaFonte: true }) }),
  v("dundreary-cherry-bomb-chino", "gta6-saber", "Dundreary Cherry Bomb Chino", "Dundreary", "carro", { venda: um(11700, { umaFonte: true }) }),
  v("benefactor-nightlight-schafter", "gta6-casa-guardia", "Benefactor Nightlight Schafter", "Benefactor", "carro", { registro: um(3650), venda: um(8500) }),
  v("firebug-dominator", "gta6-cascara", "Firebug Dominator", null, "carro", { registro: um(2950, { umaFonte: true }), venda: um(6950, { umaFonte: true }) }),
  v("vapid-truth-justice-caracara", "gta6-june-warehouse", "Vapid Truth & Justice Caracara", "Vapid", "carro", { estilo: "picape", alarme: false, rastreador: "nao", venda: um(5900, { para: "Moses", umaFonte: true }) }),
  v("classique-emancipator-stallion", "gta6-tunel-prisao", "Classique Emancipator Stallion", "Classique", "carro", { marcas: ["nitro"], registro: um(10650, { umaFonte: true }), venda: um(2900, { umaFonte: true }) }),
  // Retrato do app de 28/12.
  v("maibatsu-memorial-sanchez", "gta6-serial-killer-waning-sands", "Maibatsu Memorial Sanchez", "Maibatsu", "moto", { unico: true, cores: ["verde"], marcas: ["de trilha"], registro: um(1200, { umaFonte: true }), venda: um(2750, { umaFonte: true }), rastreador: "nao" }),
  v("invetero-vice-vinyl-coquette", "gta6-vice-vinyl-coquette", "Invetero Vice Vinyl Coquette", "Invetero", "carro", { unico: true, cores: ["rosa"], versaoDe: "Coquette D10", marcas: ["pintura turquesa e rosa"], lembra: "o Chevrolet Corvette C8, segundo uma fonte", registro: um(28150, { umaFonte: true }), venda: um(8500, { umaFonte: true }), alarme: true, rastreador: "avancado" }),
  v("ubermacht-pop-art-cypher", "gta6-pop-art-cypher", "Übermacht Pop Art Cypher", "Übermacht", "carro", { cores: ["verde"], versaoDe: "Cypher", marcas: ["painéis coloridos"], registro: um(23000, { umaFonte: true }), alarme: true, rastreador: "sim" }),
  v("ubermacht-bareback-cypher", "gta6-bareback-cypher", "Übermacht Bareback Cypher", "Übermacht", "carro", { versaoDe: "Cypher", marcas: ["motor à mostra"] }),
  v("benefactor-lagoon-schafter", "gta6-lagoon-schafter", "Benefactor Lagoon Schafter", "Benefactor", "carro", { unico: true, cores: ["verde"], versaoDe: "Schafter S", marcas: ["verde-água", "dentro de contêiner"] }),
  // Retrato do app de 29/12.
  v("dinka-blista-liv-as1", "gta6-blista-liv", "Dinka Blista '85", "Dinka", "carro", { unico: true, cores: ["rosa", "roxo"], marcas: ["placa LIV AS1", "borboletas"] }),
  // Retrato do app de 01/01/2027.
  v("maibatsu-blue-drake-penumbra", "gta6-blue-drake-penumbra", "Maibatsu Blue Drake Penumbra", "Maibatsu", "carro", { unico: true, cores: ["vermelho", "rosa"], marcas: ["Zenshin", "aerofólio alto", "nitro"], rastreador: "nao" }),
  v("pfister-bubblegum-growler", "gta6-bubblegum-growler", "Pfister Bubblegum Growler", "Pfister", "carro", { cores: ["rosa"], marcas: ["Girlypop"], alarme: true }),
  v("pfister-pink-licorice-astron", "gta6-bubblegum-growler", "Pfister Pink Licorice Astron", "Pfister", "carro", { estilo: "suv", cores: ["preto", "rosa"], marcas: ["Girlypop"], registro: um(15500, { umaFonte: true }), venda: um(4200, { umaFonte: true }), alarme: true }),
  v("buckingham-princess-jubilee", "gta6-princess-jubilee", "Buckingham Princess Jubilee", "Buckingham", "carro", { cores: ["rosa"], marcas: ["Girlypop", "pneus mais grossos"] }),
  v("willard-preachers-moocher", "gta6-caminhao-olho", "Willard Preacher's Moocher", "Willard", "carro", { unico: true, versaoDe: "Willard Moocher '83", cores: ["verde"], marcas: ["motorhome", "olho pintado", "QR code"] }),
  v("calder-dot-matrix-dibnah", "gta6-dot-matrix-dibnah", "Calder Dot Matrix Dibnah", "Calder", "barco", { unico: true, marcas: ["pop art", "iate"] }),
  // Retrato do app de 01/01/2027, segunda rodada.
  v("brute-cherry-popper-boxville", "gta6-cherry-popper", "Brute Cherry Popper Boxville", "Brute", "carro", { unico: true, versaoDe: "Brute Boxville", cores: ["vermelho"], marcas: ["caminhão de sorvete", "casquinha no teto"], alarme: true, rastreador: "nao" }),
  // Retrato do app de 31/12.
  v("bf-muckspreader-bandito", "gta6-muckspreader-bandito", "BF Muckspreader Bandito", "BF", "carro", { unico: true, versaoDe: "BF '77 Bandito", cores: ["verde"], marcas: ["bugue", "pneus traseiros enormes"], registro: um(4750, { umaFonte: true }), venda: um(650, { umaFonte: true }), rastreador: "nao" }),
  // Retrato do app de 30/12.
  v("ocelot-bloodless-jugular", "gta6-bloodless-jugular", "Ocelot Bloodless Jugular", "Ocelot", "carro", { versaoDe: "Ocelot Jugular", marcas: ["pintura branca", "preparado para corrida"], registro: um(28550), venda: um(5005, { umaFonte: true }), rastreador: "sim" }),
  v("nagasaki-smokescreen-carbon-rs", "gta6-smokescreen-carbon-rs", "Nagasaki Smokescreen Carbon RS", "Nagasaki", "moto", { unico: true, versaoDe: "Nagasaki Carbon RS", registro: um(2600), venda: um(6150), rastreador: "nao" }),
  v("bravado-youga-xl-canarinho", "gta6-van-canarinho", "Bravado Youga XL '79", "Bravado", "carro", { cores: ["amarelo", "verde"], marcas: ["van", "faixas verdes", "teto verde-escuro"], lembra: "Dodge Ram Van de segunda geração", registro: um(10650), alarme: false, rastreador: "nao" }), // venda nula: o painel deu US$ 2.800 com a carga e a GTABase só dá a faixa do modelo
];
