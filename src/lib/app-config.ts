// Tudo o que o site afirma sobre o aplicativo sai DAQUI. Nada é inventado:
// enquanto o fundador não confirmar um dado, ele fica null e a interface
// mostra o estado "em preparação" em vez de preencher com suposições.
/** Preço de lançamento, decidido pelo fundador em 26/11/2026: R$ 4,20. Pode subir no futuro; o painel sobrepõe. */
export const LAUNCH_PRICE_CENTS = 420;

export type FeatureStatus = "disponivel" | "em_desenvolvimento" | "planejado";

export const appConfig = {
  // Decisão do fundador em 26/11/2026: o aplicativo é inteiro pago, e o dono pode liberar acesso de graça (cortesia).
  // Falta definir preço, meio de pagamento e como a cortesia é concedida (docs/13).
  /** "pre_lancamento" = lista de espera; "a_venda" = CTA de compra */
  stage: "a_venda" as "pre_lancamento" | "a_venda",
  name: "Missões Secretas GTA 6" as string | null,
  purchaseUrl: null as string | null,
  price: null as { amount: number; currency: "BRL"; model: "unico" | "assinatura_mensal" | "assinatura_anual" } | null,
  // O aplicativo é web: abre no navegador e pode ser instalado na tela de início. Não é app de loja.
  platforms: ["Celular ou computador, pelo navegador", "instalável na tela de início"] as string[] | null,
  refundPolicy: null as string | null,
  supportContact: null as string | null,
  screenshots: [] as { src: string; alt: string; width: number; height: number }[],
  demoVideoId: null as string | null,
  deepLinkBase: null as string | null, // ex.: "gtasegredos://descoberta/"
  /**
   * Funcionalidades. O status de cada uma precisa ser confirmado pelo
   * fundador; "planejado" é o padrão conservador e a página diz isso.
   */
  // Conferido com a sessão do app em 07/12/2026 (produção no commit f8cef94 do app): mapa, checklist, filtros, sem spoiler, requisitos e "Meu próximo corre" no ar; GPS do Corre no ar desde o commit 652265c do app.
  featuresConfirmed: true,
  features: [
    // As três primeiras aparecem também na página inicial. perdiveis, offline e patente: conferidos no código do app e no /sw.js no ar em 27/12/2026.
    { key: "fichas", title: "Tudo num lugar só", text: "Todas as missões secretas que a gente já mapeou, mais carro raro, grana, arma, bunker, easter egg e código de cofre. Com passo a passo, vídeo de quem já fez e selo de confiança.", status: "disponivel" },
    { key: "atualizacoes", title: "Missão nova todo dia", text: "O guia é atualizado todo dia: entra missão nova, pino é corrigido e boato que caiu é desmentido. Você paga uma vez e recebe tudo, sem pagar de novo.", status: "disponivel" },
    { key: "checklist", title: "Marque o que você já fez", text: "Um toque e a missão fica como feita. Você nunca esquece qual já fez, vê o que falta e ainda sobe de patente, de Turista a Lenda de Leonida. Adeus, caderninho.", status: "disponivel" },
    { key: "mapa", title: "Mapa de descobertas", text: "Cada segredo com um pino no mapa, e a forma do pino dizendo se o ponto é exato, perto ou só a região. Para planejar a rota antes de sair cantando pneu.", status: "disponivel" },
    { key: "perdiveis", title: "Aviso do que some", text: "Tem missão e grana que somem quando o capítulo acaba. Diga em qual você está e o app mostra o que fazer antes de perder.", status: "disponivel" },
    { key: "consultor", title: "Meu próximo corre", text: "Diga o que quer hoje (dinheiro, carros, armas, segredos, explorar sem avançar, completar tudo, não perder nada) e o app sugere por onde começar, com o porquê. Ficha sem capítulo conhecido nunca aparece como aberta, e nada de tempo de jogo inventado.", status: "disponivel" },
    { key: "gps", title: "GPS do Corre", text: "Escolha o objetivo, a região de partida e 3, 5 ou 7 paradas: o app monta a sequência só com o que já está aberto no seu capítulo e desenha no mapa. A distância é em linha reta, não o caminho pela estrada, e o app não promete tempo nem lucro por hora.", status: "disponivel" },
    { key: "meta", title: "Plano da meta de dinheiro", text: "Diga quanto quer juntar e o app monta o plano: o que some no fim do capítulo, o que rende mais uma vez e quantas vezes repetir o resto. Você marca quanto tempo leva em cada atividade e vê o ganho por hora no seu ritmo. Os valores são o teto relatado, sem lucro garantido.", status: "disponivel" },
    { key: "spoilers", title: "Controle de spoilers", text: "Com a opção sem spoiler ligada, a lista e a busca escondem o que entrega partes da história que você ainda não jogou.", status: "disponivel" },
    { key: "filtros", title: "Filtros por tipo e recompensa", text: "Por categoria, por risco, só as confiáveis, só as do seu capítulo, escondendo as feitas: você escolhe o problema de hoje.", status: "disponivel" },
    { key: "requisitos", title: "Requisitos à vista", text: "Cada ficha completa tem a seção Requisitos, para você ver o que precisa antes de atravessar o mapa à toa e voltar xingando.", status: "disponivel" },
    { key: "offline", title: "Funciona sem internet", text: "Baixe o guia inteiro no aparelho e abra qualquer missão sem sinal, por até 7 dias sem conectar. Vídeos, ranking e envio de foto pedem internet.", status: "disponivel" },
  ] as { key: string; title: string; text: string; status: FeatureStatus }[],
};

export const featureStatusLabel: Record<FeatureStatus, string> = {
  disponivel: "Disponível",
  em_desenvolvimento: "Em desenvolvimento",
  planejado: "Planejado",
};
