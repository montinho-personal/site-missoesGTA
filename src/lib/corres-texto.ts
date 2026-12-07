// Textos do Corre Fora do Radar. Tudo sai das fichas publicadas: se o arquivo muda, o texto muda junto.
// Nenhuma frase afirma mecânica do jogo que não esteja numa ficha (docs/24).
import { premioInfo, tipoDeCorreInfo, type Corre, type Premio, type TipoDeCorre } from "./corres";
import { fmtDinheiro } from "./dinheiro";

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
/** Buscas de exemplo embaixo do campo: do jeito que o jogador descreve. Um teste garante que cada uma devolve resultado. */
export const EXEMPLOS_DE_CORRE = ["cachorro no jet ski", "policiais de Capri", "avião caindo", "joalheria", "marinheiro bêbado", "urso"];

export function resumoDosCorres(cs: Corre[]) {
  return {
    total: cs.length, regioes: new Set(cs.map((c) => c.regiao).filter(Boolean)).size,
    confirmados: cs.filter((c) => c.selo === "testado" || c.selo === "confirmado").length, provaveis: cs.filter((c) => c.selo === "provavel").length,
    emApuracao: cs.filter((c) => c.selo === "nao_verificado").length,
    eventos: cs.filter((c) => c.tipo === "evento").length, perdiveis: cs.filter((c) => c.perdivel === true).length,
    atualizado: cs.map((c) => c.atualizado).filter(Boolean).sort().at(-1) ?? null,
  };
}

export function panoramaDosCorres(cs: Corre[]) {
  const semSpoiler = cs.filter((c) => c.spoiler !== "historia");
  return {
    porTipo: (Object.keys(tipoDeCorreInfo) as TipoDeCorre[]).map((t) => ({ id: t, ...tipoDeCorreInfo[t], total: cs.filter((c) => c.tipo === t).length })).filter((t) => t.total > 0),
    porPremio: (Object.keys(premioInfo) as Premio[]).map((p) => ({ id: p, ...premioInfo[p], total: cs.filter((c) => c.premios.includes(p)).length })).filter((p) => p.total > 0),
    maisPagam: semSpoiler.filter((c) => c.valor !== null).sort((a, b) => b.valor! - a.valor!).slice(0, 8),
    perdiveis: semSpoiler.filter((c) => c.perdivel === true),
    semExigirCapitulo: cs.filter((c) => c.capitulo <= 1).length, semRequisitoRegistrado: cs.filter((c) => c.requisito.tipo === "desconhecido").length,
    porCapitulo: [...new Set(cs.map((c) => c.capitulo))].sort((a, b) => a - b).map((n) => ({ capitulo: n, total: cs.filter((c) => c.capitulo === n).length })),
    repetem: cs.filter((c) => c.repete === true).length, unicos: cs.filter((c) => c.repete === false).length, repeticaoDesconhecida: cs.filter((c) => c.repete === null).length,
    comPersonagem: cs.filter((c) => c.personagem).length, semPontoFixo: cs.filter((c) => c.localVariavel).length,
  };
}

/** Perguntas respondidas só com o que o arquivo tem. Seguem a pesquisa de intenção de 06/12/2026 (docs/pesquisa). */
export function faqDosCorres(cs: Corre[]): { q: string; a: string }[] {
  const r = resumoDosCorres(cs), p = panoramaDosCorres(cs);
  const cap1 = cs.filter((c) => c.capitulo === 1 && c.spoiler !== "historia").slice(0, 4);
  const out: { q: string; a: string }[] = [
    { q: "O que dá para fazer no GTA 6 fora da história principal?", a: `O arquivo tem ${plural(r.total, "atividade catalogada", "atividades catalogadas")} que o jogo não põe na lista de objetivos: ${p.porTipo.map((t) => `${t.total} ${t.total === 1 ? t.nome.toLowerCase() : t.plural.toLowerCase()}`).join(", ")}. Cada uma tem ficha com onde começa, o que precisa e o selo de verificação. Não é tudo o que o jogo tem: é o que já conseguimos apurar.` },
  ];
  if (cap1.length) out.push({ q: "Quais missões secretas dá para fazer no começo do GTA 6?", a: `${plural(cs.filter((c) => c.capitulo === 1).length, "atividade do arquivo abre", "atividades do arquivo abrem")} a partir do Capítulo 1, como ${cap1.map((c) => c.titulo).join(", ")}. Outras ${p.semRequisitoRegistrado} não têm requisito registrado na ficha: podem estar abertas desde cedo, mas não garantimos.` });
  out.push({ q: "Falhei numa missão secundária. Ela volta?", a: `Depende da atividade, e nem sempre as fontes dizem. Das ${r.total} do arquivo, ${p.repetem} têm ficha dizendo que dá para repetir, ${p.unicos} são registradas como únicas e ${p.repeticaoDesconhecida} não dizem. Onde a ficha diz que repete, nenhuma fonte dá o prazo. Use a aba "Falhei. E agora?": ela responde só com o que a ficha da atividade registra e avisa quando não sabemos.` });
  out.push({ q: "Por que o evento aleatório não apareceu?", a: `Porque é aleatório. ${plural(p.semPontoFixo, "atividade do arquivo não tem", "atividades do arquivo não têm")} ponto fixo: a ficha diz onde já foi vista, e não aparecer numa visita é esperado. Nenhuma fonte dá a chance de aparecer, e nós não inventamos uma. Confira o horário e o personagem que a ficha pede antes de desistir.` });
  if (p.perdiveis.length) out.push({ q: "Que missões secundárias eu posso perder no GTA 6?", a: `No arquivo, ${plural(p.perdiveis.length, "atividade tem", "atividades têm")} ficha dizendo que dá para perder: ${p.perdiveis.map((c) => c.titulo).join("; ")}. A lista completa do que some ao avançar na história, incluindo itens e veículos, está na página de perdíveis.` });
  if (p.maisPagam.length) out.push({ q: "Qual missão secundária paga mais?", a: `Entre as atividades em que alguma fonte dá o valor, a maior é ${p.maisPagam[0].titulo}, com até ${fmtDinheiro(p.maisPagam[0].valor!)}. É o maior valor relatado, não uma garantia, e parte dele pode depender de vender o que você pegou.` });
  out.push({ q: "A lista entrega spoiler da história?", a: `Só se você pedir. Cada atividade mostra primeiro o tipo, a região e o que precisa. O resto vem em três degraus: uma dica leve, uma dica direcionada e a solução completa. Atividade que entrega parte da história fica coberta até você tocar em revelar.` });
  out.push({ q: "O progresso que eu marco aqui é o do meu jogo?", a: "Não. É a parte do nosso arquivo que você marcou como feita, guardada só neste aparelho. O site não lê o seu save nem a sua conta da Rockstar, e a porcentagem daqui não é a porcentagem de conclusão do GTA 6." });
  return out;
}
