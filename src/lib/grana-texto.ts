// Textos do Faro de Grana (localizador de dinheiro escondido). Tudo sai das fichas publicadas: se o arquivo muda, o texto muda junto.
// Nenhuma frase aqui afirma mecânica do jogo que não esteja numa ficha (docs/23).
import { capitulosComPagina, ordenar, separarPorValor, tipoInfo, type Achado, type TipoDeAchado } from "./grana";
import { fmtDinheiro } from "./dinheiro";

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
/** Buscas de exemplo embaixo do campo. Um teste garante que cada uma devolve resultado. Seguem a pesquisa SerpApi de 06/12/2026. */
export const EXEMPLOS_DE_ACHADO = ["papagaio", "armazém", "embaixo da água", "cabana no pântano", "relógio", "motel"];

export function resumoDosAchados(as: Achado[]) {
  const { comValor, semValor } = separarPorValor(as);
  return {
    total: as.length, comValor: comValor.length, semValor: semValor.length, regioes: new Set(as.map((a) => a.regiao).filter(Boolean)).size,
    confirmados: as.filter((a) => a.selo === "testado" || a.selo === "confirmado").length, provaveis: as.filter((a) => a.selo === "provavel").length,
    emApuracao: as.filter((a) => a.selo === "nao_verificado").length, pontoExato: as.filter((a) => a.precisao === "exato").length,
    atualizado: as.map((a) => a.atualizado).filter(Boolean).sort().at(-1) ?? null,
  };
}

export function panoramaDosAchados(as: Achado[]) {
  const semSpoiler = as.filter((a) => a.spoiler !== "historia");
  return {
    porTipo: (Object.keys(tipoInfo) as TipoDeAchado[]).map((t) => ({ id: t, ...tipoInfo[t], total: as.filter((a) => a.tipos.includes(t)).length })).filter((t) => t.total > 0),
    maisPagam: ordenar(semSpoiler.filter((a) => a.valor !== null), "valor").slice(0, 10),
    semValor: ordenar(semSpoiler.filter((a) => a.valor === null), "selo").slice(0, 12),
    repetem: as.filter((a) => a.repete === true).length, unicos: as.filter((a) => a.repete === false).length, repeticaoDesconhecida: as.filter((a) => a.repete === null).length,
    lugares: as.filter((a) => a.lugarLivre).length, eventos: as.filter((a) => !a.lugarLivre).length,
    porCapitulo: [...new Set(as.map((a) => a.capitulo))].sort((a, b) => a - b).map((c) => ({ capitulo: c, total: as.filter((a) => a.capitulo === c).length })),
    porPrecisao: { exato: as.filter((a) => a.precisao === "exato").length, perto: as.filter((a) => a.precisao === "perto").length, regiao: as.filter((a) => a.precisao === "regiao").length, semPino: as.filter((a) => a.precisao === null).length },
    dependemDeVenda: as.filter((a) => a.dependeDeVenda).length,
  };
}

