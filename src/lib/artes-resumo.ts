// Arte-resumo dos artigos (pedido do dono em 30/12/2026): uma imagem nossa com os números do artigo.
// Cada uma sai em dois arquivos, feitos por scripts/artes-resumo.ts a partir dos dados daqui:
//   <arquivo>.webp              1200×1200, aparece no artigo, no sitemap de imagens e no schema
//   <arquivo>-compartilhar.jpg  1200×630, é a imagem do link no WhatsApp, Instagram, Facebook e X
// Só ilustração nossa (arte-fontes/ e public/arte/), nada da Rockstar. Todo número tem de estar no texto do artigo:
// mudou o artigo, muda aqui, roda o script de novo e sobe a "versao" (os aplicativos guardam a imagem antiga pelo endereço).
export interface ItemDaArte { n: string; t: string; /** Detalhe, só na arte de dentro do artigo. */ d: string; cor?: string }
export interface ArteResumo {
  /** Nome do arquivo, sem extensão: é lido pela busca de imagens. */
  arquivo: string; versao: number; data: string;
  /** Ilustração de fundo, a partir da raiz do projeto. */
  fundo: string; posicao?: string;
  titulo: string; sub: string; itens: ItemDaArte[];
  /** Os três dados da imagem do link: ali a letra tem de ser grande. */
  link: [string, string, string?][];
  /** O que a imagem mostra, para quem não vê. */
  alt: string; legenda: string;
}

const ROSA = "#ff5c9d";
export const COR_PADRAO = ROSA;
const data = "2026-12-30";

