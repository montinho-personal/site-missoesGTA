// Nomes populares que os jogadores digitam na busca, por ficha do app (app_ref).
// Vêm da sessão do app (D-074, lista de 10/12/2026): título de vídeo do guia, reel indicado
// pelo Montinho ou referência que a própria ficha cita. O apelido só leva até a ficha:
// não aparece no texto dela e nada diz que o jogo usa esse nome.
export const APELIDOS: Record<string, string[]> = {
  "capri-cops": ["missão da milícia", "missão secreta da milícia", "milícia", "milicianos", "ser preso em Capri", "polícia de Capri", "escopeta da polícia"],
  "spiderweb-coquette": ["carro do Homem-Aranha", "Homem-Aranha", "Spider-Man", "carro de teia", "carro da aranha"],
  "growler-vanessa": ["Porsche rosa", "carro rosa", "carro rosa da Lucia", "carro da Vanessa"],
  "old-goliath": ["esquentar o relacionamento", "relacionamento do Jason e da Lucia", "casal", "namoro", "árvore do casal", "coração na árvore"],
  "ganado-mcclane": ["carro do Jason", "carro do Jason de volta", "recuperar o carro do Jason"],
  "scared-shit": ["La Casa de Papel", "macacão de La Casa de Papel", "macacão vermelho", "roupa de La Casa de Papel"],
  "penumbra": ["carro do Velozes e Furiosos", "carro do Brian", "Eclipse verde", "Mitsubishi Eclipse", "carro do Paul Walker"],
  "ecto-parkland": ["carro dos Caça-Fantasmas", "Caça-Fantasmas", "Ghostbusters", "Ecto-1"],
  "murais-1010": ["Ferrari roxa", "Ferrari de graça", "supercarro roxo", "carro dos murais", "carro dos grafites", "fotos dos murais"],
  "sunlite": ["arma do Scarface", "Tony Montana", "motel do Scarface"],
  "quatro-cavaleiros": ["70 mil dólares", "70 mil em 2 minutos", "67 mil em joias", "joias", "cabana do ritual", "sala do ritual", "Four Horsemen"],
  "weed-big-pine": ["fábrica de maconha", "fábrica abandonada", "plantação de maconha", "caminhonete da fábrica", "caminhonete de graça", "submetralhadora lendária"],
  "apollo": ["armazém vermelho", "armazém dos 20 mil", "armazém com 20 mil", "vans dos ursinhos", "van dos ursinhos", "carta Leroy Rook"],
};

export const apelidosDe = (appRef: string | null | undefined): string[] => (appRef ? APELIDOS[appRef] ?? [] : []);
