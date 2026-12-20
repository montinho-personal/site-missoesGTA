// Nomes populares que os jogadores digitam na busca, por ficha do app (app_ref).
// Vêm da sessão do app (D-074, listas de 10/12, 11/12, 17/12 e 19/12/2026; a de 11/12 saiu da pesquisa em docs/pesquisa/2026-12-11-piloto-fichas.md, conferida pelo app): título de vídeo do guia, reel indicado
// pelo Montinho ou referência que a própria ficha cita. O apelido só leva até a ficha:
// não aparece no texto dela e nada diz que o jogo usa esse nome.
export const APELIDOS: Record<string, string[]> = {
  "capri-cops": ["missão da milícia", "missão secreta da milícia", "milícia", "milicianos", "ser preso em Capri", "polícia de Capri", "escopeta da polícia", "policiais corruptos de Capri", "policiais corruptos"],
  "spiderweb-coquette": ["carro do Homem-Aranha", "Homem-Aranha", "Spider-Man", "carro de teia", "carro da aranha"],
  "growler-vanessa": ["Porsche rosa", "carro rosa", "carro rosa da Lucia", "carro da Vanessa", "garagem grátis"],
  "old-goliath": ["esquentar o relacionamento", "relacionamento do Jason e da Lucia", "casal", "namoro", "árvore do casal", "coração na árvore", "Árvore do Amor", "Velho Golias"],
  "ganado-mcclane": ["carro do Jason", "carro do Jason de volta", "recuperar o carro do Jason", "carro antigo do Jason", "garagem do Jason"],
  "scared-shit": ["La Casa de Papel", "macacão de La Casa de Papel", "macacão vermelho", "roupa de La Casa de Papel", "traje de La Casa de Papel", "roupa vermelha"],
  "penumbra": ["carro do Velozes e Furiosos", "carro do Brian", "Eclipse verde", "Mitsubishi Eclipse", "carro do Paul Walker"],
  "ecto-parkland": ["carro dos Caça-Fantasmas", "Caça-Fantasmas", "Ghostbusters", "Ecto-1"],
  "murais-1010": ["Ferrari roxa", "Ferrari de graça", "supercarro roxo", "carro dos murais", "carro dos grafites", "fotos dos murais", "Cheetah grátis", "garagem grátis", "5 murais"],
  "sunlite": ["arma do Scarface", "Tony Montana", "motel do Scarface", "arma secreta do Scarface", "Little Friend"],
  "quatro-cavaleiros": ["70 mil dólares", "70 mil em 2 minutos", "67 mil em joias", "joias", "cabana do ritual", "sala do ritual", "Four Horsemen", "mistério dos 4 cavalos", "enigma dos cavalos", "quatro cavalos"],
  "weed-big-pine": ["fábrica de maconha", "fábrica abandonada", "plantação de maconha", "caminhonete da fábrica", "caminhonete de graça", "submetralhadora lendária"],
  "apollo": ["armazém vermelho", "armazém dos 20 mil", "armazém com 20 mil", "vans dos ursinhos", "van dos ursinhos", "carta Leroy Rook", "galpão vermelho", "galpão da Apollo"],
  "torre-badger": ["sniper de graça", "sniper grátis", "sniper e paraquedas"],
  "caranguejo": ["caranguejo gigante", "código do caranguejo", "laboratório do caranguejo"],
  "portal-vice-city": ["Tommy Vercetti", "camisa do Tommy", "moto do Tommy"],
  "gauntlet-dom": ["carro do Toretto", "Dominic Toretto", "Dodge Charger"],
  "alien": ["easter egg do alien", "alienígena"],
  "hyde": ["Jogos Vorazes"],
  "circulos-inferno": ["Satanás", "Satã", "lutar contra o diabo"],
  "manatee": ["motel do tigre", "tigre no motel"],
  "ovo": ["ninho", "torre mais alta"],
  "tunel-prisao": ["túnel secreto", "túnel da prisão"],
  "vault": ["rádio secreta", "The Sniper of La Perle"],
  "montana-cereza": ["carro do Tony Montana", "carro do Scarface", "easter egg de Scarface", "conversível vermelho"],
  "picape-palafita-gellhorn": ["picape com snorkel", "caminhonete que anda na água", "picape secreta"],
  "status-rsx": ["Ferrari de corrida", "Ferrari no guincho", "Ferrari no reboque"],
  "camera-turista": ["câmera do turista", "câmera fotográfica", "roubar câmera"],
  "pixel-elegy": ["Skyline do Brian", "Skyline", "carro do Brian", "Velozes e Furiosos", "Paul Walker", "Skyline R34"],
  "leviatan": ["Leviatã", "monstro marinho", "esqueleto gigante", "monstro do mar"],
  "chameleon-elegy": ["Skyline camaleão", "Nissan Skyline camaleão", "Skyline que muda de cor", "carro que muda de cor"],
  "chapeu-faca-donnie": ["faca do Donnie", "chapéu do Donnie", "faca lendária", "herança do Donnie"],
  "fr36-gellhorn": ["carro mais rápido do GTA 6", "carro mais rápido", "Fathom FR36", "FR36"],
  "schutzen-dwnply": ["carro do DWNPLY", "carro do rapper", "Schutzen rosa", "carro do Downplay"],
  "cofre-mount-hailes": ["senha do cofre do clube de golfe", "código do cofre do golfe", "cofre do golfe", "senha cofre golfe"],
};

export const apelidosDe = (appRef: string | null | undefined): string[] => (appRef ? APELIDOS[appRef] ?? [] : []);
