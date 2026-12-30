// Catálogo central de ferramentas do site. Uma ferramenta nova entra AQUI e aparece sozinha
// na central (/gta-6/ferramentas/), no sitemap e nos convites dentro das fichas e categorias.
// Nada daqui promete o que não existe: "noApp" só vira "disponivel" quando o app tiver a tela.

export type FinalidadeId = "dinheiro" | "veiculos" | "armas" | "segredos" | "missoes" | "utilidades";

/** As prateleiras da central, na ordem em que aparecem. Prateleira vazia não é mostrada. */
export const finalidades: { id: FinalidadeId; nome: string; texto: string }[] = [
  { id: "segredos", nome: "Segredos e exploração", texto: "Para achar o que o mapa do jogo não marca." },
  { id: "dinheiro", nome: "Dinheiro e economia", texto: "Para saber o que rende antes de gastar gasolina." },
  { id: "veiculos", nome: "Carros e veículos", texto: "Para achar, guardar e não perder." },
  { id: "armas", nome: "Armas e equipamentos", texto: "Para chegar armado no lugar certo." },
  { id: "missoes", nome: "Missões e progresso", texto: "Para não fechar uma porta que não abre de novo." },
  { id: "utilidades", nome: "Utilidades", texto: "O que ajuda em qualquer sessão de jogo." },
];

export interface Ferramenta {
  id: string;
  nome: string;
  finalidade: FinalidadeId;
  descricao: string;
  /** Caminho dentro do jogo, sem a barra do jogo: "/gta-6" + rota. */
  rota: string;
  icone: string;
  status: "disponivel" | "em_breve";
  /** "ferramenta" = construída como ferramenta; "pagina" = página do arquivo que já funciona como uma. */
  tipo: "ferramenta" | "pagina";
  palavrasChave: string[];
  /** Etiquetas e categorias que ligam a ferramenta aos artigos (recomendação automática). */
  entidades: { tags: string[]; categorias: string[] };
  noSite: true;
  noApp: "disponivel" | "pendente" | "nao_se_aplica";
  acesso: "gratis" | "premium";
  /** Convite curto usado nos artigos e cards. */
  convite: { titulo: string; texto: string; botao: string };
}

