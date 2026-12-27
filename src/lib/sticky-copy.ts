// Textos da barra fixa do aplicativo (o "rodapé que sobe").
// Cada página fala do que o leitor acabou de fazer nela, na voz do arquivo (docs/15).
// Regra: a frase de cima vende o benefício; a de baixo diz o que acontece ao tocar. Sem número inventado,
// sem urgência falsa, sem prometer função que o aplicativo não tem.

export interface StickyCopy { title: string; line: string; context: string }

const CATEGORY: Record<string, { list: StickyCopy; entry: StickyCopy }> = {
  "missoes-secretas": {
    list: { title: "Missão sem pino é rolê perdido.", line: "No aplicativo, cada encontro tem lugar marcado e o vídeo de quem já fez.", context: "cat_missoes" },
    entry: { title: "Leu o passo a passo? Cola no mapa.", line: "O pino desta missão no mapa, e o que mais dá para fazer na mesma viagem.", context: "ficha_missoes" },
  },
  "lugares-secretos": {
    list: { title: "Bunker não tem placa. O mapa tem pino.", line: "Todos os esconderijos no mapa do aplicativo, com a precisão de cada um.", context: "cat_bunkers" },
    entry: { title: "A porta é essa. Falta achar o caminho.", line: "No mapa do aplicativo você vê o ponto e o que tem em volta.", context: "ficha_bunkers" },
  },
  "easter-eggs": {
    list: { title: "Piada interna, agora com endereço.", line: "Os easter eggs no mapa do aplicativo, e a lista do que você já viu.", context: "cat_easter" },
    entry: { title: "Achou graça? Tem mais por perto.", line: "No mapa do aplicativo, os outros segredos em volta deste.", context: "ficha_easter" },
  },
  dinheiro: {
    list: { title: "Saber onde tá a grana é meio assalto.", line: "O app mostra onde ela tá. Sair vazado com ela é contigo.", context: "cat_dinheiro" },
    entry: { title: "Essa grana é uma. E as do caminho?", line: "No mapa do aplicativo, os outros esconderijos perto deste.", context: "ficha_dinheiro" },
  },
  veiculos: {
    list: { title: "O app mostra o carro. A fuga é sua.", line: "Cada carro raro com pino, condição para aparecer e vídeo.", context: "cat_veiculos" },
    entry: { title: "Viu a nave? Agora vai buscar.", line: "O pino no mapa do aplicativo, sem ficar comparando print.", context: "ficha_veiculos" },
  },
  "armas-e-itens": {
    list: { title: "Arma única não fica na vitrine.", line: "Fica no mapa do aplicativo, com o ponto e o vídeo de quem pegou.", context: "cat_armas" },
    entry: { title: "Sabe o que é. Falta saber onde.", line: "O pino desta arma no mapa, e o que mais tem por perto.", context: "ficha_armas" },
  },
  dicas: {
    list: { title: "Pegou o básico? Bora meter o loko.", line: "O aplicativo mostra o que procurar em seguida, no mapa.", context: "cat_dicas" },
    entry: { title: "Resolvido. E agora, o que fazer?", line: "O aplicativo separa os segredos mais fáceis para começar.", context: "ficha_dicas" },
  },
};

const PAGES: Record<string, StickyCopy> = {
  home: { title: "{n} segredos pra meter o loko.", line: "Missão nova todo dia no app. R$ 4,20, uma vez só. Sim, 4,20. 😏", context: "home" },
  segredos: { title: "Tudo isso num mapa só, mano.", line: "No aplicativo você marca o que já fez e vê o que falta.", context: "segredos" },
  jogo: { title: "Leonida é grande. Não se perde, parça.", line: "Cada segredo com pino, vídeo e a sua lista do que falta.", context: "hub" },
  mapa: { title: "As regiões viram pinos no aplicativo.", line: "O mapa que este site não tem: ponto por ponto, com precisão.", context: "mapa" },
  regiao: { title: "Essa quebrada inteira, pino por pino.", line: "No aplicativo você monta a rota e faz tudo no mesmo rolê.", context: "regiao" },
  sobre: { title: "Seu comparsa de bolso.", line: "O segredo a gente revela. A aventura é você quem vive.", context: "sobre" },
  metodologia: { title: "Mesma régua. Agora com mapa.", line: "O selo de cada ficha vai junto para o aplicativo.", context: "metodologia" },
  radar: { title: "O arquivo cresce. Seu mapa também.", line: "No aplicativo, missão nova e correção entram todo dia.", context: "radar" },
  favoritos: { title: "Porta-luvas é bom. Mapa é melhor.", line: "No aplicativo, o que você salvou vira pino e checklist.", context: "favoritos" },
  ajuda: { title: "Dúvida resolvida? Bora jogar.", line: "O aplicativo mostra o que fazer perto de onde você está.", context: "ajuda" },
  padrao: { title: "{n} segredos pra meter o loko.", line: "Marca o que já fez no app. R$ 4,20, uma vez só. Sim, 4,20. 😏", context: "padrao" },
};

/** Onde a barra NÃO aparece: a própria página do app, compra, formulários e textos legais. */
const HIDDEN = [/^\/app(\/|$)/, // inclui o manual de instalação
  /^\/admin(\/|$)/, /^\/privacidade\//, /^\/termos\//, /^\/contato\//, /^\/enviar-descoberta\//, /^\/busca\//];

export function stickyCopyFor(pathname: string): StickyCopy | null {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  if (HIDDEN.some((r) => r.test(path))) return null;
  if (path === "/") return PAGES.home;
  const parts = path.split("/").filter(Boolean);
  const [first, second, third] = parts;
  if (PAGES[first] && parts.length === 1) return PAGES[first];
  if (first?.startsWith("gta-")) {
    if (parts.length === 1) return PAGES.jogo;
    if (second === "segredos") return PAGES.segredos;
    if (second === "mapa") return third ? PAGES.regiao : PAGES.mapa;
    const cat = CATEGORY[second];
    if (cat) return parts.length >= 3 ? cat.entry : cat.list;
  }
  return PAGES.padrao;
}

export const allStickyCopies = (): StickyCopy[] => [...Object.values(PAGES), ...Object.values(CATEGORY).flatMap((c) => [c.list, c.entry])];