export const ARTES_RESUMO: Record<string, ArteResumo> = {
  "gta6-base-jump": {
    arquivo: "base-jump-gta-6-onde-ficam-25-saltos", versao: 1, data, fundo: "public/arte/easter-eggs.webp", posicao: "50% 30%",
    titulo: "Os 25 saltos de paraquedas", sub: "Onde ficam os BASE jumps do GTA 6",
    itens: [
      { n: "7", t: "Tequesta", d: "Três são em torres vizinhas" }, { n: "7", t: "Downtown", d: "Quatro saem de heliponto" },
      { n: "3", t: "Bayside", d: "No alto dos prédios" }, { n: "4", t: "Praias e Little Cuba", d: "La Villette é o mais baixo dos prédios" },
      { n: "4", t: "Fora de Vice City", d: "2 antenas e 2 penhascos. O mais alto: 400 metros" },
    ],
    link: [["21", "Em Vice City"], ["2", "Em antenas"], ["2", "Em penhascos"]],
    alt: "Resumo dos 25 saltos BASE do GTA 6 por região: 7 em Tequesta, 7 em Downtown, 3 em Bayside, 4 nas praias e em Little Cuba e 4 fora de Vice City.",
    legenda: "Os 25 saltos de paraquedas, por região.",
  },
  "gta6-tatuagens-secretas": {
    arquivo: "tatuagens-secretas-gta-6-17-revistas", versao: 1, data, fundo: "public/arte/armas-e-itens.webp", posicao: "50% 55%",
    titulo: "As 17 revistas de tatuagem", sub: "Onde ficam as tatuagens secretas do GTA 6",
    itens: [
      { n: "7", t: "Condado de Kelly", d: "A mais barata está em Port Gellhorn" }, { n: "6", t: "Condado de Lummox", d: "Duas ficam no Mount Kalaga" },
      { n: "4", t: "Vice City, Hamlet e Keys", d: "Uma delas numa festa na praia" }, { n: "23", t: "Tatuagens", d: "Seis revistas liberam duas" },
      { n: "US$", t: "De 410 a 2.410", d: "Preço de cada uma, em qualquer dos 11 estúdios" },
    ],
    link: [["7", "Em Kelly"], ["6", "Em Lummox"], ["4", "Vice City e Keys"]],
    alt: "Resumo das 17 revistas de tatuagem do GTA 6: 7 no Condado de Kelly, 6 em Lummox e 4 em Vice City, Hamlet e Keys. Liberam 23 tatuagens, de US$ 410 a US$ 2.410.",
    legenda: "As 17 revistas de tatuagem, por região.",
  },
  "gta6-cabelos-e-barbas": {
    arquivo: "cabelos-e-barbas-secretos-gta-6", versao: 1, data, fundo: "public/arte/hero.webp", posicao: "88% 30%",
    titulo: "Cabelos e barbas secretos", sub: "28 revistas de estilo escondidas no GTA 6",
    itens: [
      { n: "7", t: "Cabelos do Jason", d: "De US$ 65 a US$ 245" }, { n: "6", t: "Barbas do Jason", d: "De US$ 45 a US$ 90" },
      { n: "7", t: "Cabelos da Lucia", d: "De US$ 55 a US$ 156" }, { n: "8", t: "Maquiagens da Lucia", d: "De US$ 60 a US$ 160" },
      { n: "18", t: "Salões no mapa", d: "Encurtar a barba no espelho é de graça" },
    ],
    link: [["14", "Cabelos"], ["6", "Barbas"], ["8", "Maquiagens"]],
    alt: "Resumo dos estilos secretos do GTA 6: 7 cabelos e 6 barbas do Jason, 7 cabelos e 8 maquiagens da Lucia, com a faixa de preço de cada grupo, e 18 salões no mapa.",
    legenda: "Os 28 estilos secretos do Jason e da Lucia.",
  },
  "gta6-garagens": {
    arquivo: "garagens-gta-6-quantas-sao-e-precos", versao: 1, data, fundo: "public/arte/veiculos.webp", posicao: "50% 40%",
    titulo: "Todas as 21 garagens", sub: "Quantas são e como conseguir no GTA 6",
    itens: [
      { n: "8", t: "À venda", d: "De US$ 5.000 a US$ 50.000" }, { n: "4", t: "Grátis na história", d: "Capítulos 2, 4 e 5" },
      { n: "6", t: "Prêmio de segredos", d: "Murais, pesca, lista do Randy" }, { n: "3", t: "Edições especiais", d: "Pré-venda, Ultimate e GTA+" },
      { n: "20%", t: "De desconto", d: "As oito: de US$ 200.000 para US$ 160.000" },
    ],
    link: [["8", "À venda"], ["4", "Grátis na história"], ["6", "Prêmio de segredos"]],
    alt: "Resumo das 21 garagens do GTA 6: 8 à venda, de US$ 5.000 a US$ 50.000, 4 grátis na história, 6 que são prêmio de segredos e 3 de edições especiais.",
    legenda: "As 21 garagens, pelo jeito de conseguir.",
  },
  "gta6-pesca": {
    arquivo: "pesca-gta-6-5-desafios-do-cal", versao: 1, data, fundo: "arte-fontes/segredo.jpg", posicao: "60% 40%",
    titulo: "Os 5 desafios de pesca", sub: "Qual peixe o Cal pede e onde, no GTA 6",
    itens: [
      { n: "1", t: "Bodião-comum", d: "2 lb (0,9 kg). Gambit Bay" }, { n: "2", t: "Peixe-enxada", d: "6 lb (2,7 kg). Ao sul de Key Lento" },
      { n: "3", t: "Bagre", d: "6 lb 2 oz (2,8 kg). Pântano Buckskin" }, { n: "4", t: "Sernambiguara", d: "20 lb 2 oz (9,1 kg). Catalan Key" },
      { n: "5", t: "Bijupirá", d: "21 lb 1 oz (9,6 kg). A leste de Vice Beach" },
    ],
    link: [["5", "Peixes, na ordem"], ["6", "Iscas"], ["1", "Carro de prêmio"]],
    alt: "Os 5 desafios de pesca do Cal no GTA 6, na ordem: bodião-comum, peixe-enxada, bagre, sernambiguara e bijupirá, com o peso mínimo e o lugar de cada peixe.",
    legenda: "Os 5 desafios do Cal, com peso mínimo e lugar.",
  },
  "gta6-como-fazer-100": {
    arquivo: "como-fazer-100-gta-6-quanto-vale-cada-parte", versao: 1, data, fundo: "public/arte/dicas.webp", posicao: "50% 35%",
    titulo: "Como fechar os 100%", sub: "Quanto vale cada parte do GTA 6",
    itens: [
      { n: "50%", t: "História", d: "Terminar já dá metade" }, { n: "27%", t: "Tarefas e crimes", d: "11 itens" },
      { n: "20%", t: "Exploração", d: "20 itens" }, { n: "3%", t: "Descoberta", d: "3 itens" },
      { n: "35", t: "Itens no total", d: "Nada fica perdido para sempre" },
    ],
    link: [["50%", "História"], ["27%", "Crimes"], ["20%", "Explorar"]],
    alt: "Quanto vale cada parte dos 100% do GTA 6: história 50%, tarefas e crimes 27%, exploração e atividades 20% e descoberta 3%, em 35 itens.",
    legenda: "Quanto vale cada parte dos 100%.",
  },
  "gta6-relogios-de-luxo": {
    arquivo: "relogios-de-luxo-gta-6-onde-ficam-os-34", versao: 1, data, fundo: "public/arte/dinheiro.webp", posicao: "50% 35%",
    titulo: "Os 34 relógios de luxo", sub: "Onde ficam no GTA 6: 17 do Jason e 17 da Lucia",
    itens: [
      { n: "10", t: "Os mais tranquilos", d: "Casas, terraços e aeroporto" }, { n: "7", t: "Outros lugares", d: "De Key Lento até o porto" },
      { n: "4", t: "Dentro de cofre", d: "Dois abrem com código" }, { n: "8", t: "Com gangue", d: "Vá armado e com colete" },
      { n: "3", t: "Pedem um truque", d: "Um deles é xingar o robô" }, { n: "2", t: "Mudam de lugar", d: "Um aparece em praias" },
    ],
    link: [["17", "Do Jason"], ["17", "Da Lucia"], ["4", "Dentro de cofre"]],
    alt: "Onde ficam os 34 relógios de luxo do GTA 6: 10 em lugares tranquilos, 7 em outras casas e lugares, 4 em cofres, 8 em esconderijos de gangue, 3 que pedem um truque e 2 que mudam de lugar.",
    legenda: "Os 34 relógios, pelo tipo de lugar.",
  },
  "gta6-meditacao": {
    arquivo: "meditacao-gta-6-10-pontos", versao: 1, data, fundo: "arte-fontes/vila.jpg", posicao: "60% 50%",
    titulo: "Os 10 pontos de meditação", sub: "O que saber antes de meditar no GTA 6",
    itens: [
      { n: "10", t: "Pontos no mapa", d: "De Key Lento ao Mount Kalaga" }, { n: "18", t: "Meditações", d: "Oito pontos valem em dobro" },
      { n: "15", t: "Para o troféu", d: "Não precisa fazer as 18" }, { n: "1", t: "Dá para perder", d: "Faça antes de Tourist Trap" },
      { n: "L2", t: "Com R2: inspirar", d: "Solte os dois para expirar. No Xbox, LT e RT" },
    ],
    link: [["18", "Sessões"], ["15", "Para o troféu"], ["1", "Dá para perder"]],
    alt: "Resumo da meditação no GTA 6: 10 pontos no mapa, 18 meditações, 15 bastam para o troféu, 1 ponto dá para perder e o comando é segurar L2 e R2.",
    legenda: "A meditação em números.",
  },
  "gta6-corridas-de-drone": {
    arquivo: "corridas-de-drone-gta-6-14-locais", versao: 1, data, fundo: "public/arte/hero.webp", posicao: "48% 40%",
    titulo: "As 42 corridas de drone", sub: "O que fazer para vencer a Top Fun no GTA 6",
    itens: [
      { n: "14", t: "Locais", d: "Três provas cada" }, { n: "28", t: "Contra o tempo", d: "A 1ª e a 2ª de cada local" },
      { n: "14", t: "Só terminar", d: "A 3ª de cada local" }, { n: "4", t: "De sensibilidade", d: "Ou menos. O drone fica fácil" },
      { n: "US$", t: "5.250 por local", d: "É o máximo. A entrada custa US$ 250" },
    ],
    link: [["14", "Locais"], ["28", "Contra o tempo"], ["14", "Só terminar"]],
    alt: "Resumo das 42 corridas de drone do GTA 6: 14 locais com três provas, 28 contra o tempo, 14 em que só precisa terminar, sensibilidade 4 ou menos e até US$ 5.250 por local.",
    legenda: "As 42 corridas de drone em números.",
  },
  "gta6-perfil-criminal": {
    arquivo: "perfil-criminal-gta-6-5-niveis", versao: 1, data, fundo: "public/arte/missoes-secretas.webp", posicao: "50% 40%",
    titulo: "Os 5 níveis do perfil criminal", sub: "Do mais limpo ao que não tem volta, no GTA 6",
    itens: [
      { n: "1", t: "Profissional", d: "Derruba sem matar", cor: "#ffd34d" }, { n: "2", t: "Hostil", d: "Usa a força com frequência", cor: "#ff9a4d" },
      { n: "3", t: "Brutal", d: "Mata sem necessidade", cor: "#c79bff" }, { n: "4", t: "Psicopata", d: "Não dá mais para se render", cor: "#c9c9d4" },
      { n: "5", t: "Irremediável", d: "É permanente e não tem bônus de Foco", cor: "#ffffff" },
    ],
    link: [["1", "Profissional", "#ffd34d"], ["3", "Brutal", "#c79bff"], ["5", "Irremediável", "#ffffff"]],
    alt: "Os 5 níveis do perfil criminal do GTA 6, do melhor ao pior: Profissional, Hostil, Brutal, Psicopata e Irremediável, que é permanente.",
    legenda: "Os 5 níveis, do mais limpo ao que não tem volta.",
  },
  "gta6-antes-do-fim-do-capitulo-5": {
    arquivo: "antes-do-fim-do-capitulo-5-gta-6-o-que-deixar-pronto", versao: 1, data: "2026-12-31", fundo: "public/arte/missoes-secretas.webp", posicao: "50% 35%",
    titulo: "Antes do fim do Capítulo 5", sub: "O que deixar pronto no GTA 6",
    itens: [
      { n: "1", t: "US$ 150.000", d: "Na conta, para pagar o Abe" }, { n: "2", t: "US$ 2 milhões", d: "Na poupança, para o melhor final" },
      { n: "3", t: "Relacionamento", d: "No máximo: 4 de 4" }, { n: "4", t: "Perfil criminal", d: "Do Jason e da Lucia" },
      { n: "5", t: "Salve à parte", d: "Antes de aceitar o aviso no escritório do Abe" },
    ],
    link: [["US$", "150 mil ao Abe"], ["US$", "2 mi na conta da família"], ["4/4", "No amor"]],
    alt: "O que deixar pronto antes do fim do Capítulo 5 do GTA 6: US$ 150.000 para o Abe, US$ 2 milhões na poupança, relacionamento 4 de 4, perfil criminal dos dois e um salvamento à parte.",
    legenda: "O que deixar pronto antes do último ponto sem volta.",
  },
  "gta6-depois-de-zerar": {
    arquivo: "o-que-fazer-depois-de-zerar-gta-6", versao: 1, data: "2026-12-31", fundo: "public/arte/lugares-secretos.webp", posicao: "50% 40%",
    titulo: "Zerou. E agora?", sub: "O que fazer depois da história do GTA 6",
    itens: [
      { n: "50%", t: "Já está feito", d: "É o peso da história nos 100%" }, { n: "8", t: "Cofres de banco", d: "O que mais paga" },
      { n: "22", t: "Carros do Randy", d: "A lista começa com 16" }, { n: "39", t: "Bases de gangue", d: "Com armas que não se compram" },
      { n: "1", t: "Missão que se repete", d: "Só a final. Salve antes de jogar de novo" },
    ],
    link: [["50%", "Já está feito"], ["8", "Cofres de banco"], ["22", "Carros do Randy"]],
    alt: "O que fazer depois de zerar o GTA 6: a história vale 50% dos 100%, faltam 8 cofres de banco, até 22 carros da lista do Randy e 39 operações de gangue, e só a missão final se repete.",
    legenda: "O que espera você depois dos créditos.",
  },
  "gta6-carros-nos-conteineres-scoop": {
    arquivo: "conteineres-scoop-gta-6-onde-ficam-os-18-carros", versao: 1, data: "2027-01-01", fundo: "public/arte/veiculos.webp", posicao: "50% 50%",
    titulo: "18 carros e motos de graça", sub: "Nos contêineres SCOOP do GTA 6",
    itens: [
      { n: "5", t: "Port Gellhorn", d: "E arredores: a melhor rota para começar" }, { n: "4", t: "Vice City", d: "Inclui o melhor: Black Widow Emerus" },
      { n: "3", t: "Capri e Draper Island", d: "Um deles no alto da pilha" }, { n: "3", t: "Hamlet e Mariana", d: "Dois no mesmo pátio de trens" },
      { n: "3", t: "Millport e Mount Kalaga", d: "Um carro e duas motos" },
    ],
    link: [["11", "Carros"], ["5", "Motos"], ["2", "Quadriciclos"]],
    alt: "Onde ficam os 18 veículos grátis dos contêineres SCOOP do GTA 6: 5 em Port Gellhorn e arredores, 4 em Vice City, 3 em Capri e Draper Island, 3 em Hamlet e no norte de Mariana e 3 em Millport e Mount Kalaga.",
    legenda: "Os 18 por região. A ferramenta de corte vem no Capítulo 3.",
  },
  "gta6-22-bancos": {
    arquivo: "22-bancos-gta-6-onde-ficam-e-quanto-pagam", versao: 2, data: "2027-01-01", fundo: "public/arte/dinheiro.webp", posicao: "50% 45%",
    titulo: "Os 22 bancos do GTA 6", sub: "Onde ficam e quanto pagam",
    itens: [
      { n: "14", t: "Bancos menores", d: "De US$ 5 mil a 45 mil. Capítulo 3" }, { n: "8", t: "Com cofre-forte", d: "De US$ 65 mil a 205 mil. Fim do Capítulo 4" },
      { n: "4", t: "Cofres em Ocean Beach", d: "Os outros: Downtown, aeroporto e Tequesta" }, { n: "4", t: "Estrelas na hora", d: "Ao pegar o dinheiro do cofre-forte" },
      { n: "22", t: "Contam para os 100%", d: "Esvazie a gaveta e o cofre de cada um" },
    ],
    link: [["14", "Menores"], ["8", "Com cofre-forte"], ["US$", "Até 205 mil"]],
    alt: "Os 22 bancos do GTA 6: 14 menores, de US$ 5 mil a 45 mil, e 8 com cofre-forte, de US$ 65 mil a 205 mil. Quatro cofres ficam em Ocean Beach, e o roubo dá quatro estrelas na hora.",
    legenda: "Os 14 menores abrem no Capítulo 3; os 8 grandes, no fim do 4.",
  },
  "gta6-operacoes-de-gangue": {
    arquivo: "operacoes-de-gangue-gta-6-onde-ficam-as-39", versao: 1, data: "2027-01-01", fundo: "public/arte/armas-e-itens.webp", posicao: "50% 40%",
    titulo: "39 operações de gangue", sub: "Onde fica cada uma no GTA 6",
    itens: [
      { n: "16", t: "Vice City", d: "San4San, PTT, Guardia e independentes" }, { n: "8", t: "Pântanos e Hamlet", d: "Kingfishers, M7 e La Polilla Negra" },
      { n: "6", t: "Port Gellhorn", d: "Cinco são da Kolt: uma viagem só" }, { n: "6", t: "Ambrosia e arredores", d: "Quatro são da Final Chapter" },
      { n: "3", t: "Lummox e Key Lento", d: "Duas no norte e uma perto do Jason" },
    ],
    link: [["9", "Grupos"], ["30", "Armas únicas"], ["39", "Para os 100%"]],
    alt: "As 39 operações de gangue do GTA 6 por região: 16 em Vice City, 8 nos pântanos e em Hamlet, 6 em Port Gellhorn, 6 em Ambrosia e arredores e 3 em Lummox e Key Lento.",
    legenda: "As 39 por região. Para o troféu, basta uma de cada um dos nove grupos.",
  },
  "gta6-lojas-de-emprestimo-e-carro-forte": {
    arquivo: "lojas-de-emprestimo-e-carro-forte-gta-6", versao: 1, data: "2027-01-01", fundo: "public/arte/hero.webp", posicao: "50% 40%",
    titulo: "Empréstimo e carro-forte", sub: "Onde ficam e quanto pagam no GTA 6",
    itens: [
      { n: "7", t: "Lojas de empréstimo", d: "De US$ 2 mil a 25 mil cada" }, { n: "4", t: "Em Vice City", d: "Little Cuba é a que mais paga" },
      { n: "2", t: "Em Hamlet", d: "Bom começo: segurança média" }, { n: "8", t: "Bancos na rota", d: "O carro-forte só roda em Vice City" },
      { n: "3", t: "Estrelas", d: "Ao explodir o carro-forte na rua" },
    ],
    link: [["7", "Lojas"], ["US$", "Até 25 mil"], ["3", "Estrelas no carro-forte"]],
    alt: "Lojas de empréstimo e carro-forte no GTA 6: 7 lojas, de US$ 2 mil a 25 mil, sendo 4 em Vice City e 2 em Hamlet. O carro-forte passa por 8 bancos e dá três estrelas.",
    legenda: "As lojas abrem no Capítulo 3. O carro-forte não tem horário fixo.",
  },
  "gta6-joalherias-e-penhores": {
    arquivo: "joalherias-e-lojas-de-penhores-gta-6", versao: 1, data: "2027-01-01", fundo: "public/arte/dinheiro.webp", posicao: "50% 45%",
    titulo: "35 joalherias e penhores", sub: "Onde ficam e quanto valem no GTA 6",
    itens: [
      { n: "20", t: "Joalherias", d: "Capítulo 3, depois do Yasmani" }, { n: "15", t: "Lojas de penhores", d: "Capítulo 2, depois de Coffee Break" },
      { n: "10", t: "Na faixa mais alta", d: "De US$ 14 mil a 25 mil cada" }, { n: "7", t: "Sem cofre", d: "Basta a vitrine, segundo a República DG" },
      { n: "34", t: "Contam para os 100%", d: "Dá para pular uma das 35" },
    ],
    link: [["20", "Joalherias"], ["15", "Penhores"], ["US$", "Até 25 mil"]],
    alt: "As 35 lojas de joias do GTA 6: 20 joalherias e 15 penhores. Dez valem de US$ 14 mil a 25 mil, sete não têm cofre e os 100% pedem 34.",
    legenda: "Esvazie a vitrine e o cofre: só assim o ícone fica verde vivo.",
  },
  "gta6-estranhos-e-doidos": {
    arquivo: "estranhos-e-doidos-gta-6-quem-conta", versao: 1, data: "2027-01-01", fundo: "public/arte/missoes-secretas.webp", posicao: "50% 40%",
    titulo: "Estranhos e Doidos", sub: "Quem conta para o troféu do GTA 6",
    itens: [
      { n: "8", t: "Histórias para o troféu", d: "A história conta depois da última missão" }, { n: "3", t: "No Capítulo 1", d: "Dr. Merle, Freddie e Kirk" },
      { n: "2", t: "No Capítulo 2", d: "Kyle e Alvan West, no mesmo motel" }, { n: "3", t: "No Capítulo 3", d: "Yago, Papa Audacity e Dodos Rising" },
      { n: "1", t: "No Capítulo 4", d: "Piloto Pete: cinco voos com o Jason" },
    ],
    link: [["8", "Para o troféu"], ["9", "Que contam"], ["1", "Com prazo"]],
    alt: "Estranhos e Doidos no GTA 6: o troféu pede 8 histórias. Contam Dr. Merle, Freddie, Kirk, Kyle, Alvan West, Yago, Papa Audacity, Dodos Rising e Piloto Pete.",
    legenda: "Nove histórias contam, e você precisa de oito.",
  },
  "gta6-carros-mais-rapidos": {
    arquivo: "carros-mais-rapidos-gta-6-onde-achar", versao: 1, data: "2027-01-01", fundo: "public/arte/veiculos.webp", posicao: "50% 50%",
    titulo: "Os carros mais rápidos", sub: "Nota de velocidade no GTA 6, de 0 a 10",
    itens: [
      { n: "9,2", t: "Andrew Node's Thrax", d: "Starfish Island. Não tem rastreador" }, { n: "8,9", t: "Black Widow Emerus", d: "No porto. Empata com outros dois Emerus" },
      { n: "8,7", t: "Truffade Thrax", d: "Em Hamlet, já no Capítulo 1" }, { n: "8,6", t: "Dante's Vitello", d: "Starfish Island. O melhor para fugir" },
      { n: "8,5", t: "Dragon Gate Furia", d: "Washington Beach, no Capítulo 4" }, { n: "9,9", t: "Fathom FR36 com kit", d: "Só na reta: quase não faz curva" },
    ],
    link: [["9,2", "Thrax do Node"], ["8,9", "Emerus"], ["9,9", "FR36 com kit"]],
    alt: "Carros mais rápidos do GTA 6 pela nota: Andrew Node's Thrax 9,2, Black Widow Emerus 8,9, Truffade Thrax 8,7, Dante's Vitello 8,6 e Dragon Gate Furia 8,5. Com kit, o Fathom FR36 chega a 9,9.",
    legenda: "Sem oficina, ganha o Thrax do Andrew Node. Com oficina, o FR36.",
  },
  "gta6-melhores-armas": {
    arquivo: "melhores-armas-gta-6-por-tipo", versao: 1, data: "2027-01-01", fundo: "public/arte/armas-e-itens.webp", posicao: "50% 40%",
    titulo: "A melhor arma de cada tipo", sub: "Dano no GTA 6, de 0 a 10. Todas de graça",
    itens: [
      { n: "8,0", t: "Sniper: Internal Affairs FF-SR", d: "Washington Beach, à noite" }, { n: "8,0", t: "Escopeta: Dirty Drifter", d: "Num carro soterrado em Bonanza" },
      { n: "7,0", t: "Pistola: Gil's Kalinga .50", d: "No Capítulo 3. Dá para perder" }, { n: "6,2", t: "Fuzil tático: Black Eagle M306", d: "Em Balsero, com silenciador" },
      { n: "5,8", t: "Automático: Guardia FRA", d: "Na Casa Guardia, em Little Cuba" }, { n: "4,2", t: "Submetralhadora: Guardia VF5", d: "Em Balsero, com silenciador" },
    ],
    link: [["8,0", "Sniper"], ["7,0", "Pistola"], ["6,2", "Fuzil tático"]],
    alt: "Melhores armas do GTA 6 por tipo e dano: sniper FF-SR 8,0, escopeta Dirty Drifter 8,0, pistola Gil's Kalinga 7,0, fuzil Black Eagle M306 6,2, fuzil Guardia FRA 5,8 e submetralhadora Guardia VF5 4,2.",
    legenda: "As seis são armas únicas e não custam nada.",
  },
  "gta6-todos-os-animais": {
    arquivo: "todos-os-animais-gta-6-lista", versao: 1, data: "2027-01-01", fundo: "public/arte/dicas.webp", posicao: "50% 45%",
    titulo: "Todos os animais", sub: "Quantos tem no GTA 6 e quantos contam",
    itens: [
      { n: "255", t: "No registro do jogo", d: "Cada raça e cada cor conta" }, { n: "100", t: "Para os 100%", d: "Quaisquer que sejam" },
      { n: "61", t: "De caça", d: "Basta o binóculo, sem caçar" }, { n: "60", t: "Aves", d: "Praias e margens abertas" },
      { n: "34", t: "Cães e gatos", d: "Ruas e quintais" }, { n: "23", t: "Especiais", d: "Dodô, urso polar e mutantes" },
    ],
    link: [["255", "Animais"], ["100", "Para os 100%"], ["23", "Especiais"]],
    alt: "Animais do GTA 6: 255 no registro e 100 para os 100%. São 61 de caça, 60 aves, 34 cães e gatos e 23 especiais, como o dodô e o urso polar.",
    legenda: "Aves, cães e gatos somam 94: comece por eles.",
  },
  "gta6-papa-audacity": {
    arquivo: "papa-audacity-gta-6-quando-vender", versao: 1, data: "2027-01-01", fundo: "public/arte/hero.webp", posicao: "50% 50%",
    titulo: "Papa Audacity", sub: "As missões e a hora de vender no GTA 6",
    itens: [
      { n: "6", t: "Missões", d: "A partir do Capítulo 3" }, { n: "7", t: "Acrobacias", d: "Cinco primeiro, duas depois" },
      { n: "5.000", t: "DacityCoin", d: "Venda antes de subir na moto" }, { n: "22.500", t: "Dólares no elevador", d: "Dá para esperar mais" },
      { n: "25.250", t: "Dólares no alto da rampa", d: "A melhor hora de vender" },
    ],
    link: [["6", "Missões"], ["7", "Acrobacias"], ["US$", "Até 25.250"]],
    alt: "Papa Audacity no GTA 6: seis missões, sete acrobacias e 5.000 DacityCoin. No elevador, elas rendem uns US$ 22.500; no alto da rampa, US$ 25.250.",
    legenda: "Depois do salto, a moeda não vale nada. Venda antes.",
  },
  "gta6-onde-comprar-balaclava": {
    arquivo: "onde-comprar-balaclava-gta-6-preco", versao: 1, data: "2027-01-01", fundo: "public/arte/hero.webp", posicao: "50% 50%",
    titulo: "Onde comprar balaclava", sub: "Loja e preço no GTA 6",
    itens: [
      { n: "41", t: "Quickscope", d: "A mais barata, de 3 furos" }, { n: "115", t: "Suburban", d: "A preta lisa e a cinza" },
      { n: "140", t: "Aline's", d: "O sorriso amarelo" }, { n: "19", t: "Bargain World", d: "Máscara de hóquei" },
      { n: "4", t: "Máscaras de graça", d: "Escondidas no mapa" },
    ],
    link: [["4", "Lojas"], ["US$", "De 41 a 205"], ["4", "De graça"]],
    alt: "Preço das balaclavas no GTA 6, em dólares: 41 na Quickscope, 115 na Suburban e 140 o sorriso amarelo da Aline's. Há quatro máscaras grátis.",
    legenda: "Preços em dólares do jogo. A preta lisa fica na Suburban, no centro de Vice City.",
  },
  "gta6-zoologico-e-aquario": {
    arquivo: "zoologico-e-aquario-gta-6-onde-fica", versao: 1, data: "2027-01-01", fundo: "public/arte/hero.webp", posicao: "50% 50%",
    titulo: "Zoológico e aquário", sub: "Onde ficam e o que fazer no GTA 6",
    itens: [
      { n: "1", t: "Wildland Zoo", d: "Waxman Island: tigres" }, { n: "2", t: "Oceanarium", d: "Catalan Key: orca" },
      { n: "3", t: "Emerald Springs", d: "Perto de Port Gellhorn" }, { n: "4", t: "Missões dos Dodos", d: "Orca, chimpanzé e dodô" },
      { n: "5.000", t: "Dólares no fim", d: "Ao terminar a história" },
    ],
    link: [["2", "Zoológicos"], ["1", "Aquário"], ["4", "Missões"]],
    alt: "Onde ficam os zoológicos e o aquário do GTA 6: Wildland Zoo em Waxman Island, Oceanarium em Catalan Key e Emerald Springs perto de Port Gellhorn.",
    legenda: "O dodô está em Emerald Springs, e não no zoológico de Vice City.",
  },
  "gta6-como-salvar-nicole": {
    arquivo: "como-salvar-a-nicole-gta-6-golpe-do-cartel", versao: 1, data: "2027-01-01", fundo: "public/arte/hero.webp", posicao: "50% 50%",
    titulo: "Como salvar a Nicole", sub: "O golpe do cartel perfeito no GTA 6",
    itens: [
      { n: "3", t: "Caixas do Brian", d: "Nenhuma pode cair" }, { n: "3", t: "Torres de celular", d: "Explosivo em todas" },
      { n: "17", t: "Segundos no cabo", d: "Espere o toque" }, { n: "55", t: "Segundos no cofre", d: "Com 40, não dá" },
      { n: "10", t: "Pilhas de dinheiro", d: "Pegue todas as grandes antes do alarme" },
    ],
    link: [["3", "Torres"], ["55", "Segundos"], ["10", "Pilhas"]],
    alt: "Como salvar a Nicole no GTA 6: proteger 3 caixas, derrubar 3 torres, prender o cabo em até 17 segundos e pegar 10 pilhas em 55 segundos.",
    legenda: "Não ouviu o toque depois do cabo? Volte ao ponto de controle na hora.",
  },
  "gta6-itens-de-roubo": {
    arquivo: "bomba-adesiva-adrenalina-clonador-gta-6", versao: 1, data: "2027-01-01", fundo: "public/arte/hero.webp", posicao: "50% 50%",
    titulo: "Itens para roubar", sub: "Onde conseguir cada um no GTA 6",
    itens: [
      { n: "185", t: "Bomba adesiva", d: "Dólares, na Ammu-Nation" }, { n: "3", t: "Clonador de chave", d: "Capítulo 3, com o Randy" },
      { n: "0", t: "Adrenalina", d: "De graça, em ambulância" }, { n: "15", t: "Zombix", d: "Dólares, na conveniência" },
      { n: "1", t: "Snap Gun", d: "No primeiro trabalho do Yasmani" },
    ],
    link: [["3", "Itens"], ["US$", "Bomba: 185"], ["4", "Ferramentas"]],
    alt: "Onde conseguir itens de roubo no GTA 6: bomba adesiva por 185 dólares, Zombix por 15, adrenalina de graça e clonador de chave no Capítulo 3.",
    legenda: "Preços em dólares do jogo. O Yasmani também tem bomba adesiva de graça na garagem.",
  },
  "gta6-como-usar-nitro": {
    arquivo: "como-usar-nitro-gta-6", versao: 1, data: "2027-01-02", fundo: "public/arte/hero.webp", posicao: "50% 50%",
    titulo: "Nitro no GTA 6", sub: "Como instalar e usar",
    itens: [
      { n: "1", t: "Vá à oficina", d: "Carro dentro da engrenagem" }, { n: "2", t: "Abra Desempenho", d: "Depois, Impulso" },
      { n: "3", t: "Pague US$ 5.000", d: "Carro ou moto" }, { n: "4", t: "Acelere", d: "R2 no PS5, RT no Xbox" },
      { n: "5", t: "Segure L3 ou LS", d: "O analógico esquerdo" }, { n: "6", t: "Espere encher", d: "Recarrega sozinho, de graça" },
    ],
    link: [["L3", "No PS5"], ["LS", "No Xbox"], ["6", "Carros já têm"]],
    alt: "Como usar nitro no GTA 6: instale na oficina por 5.000 dólares, acelere com R2 ou RT e segure L3 no PS5 ou LS no Xbox. Recarrega sozinho.",
    legenda: "Preço em dólares do jogo. Seis carros do mapa já vêm com nitro.",
  },
  "gta6-animais-perdiveis": {
    arquivo: "animais-que-da-para-perder-gta-6", versao: 1, data: "2027-01-02", fundo: "public/arte/hero.webp", posicao: "50% 50%",
    titulo: "3 animais que somem", sub: "Estude antes de perder no GTA 6",
    itens: [
      { n: "1", t: "Orca", d: "Antes de falar com a Rosebud" }, { n: "2", t: "Urso-polar", d: "Quando a porta abrir" },
      { n: "3", t: "Dodô", d: "Durante a missão Voa, Dodo!" }, { n: "100", t: "Bastam para os 100%", d: "De 255 animais" },
      { n: "0", t: "Troféus perdidos", d: "Nenhum depende deles" },
    ],
    link: [["1", "Orca"], ["2", "Urso-polar"], ["3", "Dodô"]],
    alt: "Três animais que dá para perder no GTA 6: a orca, antes de falar com a Rosebud; o urso-polar, quando a porta abre; e o dodô, durante a missão.",
    legenda: "Perder um deles não atrapalha os 100%: bastam 100 dos 255 animais.",
  },
  "gta6-looks-da-lucia": {
    arquivo: "looks-da-lucia-gta-6-preco", versao: 1, data: "2027-01-02", fundo: "public/arte/hero.webp", posicao: "50% 50%",
    titulo: "5 looks para a Lucia", sub: "Quanto custa cada um no GTA 6",
    itens: [
      { n: "640", t: "Operadora silenciosa", d: "Tático, todo preto" }, { n: "499", t: "Rainha da caveira", d: "Colete e jeans, mais os óculos" },
      { n: "3.110", t: "Chefona de vermelho", d: "Terninho da Ferruccio Tucci" }, { n: "1.565", t: "Viúva vermelha", d: "Couro preto" },
      { n: "5.314", t: "Chefona risca de giz", d: "Com o colar de 3.200" },
    ],
    link: [["5", "Looks"], ["US$", "De 499 a 5.314"], ["14", "Lojas"]],
    alt: "Preço de cinco looks para a Lucia no GTA 6, em dólares do jogo: 640 o tático, 499 o de colete, 3.110 o terninho vermelho, 1.565 o de couro e 5.314 o risca de giz.",
    legenda: "Só roupa e acessório, em dólares do jogo. Cabelo é pago à parte.",
  },
  "gta6-looks-do-jason": {
    arquivo: "looks-do-jason-gta-6-preco", versao: 1, data: "2027-01-02", fundo: "public/arte/hero.webp", posicao: "50% 50%",
    titulo: "4 looks para o Jason", sub: "Quanto custa cada um no GTA 6",
    itens: [
      { n: "572", t: "Operador tático", d: "Colete, boné e bota" }, { n: "805", t: "Jaqueta e jeans", d: "Bomber de camurça" },
      { n: "2.205", t: "Chefe risca de giz", d: "Terno da Ferruccio Tucci" }, { n: "7.139", t: "Linho de Vice City", d: "Com a corrente de 5.600" },
      { n: "1.539", t: "Linho sem a corrente", d: "Camisa, calça e mocassim" },
    ],
    link: [["4", "Looks"], ["US$", "De 572 a 7.139"], ["9", "Lojas"]],
    alt: "Preço de quatro looks para o Jason no GTA 6, em dólares do jogo: 572 o tático, 805 o de jaqueta e jeans, 2.205 o terno risca de giz e 7.139 o de linho com corrente.",
    legenda: "Só roupa e acessório, em dólares do jogo. Seleção nossa, com preços da Dexerto.",
  },
};

export const LADO = 1200, ALTURA_COMPARTILHAR = 630;
export const arteDoArtigo = (id: string): ArteResumo | null => ARTES_RESUMO[id] ?? null;
export const caminhoDaArte = (a: ArteResumo) => `/arte/artigos/${a.arquivo}.webp${a.versao > 1 ? `?v=${a.versao}` : ""}`;
export const caminhoDeCompartilhar = (a: ArteResumo) => `/arte/artigos/${a.arquivo}-compartilhar.jpg${a.versao > 1 ? `?v=${a.versao}` : ""}`;
/** A página mudou quando ganhou a arte: vale a data mais nova. */
export const maisNova = (atualizado: string, a: ArteResumo | null) => (a && a.data > new Date(atualizado).toISOString().slice(0, 10) ? a.data : atualizado);