export const ferramentas: Ferramenta[] = [
  {
    id: "cofres", nome: "Códigos e senhas de cofres", finalidade: "segredos",
    descricao: "Achou um cofre, uma porta com teclado ou uma garagem trancada? Procure pelo lugar, pela região ou do jeito que você descreveria e pegue o código.",
    rota: "/codigos-de-cofres/", icone: "lock", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["código do cofre gta 6", "senhas de cofres gta 6", "como abrir cofre no gta 6", "gta 6 safe codes", "gta 6 safe combinations"],
    entidades: { tags: ["safe", "code", "cofre", "codigo", "senha"], categorias: ["dinheiro", "lugares-secretos", "armas-e-itens", "veiculos"] },
    noSite: true, noApp: "disponivel", acesso: "gratis", // o app tem a tela /app/codigos; copiar, buscar e marcar "aberto" lá é proposta à espera do ok (docs/19)
    convite: { titulo: "Travou num cofre?", texto: "Procure o código pelo lugar, pela região ou pela descrição. Sem ler textão.", botao: "Abrir o buscador de códigos" },
  },
  {
    id: "grana", nome: "Localizador de dinheiro escondido", finalidade: "segredos",
    descricao: "O Faro de Grana junta os lugares com dinheiro, cofre, mercadoria e item valioso que o arquivo já apurou. Procure pela região ou pelo esconderijo, monte a caça da sessão e marque o que já pegou.",
    rota: "/dinheiro-escondido/", icone: "cash", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["dinheiro escondido gta 6", "onde encontrar dinheiro escondido gta 6", "tesouros escondidos gta 6", "recompensas secretas gta 6", "gta 6 hidden money locations", "gta 6 hidden cash", "dinheiro no começo gta 6"],
    entidades: { tags: [], categorias: ["lugares-secretos", "missoes-secretas"] }, // o convite nas fichas é por achado (ficha com recompensa), não por tag; a categoria Dinheiro já mostra a calculadora e o buscador de cofres
    noSite: true, noApp: "disponivel", acesso: "gratis", // desde 07/12/2026 o app tem atalho para esta página (Mais e área de dinheiro), além de marcar "feito", "no bolso" e lista por valor; caça ao tesouro e os estados do garimpo dentro do app seguem como proposta (docs/23)
    convite: { titulo: "Tem dinheiro perdido por aí?", texto: "Veja o que tem escondido na região onde você está e o que ainda falta pegar.", botao: "Abrir o localizador de dinheiro escondido" },
  },
  {
    id: "corres", nome: "Localizador de missões secretas e eventos", finalidade: "missoes",
    descricao: "O Corre Fora do Radar junta as missões secundárias, roubos, encontros e eventos aleatórios que o arquivo já apurou. Descreva o que viu, diga onde está na história e veja o que dá para fazer agora, com dicas em três degraus.",
    rota: "/missoes-e-eventos/", icone: "radar", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["o que fazer no gta 6 fora da história", "missões secundárias gta 6", "eventos aleatórios gta 6", "eventos secretos gta 6", "missões perdíveis gta 6", "missão não aparece gta 6", "gta 6 side missions", "gta 6 random events"],
    entidades: { tags: [], categorias: ["missoes-secretas"] }, // nas fichas o convite é o quadro do próprio corre (por id de ficha), não por tag
    noSite: true, noApp: "disponivel", acesso: "gratis", // desde 07/12/2026 o app tem atalho para esta página (Mais e lista de Encontros), além de pino e marcar como feito; motor de disponibilidade, dicas em degraus e "Falhei. E agora?" dentro do app seguem como proposta (docs/24)
    convite: { titulo: "Sem saber o que fazer agora?", texto: "Diga onde você está na história e veja as missões e os eventos que batem com o seu progresso.", botao: "Abrir o localizador de missões e eventos" },
  },
  {
    id: "armas", nome: "Localizador de armas secretas", finalidade: "armas",
    descricao: "O Arsenal Escondido junta os lugares com arma que o arquivo já apurou: únicas, com silenciador e as que dá para perder. Procure pelo tipo, pelo lugar ou pela região e marque o que já pegou.",
    rota: "/armas-secretas/", icone: "target", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["armas secretas gta 6", "onde encontrar armas gta 6", "armas lendárias gta 6 localização", "armas únicas gta 6", "pistola com silenciador gta 6", "gta 6 unique weapons locations", "gta 6 secret weapons"],
    entidades: { tags: [], categorias: ["armas-e-itens"] }, // nas fichas o convite é o quadro da própria arma (por id de ficha), não por tag
    noSite: true, noApp: "pendente", acesso: "gratis", // o app tem pino no mapa e "feito" em cada ficha; arsenal, filtro por tipo de arma e "dá para perder" dentro do app seguem como proposta (docs/25)
    convite: { titulo: "Quer chegar armado?", texto: "Veja onde ficam as armas únicas, as com silenciador e as que dá para perder.", botao: "Abrir o localizador de armas" },
  },
  {
    id: "dinheiro", nome: "Calculadora de dinheiro", finalidade: "dinheiro",
    descricao: "Diga quanto tem no bolso e quanto quer juntar. A calculadora mostra quanto falta, quantas sessões de jogo e o que rende mais entre as atividades verificadas.",
    rota: "/calculadora-de-dinheiro/", icone: "cash", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["calculadora de dinheiro gta 6", "gta 6 money calculator", "gta 6 money planner", "quanto falta para comprar gta 6"],
    entidades: { tags: ["dinheiro", "money", "cofre", "safe"], categorias: ["dinheiro"] },
    noSite: true, noApp: "pendente", acesso: "gratis", // o app tem "no bolso" na Carreira e a lista por valor; calculadora lá é proposta à espera do ok (docs/20)
    convite: { titulo: "Quanto falta para a sua meta?", texto: "Diga o que tem no bolso e o que quer juntar. A conta sai na hora.", botao: "Abrir a calculadora de dinheiro" },
  },
  {
    id: "veiculos", nome: "Localizador de carros raros", finalidade: "veiculos",
    descricao: "Procure a nave pelo nome, pela cor ou pela aparência, veja onde ela fica e o que precisa, monte a sua coleção e planeje a caçada da sessão.",
    rota: "/carros-raros/", icone: "car", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["carros raros gta 6", "onde encontrar carros raros gta 6", "carros raros gta 6 localização", "gta 6 rare cars locations", "veículos de destaque gta 6", "carros mais caros para vender gta 6"],
    entidades: { tags: ["veiculo", "carro", "car", "vehicle", "standout"], categorias: ["veiculos"] },
    noSite: true, noApp: "pendente", acesso: "gratis", // o app filtra a lista e o mapa por "veiculo", mas não tem coleção nem busca por aparência; proposta à espera do ok (docs/21)
    convite: { titulo: "Atrás de uma máquina rara?", texto: "Procure pelo nome, pela cor ou pela aparência e veja onde ela fica.", botao: "Abrir o localizador de carros raros" },
  },
  {
    id: "venda", nome: "Calculadora de venda de carros", finalidade: "veiculos",
    descricao: "Escolha a nave, ponha os gastos e veja quanto sobra no bolso. Compara consertar com vender direto, mostra quem compra e quanto a venda adianta a sua meta.",
    rota: "/calculadora-de-venda-de-carros/", icone: "cash", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["calculadora de venda de carros gta 6", "como vender carros gta 6", "quanto vale meu carro gta 6", "carros mais caros para vender gta 6", "gta 6 car sell value", "gta 6 best cars to sell"],
    entidades: { tags: [], categorias: [] }, // o convite nas fichas é por veículo (catálogo com valor de venda), não por tag; e a categoria Veículos já mostra o localizador
    noSite: true, noApp: "disponivel", acesso: "gratis", // no app desde 06/12/2026: menu Mais e garagem (/app/carros) abrem esta página em aba nova (confirmado pela sessão do app)
    convite: { titulo: "Vai vender a nave?", texto: "Veja quanto sobra no bolso depois dos gastos, antes de entregar o carro.", botao: "Abrir a calculadora de venda" },
  },
  {
    id: "comparar-veiculos", nome: "Comparador de veículos", finalidade: "veiculos",
    descricao: "Digite o nome de até três carros ou motos e veja lado a lado as cinco notas do jogo: velocidade, aceleração, asfalto, fora de estrada e resistência, com a conferência de duas fontes.",
    rota: "/comparar-veiculos/", icone: "car", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["comparar carros gta 6", "comparador de veículos gta 6", "carro mais rápido gta 6", "melhor carro gta 6", "gta 6 vehicle comparison", "gta 6 car stats"],
    entidades: { tags: [], categorias: [] }, // as notas não vêm das fichas: o convite fica nas páginas de carros, não por tag
    noSite: true, noApp: "pendente", acesso: "gratis", // o comparador do app compara por objetivo, mas ainda sem as notas de desempenho (docs/26)
    convite: { titulo: "Qual é melhor?", texto: "Ponha até três veículos lado a lado e veja velocidade, aceleração e resistência.", botao: "Abrir o comparador de veículos" },
  },
  {
    id: "vida-real", nome: "Carros da vida real", finalidade: "veiculos",
    descricao: "O jogo não tem Ferrari, Lamborghini nem Skyline com esse nome. Digite o carro de verdade e veja como ele se chama no GTA 6, as notas e onde achar. Quando as fontes discordam, a lista mostra as duas.",
    rota: "/carros-da-vida-real/", icone: "car", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["carros do gta 6 na vida real", "ferrari no gta 6", "qual o nome da lamborghini no gta 6", "skyline gta 6", "porsche gta 6", "carros reais gta 6", "gta 6 cars real life counterparts"],
    entidades: { tags: [], categorias: [] }, // as equivalências não vêm das fichas: o convite fica nas páginas de carros, não por tag
    noSite: true, noApp: "pendente", acesso: "gratis", // o app ainda não busca pelo nome real: sugestão enviada à sessão do app (docs/27)
    convite: { titulo: "Qual é a Ferrari do jogo?", texto: "Digite o carro de verdade e veja o nome dele no GTA 6 e onde achar.", botao: "Abrir os carros da vida real" },
  },
  {
    id: "vida-real-armas", nome: "Armas da vida real", finalidade: "armas",
    descricao: "O jogo não usa o nome de verdade de nenhuma arma. Digite a arma real e veja como ela se chama no GTA 6, as versões e as notas. Só entra o que duas fontes confirmam.",
    rota: "/armas-da-vida-real/", icone: "target", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["armas do gta 6 na vida real", "ak 47 gta 6", "glock gta 6", "qual o nome da desert eagle no gta 6", "armas reais gta 6", "gta 6 guns in real life"],
    entidades: { tags: [], categorias: [] }, // as equivalências não vêm das fichas
    noSite: true, noApp: "pendente", acesso: "gratis",
    convite: { titulo: "Qual é a AK-47 do jogo?", texto: "Digite a arma de verdade e veja o nome dela no GTA 6.", botao: "Abrir as armas da vida real" },
  },
  {
    id: "comparar-armas", nome: "Comparador de armas", finalidade: "armas",
    descricao: "Digite o nome de até três armas e veja lado a lado dano, precisão, manejo e alcance, com a conferência de duas fontes.",
    rota: "/comparar-armas/", icone: "target", status: "disponivel", tipo: "ferramenta",
    palavrasChave: ["comparar armas gta 6", "comparador de armas gta 6", "melhor arma gta 6", "arma mais forte gta 6", "gta 6 weapon stats", "gta 6 best weapons"],
    entidades: { tags: [], categorias: [] },
    noSite: true, noApp: "pendente", acesso: "gratis",
    convite: { titulo: "Qual arma levar?", texto: "Ponha até três armas lado a lado e veja dano, precisão, manejo e alcance.", botao: "Abrir o comparador de armas" },
  },
  {
    id: "mapa", nome: "Segredos por região", finalidade: "segredos",
    descricao: "Escolha a região onde você está e veja tudo o que já foi achado ali.",
    rota: "/mapa/", icone: "compass", status: "disponivel", tipo: "pagina",
    palavrasChave: ["mapa gta 6 segredos", "regiões de leonida"], entidades: { tags: [], categorias: [] },
    noSite: true, noApp: "disponivel", acesso: "gratis",
    convite: { titulo: "O que tem por perto?", texto: "Veja os segredos da região onde você está.", botao: "Ver por região" },
  },
  {
    id: "perdiveis", nome: "O que dá para perder", finalidade: "missoes",
    descricao: "A lista do que some se você avançar na história sem pegar. Confira antes de fechar o capítulo.",
    rota: "/perdiveis/", icone: "flag", status: "disponivel", tipo: "pagina",
    palavrasChave: ["perdíveis gta 6", "o que dá para perder gta 6"], entidades: { tags: ["perdivel"], categorias: [] },
    noSite: true, noApp: "nao_se_aplica", acesso: "gratis",
    convite: { titulo: "Dá para perder?", texto: "Veja o que some se você avançar na história.", botao: "Ver os perdíveis" },
  },
  {
    id: "segredos", nome: "Todos os segredos, com filtros", finalidade: "utilidades",
    descricao: "O arquivo inteiro num lugar só, filtrado por tipo, região, recompensa e selo.",
    rota: "/segredos/", icone: "grid", status: "disponivel", tipo: "pagina",
    palavrasChave: ["segredos gta 6"], entidades: { tags: [], categorias: [] },
    noSite: true, noApp: "disponivel", acesso: "gratis",
    convite: { titulo: "Quer ver tudo?", texto: "O arquivo inteiro, com filtros.", botao: "Ver todos os segredos" },
  },
];

