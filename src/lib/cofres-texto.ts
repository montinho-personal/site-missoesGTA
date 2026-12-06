// Textos do buscador de códigos que dependem dos números do arquivo. Nada aqui inventa fato de jogo:
// as respostas só repetem o que as fichas publicadas dizem (docs/19).
import { contarCodigos, type LocalDeCofre } from "./cofres";
import { statusInfo } from "./labels";

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function resumoDosCofres(locais: LocalDeCofre[]) {
  const codigos = contarCodigos(locais);
  const comCodigo = locais.filter((l) => l.itens.some((i) => i.codigo)).length;
  const semCodigo = locais.reduce((n, l) => n + l.itens.filter((i) => !i.codigo).length, 0);
  const atualizado = locais.map((l) => l.atualizado).sort().at(-1) ?? null;
  return { codigos, comCodigo, semCodigo, atualizado };
}

/** Buscas de exemplo mostradas embaixo do campo. Um teste garante que cada uma devolve resultado. */
// Os exemplos seguem o jeito que o jogador busca no Google (pesquisa SerpApi de 06/12/2026: boliche, loja de penhores, estaleiro).
export const EXEMPLOS_DE_BUSCA = ["boliche", "loja de penhores", "estaleiro", "motel", "bunker", "garagem rosa"];

export function faqDosCofres(locais: LocalDeCofre[]): { q: string; a: string }[] {
  const r = resumoDosCofres(locais);
  return [
    { q: "Quantos códigos de cofre do GTA 6 estão registrados aqui?", a: `${plural(r.codigos, "código", "códigos")} em ${plural(r.comCodigo, "lugar", "lugares")}, entre cofres, portas com teclado, garagens e computadores, mais ${plural(r.semCodigo, "cofre que abre", "cofres que abrem")} sem código. Cada um sai de uma ficha com fontes e selo de verificação, e a lista cresce quando uma ficha nova entra no arquivo.` },
    { q: "Como abrir um cofre no GTA 6 sem saber o código?", a: "Depende do cofre. Os de teclado pedem um código, e ele costuma estar no próprio lugar: num bilhete, num mapa de parede, num laptop ou numa foto. Vários cofres pequenos não têm código nenhum e abrem arrombando, pela opção Break Open do jogo. Cada lugar da lista diz qual é o caso." },
    { q: "O código não funcionou. E agora?", a: "Primeiro confira os zeros à esquerda e se o lugar é o mesmo. Depois veja o aviso do próprio registro: alguns códigos mudam de jogo para jogo, e nas joalherias o código do cofre no roubo livre muda a cada roubo, então vale procurar o bilhete perto do cofre. Se ainda assim não abrir, use o link \"Não funcionou? Avise a gente\" do lugar: um editor confere antes de mudar qualquer coisa." },
    { q: "Código de cofre é a mesma coisa que os códigos (cheats) do GTA 6?", a: "Não. Código de cofre é a combinação que abre um cofre, uma porta com teclado ou uma garagem num lugar do mapa, e serve uma vez naquele lugar. Os cheats são outra coisa, digitados para ganhar arma, vida ou veículo, e esta página não trata deles." },
    { q: "O que significa o selo ao lado de cada lugar?", a: `É o nível de confiança da ficha. Confirmado: ${statusInfo.confirmado.meaning.toLowerCase()} Muito provável: ${statusInfo.provavel.meaning.toLowerCase()} Não verificado: ${statusInfo.nao_verificado.meaning.toLowerCase()}` },
    { q: "Preciso instalar alguma coisa ou pagar para ver os códigos?", a: "Não. Os códigos ficam abertos nesta página, sem cadastro. O aplicativo é pago e serve para outra coisa: levar o arquivo inteiro no celular, com o pino de cada lugar no mapa, enquanto você joga." },
  ];
}

/** Números para as seções de leitura do buscador: tudo contado das fichas. */
export function panoramaDosCofres(locais: LocalDeCofre[]) {
  const itens = locais.flatMap((l) => l.itens.map((i) => ({ ...i, local: l })));
  const porTipo = (["cofre", "porta", "garagem", "computador", "outro"] as const).map((tipo) => ({ tipo, total: itens.filter((i) => i.tipo === tipo).length, comCodigo: itens.filter((i) => i.tipo === tipo && i.codigo).length })).filter((t) => t.total > 0);
  const caps = [...new Set(locais.map((l) => l.capitulo))].sort((a, b) => a - b);
  return {
    porTipo,
    porCapitulo: caps.map((capitulo) => ({ capitulo, lugares: locais.filter((l) => l.capitulo === capitulo).length })),
    maisPagam: locais.filter((l) => l.valor).sort((a, b) => (b.valor ?? 0) - (a.valor ?? 0)).slice(0, 8),
    // só lugares sem spoiler: a frase vem dos passos da ficha e apareceria sem a cobertura
    semCodigo: itens.filter((i) => !i.codigo && i.local.spoiler === "nenhum").slice(0, 12),
    comSpoiler: locais.filter((l) => l.spoiler !== "nenhum").length,
  };
}