/** Perguntas respondidas só com o que o arquivo tem. `morte` = resposta do guia de dinheiro sobre perder dinheiro ao morrer, quando publicado. */
export function faqDosAchados(as: Achado[], extras: { morte?: string | null; kenton?: boolean } = {}): { q: string; a: string }[] {
  const r = resumoDosAchados(as), p = panoramaDosAchados(as);
  const regioes = new Map<string, number>(); for (const a of as) if (a.regiaoNome) regioes.set(a.regiaoNome, (regioes.get(a.regiaoNome) ?? 0) + 1);
  const top = [...regioes].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const cap1 = ordenar(as.filter((a) => a.capitulo === 1 && a.valor !== null && a.spoiler !== "historia"), "valor");
  const temCap1 = capitulosComPagina(as).some((c) => c.capitulo === 1);
  const out: { q: string; a: string }[] = [
    { q: "Onde encontrar dinheiro escondido no GTA 6?", a: `O arquivo tem ${plural(r.total, "lugar ou encontro catalogado", "lugares e encontros catalogados")} com dinheiro, cofre, mercadoria ou item valioso, em ${plural(r.regioes, "região", "regiões")} de Leonida. ${top.length ? `As regiões com mais registros são ${top.map(([n, t]) => `${n} (${t})`).join(", ")}. ` : ""}Cada um tem ficha com o lugar, o que precisa e o selo de verificação. Não é todo o dinheiro escondido do jogo: é o que já conseguimos apurar.` },
  ];
  if (temCap1 && cap1.length) out.push({ q: "Onde tem dinheiro escondido no começo do GTA 6?", a: `${plural(as.filter((a) => a.capitulo === 1).length, "achado do arquivo abre", "achados do arquivo abrem")} a partir do Capítulo 1. Os de maior valor relatado são ${cap1.slice(0, 3).map((a) => `${a.titulo} (até ${fmtDinheiro(a.valor!)})`).join(", ")}. O valor é o teto que as fontes citam, não uma garantia.` });
  if (p.maisPagam.length) out.push({ q: "Qual lugar escondido paga mais no GTA 6?", a: `Entre os ${r.comValor} achados em que alguma fonte dá o valor, o maior é ${p.maisPagam[0].titulo}, com até ${fmtDinheiro(p.maisPagam[0].valor!)}${p.maisPagam[0].dependeDeVenda ? ", sendo que parte disso só vira dinheiro depois de vender" : ""}. Outros ${r.semValor} achados têm recompensa registrada, mas nenhuma fonte informa quanto vale: eles ficam numa lista à parte, e não no fim do ranking como se valessem zero.` });
  out.push({ q: "O dinheiro escondido volta a aparecer depois que eu pego?", a: `Depende do lugar. Em ${plural(p.repetem, "ficha", "fichas")} a recompensa volta, em ${p.unicos} é uma vez só, e em ${p.repeticaoDesconhecida} a ficha não diz. Onde volta, nenhuma fonte dá o prazo certo. Não afirmamos que salvar, recarregar ou reiniciar o jogo faz a recompensa voltar: sem prova, isso não entra aqui.` });
  out.push({ q: "Dá para ganhar dinheiro no GTA 6 sem fazer missão?", a: `Dá. ${plural(p.lugares, "achado é um lugar", "achados são lugares")} para ir e pegar, em exploração livre, e ${plural(p.eventos, "é encontro, evento ou missão secundária", "são encontros, eventos ou missões secundárias")}. Vários lugares só abrem a partir de um capítulo da história: diga em que capítulo você está e a lista esconde o que ainda não abriu.` });
  out.push({ q: "O valor mostrado é o que eu vou receber?", a: `Não necessariamente. É o maior valor que as fontes da ficha citam, e ele muda de jogo para jogo. Em ${plural(p.dependemDeVenda, "achado", "achados")}, parte da recompensa é mercadoria ou item: só vira dinheiro quando você vende a um receptador ou a uma loja de penhores. Por isso a ferramenta nunca soma nada ao seu saldo sozinha: é você quem diz quanto recebeu.` });
  if (extras.morte) out.push({ q: "Perco o dinheiro que achei se eu morrer?", a: extras.morte });
  if (extras.kenton) out.push({ q: "E os tesouros de mergulho do Kenton?", a: "As fontes do nosso guia de dinheiro citam os mergulhos de caça ao tesouro do Kenton, no Capítulo 1, mas o arquivo ainda não tem a localização de cada tesouro conferida. Enquanto não tiver, eles não entram na lista: lugar inventado, a gente não publica." });
  out.push({ q: "O Faro de Grana precisa da minha conta da Rockstar ou da minha localização?", a: "Não. O que você marca fica só no seu aparelho. O site não lê o seu jogo nem o seu save. A região é a do mapa do jogo, escolhida por você: a sua localização de verdade nunca é pedida." });
  return out;
}
