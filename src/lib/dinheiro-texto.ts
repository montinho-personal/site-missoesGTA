// Os textos da calculadora de dinheiro que dependem dos dados. Nenhum número é escrito à mão.
import { fmtDinheiro } from "./dinheiro";
import type { Atividade } from "./dinheiro-atividades";

export function resumoDasAtividades(ats: Atividade[]) {
  return { total: ats.length, repetiveis: ats.filter((a) => a.repetivel === true).length, maior: ats[0] ?? null, comCodigo: ats.filter((a) => a.temCodigo).length };
}

export function faqDoDinheiro(ats: Atividade[]) {
  const r = resumoDasAtividades(ats);
  return [
    { q: "Como a calculadora de dinheiro do GTA 6 faz a conta?", a: "O que falta é a meta menos o que você tem. O tempo é o que falta dividido pelo que você tira por hora. As sessões são o que falta dividido pelo que uma sessão rende, arredondado para cima. Você informa os números; o site só faz a conta." },
    { q: "De onde vêm os valores das atividades?", a: `Das fichas do arquivo. Hoje ${r.total} fichas têm valor em dinheiro registrado, cada uma com fonte e selo de verificação. O número é o maior valor relatado, não um valor garantido.` },
    { q: "A calculadora mostra dinheiro por hora de cada atividade?", a: "Não. Nenhuma fonte confiável publica o tempo de cada atividade, e o site não inventa. Você diz quanto tempo leva, ou anota seus corres na aba Controle, e a conta usa o seu ritmo de verdade." },
    ...(r.maior ? [{ q: "O que dá mais dinheiro entre as atividades verificadas?", a: `Pelo maior valor registrado, é "${r.maior.titulo}", com até ${fmtDinheiro(r.maior.valor)}. A aba "O que rende mais" filtra pelo seu capítulo e tira o que você já fez.` }] : []),
    // Pesquisa SerpApi de 06/12/2026: "dinheiro infinito" e "glitch" estão entre as buscas mais feitas. Resposta tirada do guia gta6-0019.
    { q: "Existe código ou glitch de dinheiro infinito no GTA 6?", a: "Circulam falhas relatadas por jogadores, mas os valores não foram verificados e elas podem ser corrigidas por atualização. Por isso a calculadora não conta com elas: só entram as atividades das fichas, com fonte e selo." },
    { q: "Preciso criar conta?", a: "Não. O que você digita fica guardado só no seu aparelho e não é enviado para o site." },
    { q: "Serve para o modo online?", a: "Não. O jogo saiu só com o modo história, e é para ele que a calculadora foi feita." },
  ];
}

/** Números para as seções de leitura da página: tudo contado das fichas, nada digitado. */
export function panoramaDoDinheiro(ats: Atividade[]) {
  const soma = (l: Atividade[]) => l.reduce((s, a) => s + a.valor, 0);
  const grupos = <K,>(chave: (a: Atividade) => K) => { const m = new Map<K, Atividade[]>(); for (const a of ats) m.set(chave(a), [...(m.get(chave(a)) ?? []), a]); return m; };
  const porRegiao = [...grupos((a) => a.regiao)].filter(([slug]) => slug).map(([slug, l]) => ({ slug: slug!, nome: l[0].regiaoNome ?? slug!, lugares: l.length, teto: soma(l), maior: l[0] })).sort((a, b) => b.teto - a.teto);
  const porCapitulo = [...grupos((a) => a.capitulo)].map(([capitulo, l]) => ({ capitulo, lugares: l.length, teto: soma(l) })).sort((a, b) => a.capitulo - b.capitulo);
  return { total: ats.length, teto: soma(ats), top: ats.slice(0, 10), porRegiao, porCapitulo,
    repetiveis: ats.filter((a) => a.repetivel === true), unicas: ats.filter((a) => a.repetivel === false).length, semInformacao: ats.filter((a) => a.repetivel === null).length };
}