export const ferramenta = (id: string) => ferramentas.find((f) => f.id === id)!;
export const rotaDa = (f: Ferramenta, game = "gta-6") => `/${game}${f.rota}`;

/** Central: só as prateleiras que têm ferramenta. */
export function prateleiras() {
  return finalidades.map((fin) => ({ ...fin, itens: ferramentas.filter((f) => f.finalidade === fin.id && f.status === "disponivel") })).filter((p) => p.itens.length > 0);
}

/** Ferramentas (de verdade) que combinam com uma categoria. Usado nas páginas de categoria. */
export const ferramentasDaCategoria = (categoriaSlug: string) =>
  ferramentas.filter((f) => f.tipo === "ferramenta" && f.status === "disponivel" && f.entidades.categorias.includes(categoriaSlug));

/** O que o site diz do aplicativo dentro das ferramentas. Só o que o app já entrega (docs/13 e docs/19). */
export const convitesDoApp = {
  cofres: { key: "ferramenta_cofres", eyebrow: "Aplicativo", headline: "Seu próximo corre começa aqui. Leve os segredos de Leonida no bolso.", body: "No aplicativo, todos os códigos ficam numa tela só, cada lugar tem pino no mapa e você marca o que já fez. Com o GPS do Corre, você junta vários lugares numa sequência de paradas a partir da sua região.", button_label: "Conhecer o aplicativo", active: true },
  // Só o que o app já tem (conferido com a sessão do app em 06/12/2026): "no bolso" na Carreira e a lista ordenada por valor.
  // Só o que o app já tem (conferido com a sessão do app em 06/12/2026): filtro "veículo" na lista e no mapa, pino e marcar como feito.
  veiculos: { key: "ferramenta_veiculos", eyebrow: "Aplicativo", headline: "Achou a nave? Leve o mapa dela no bolso.", body: "No aplicativo, diga no Meu próximo corre que hoje é dia de carros e veja por onde começar, ou monte no GPS do Corre uma sequência de paradas a partir da sua região. Em dúvida entre dois ou mais? O comparador põe até quatro lado a lado pelo que você quer: fácil de pegar, antes que suma, colecionar ou guardar. Cada veículo tem pino no mapa e você marca o que já pegou.", button_label: "Conhecer o aplicativo", active: true },
  // Só o que o app já tem (conferido com a sessão do app em 06/12/2026): garagem com os veículos, atalho para esta calculadora, "no bolso" na Carreira.
  // dinheiro: plano da meta no ar desde o commit 07e45dd do app (conferido na Vercel em 08/12/2026); o tempo é o que o jogador marca.
  // comparador: /app/carros/comparar no ar (deploy READY conferido na Vercel em 08/12/2026); objetivos de desempenho aparecem como indisponíveis, então não prometemos "o mais rápido".
  venda: { key: "ferramenta_venda", eyebrow: "Aplicativo", headline: "Fechou a conta? Leve a nave no mapa.", body: "No aplicativo, a garagem junta os veículos, cada um com pino no mapa, e tem atalho para esta calculadora. O comparador põe até quatro lado a lado para ver qual vale mais vender. A tela Carreira soma quanto os seus corres já puseram no bolso.", button_label: "Conhecer o aplicativo", active: true },
  // Só o que o app já tem (conferido com a sessão do app em 06/12/2026): marcar como feito, "no bolso" na Carreira, lista por valor e pino no mapa.
  grana: { key: "ferramenta_grana", eyebrow: "Aplicativo", headline: "Achou a grana? Leve o mapa do tesouro no bolso.", body: "No aplicativo, o GPS do Corre junta vários esconderijos numa sequência de paradas, só com o que está aberto no seu capítulo, e o Meu próximo corre diz por onde começar. Você marca o que já pegou e a tela Carreira soma quanto isso já pôs no seu bolso.", button_label: "Conhecer o aplicativo", active: true },
  // Só o que o app já tem (conferido com a sessão do app em 07/12/2026; GPS do Corre no commit 652265c do app, sem minutos nem trajeto pela estrada): "Meu próximo corre" sugere por onde começar pelo objetivo do dia, com o porquê.
  corres: { key: "ferramenta_corres", eyebrow: "Aplicativo", headline: "Achou o corre? Leve o mapa dele no bolso.", body: "Sem saber o que fazer? No aplicativo, o Meu próximo corre sugere por onde começar conforme o que você quer hoje, sem mostrar como aberto o que a ficha não confirma. Cada segredo tem pino no mapa e você marca o que já fez.", button_label: "Conhecer o aplicativo", active: true },
  // Só o que o app já tem: pino no mapa e marcar como feito em cada ficha (o resto é proposta, docs/25).
  armas: { key: "ferramenta_armas", eyebrow: "Aplicativo", headline: "Achou a arma? Leve o mapa do arsenal no bolso.", body: "No aplicativo, cada lugar com arma tem pino no mapa e você marca o que já pegou. O mapa junta as armas com o resto dos segredos de Leonida.", button_label: "Conhecer o aplicativo", active: true },
  dinheiro: { key: "ferramenta_dinheiro", eyebrow: "Aplicativo", headline: "Fez a conta? Monte o plano para a meta no app.", body: "No aplicativo, a tela Sua meta monta o plano: primeiro o que some no fim do capítulo, depois o que rende mais uma vez, e quantas vezes repetir o resto. Você marca o seu tempo em cada atividade e vê o ganho por hora no seu ritmo. Os valores são o teto relatado, e o caminho entre uma atividade e outra não entra na conta.", button_label: "Conhecer o aplicativo", active: true },
};
