// Textos do Arsenal Escondido (localizador de armas e itens). Tudo sai das fichas publicadas: se o arquivo muda, o texto muda junto.
// Nenhuma frase aqui afirma mecânica do jogo que não esteja numa ficha (docs/25).
import { doCapitulo, ordenarArsenal, tipoDeArmaInfo, type Arma, type TipoDeArma } from "./armas";

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
/** Buscas de exemplo embaixo do campo. Um teste garante que cada uma devolve resultado. Seguem a pesquisa SerpApi de 08/12/2026. */
export const EXEMPLOS_DE_ARMA = ["pistola com silenciador", "escopeta", "arma dourada", "faca", "bunker", "rifle sniper"];

export function resumoDoArsenal(as: Arma[]) {
  return {
    total: as.length, regioes: new Set(as.map((a) => a.regiao).filter(Boolean)).size,
    unicas: as.filter((a) => a.unica).length, silenciadas: as.filter((a) => a.silenciada).length, perdiveis: as.filter((a) => a.perdivel === true).length,
    capitulo1: doCapitulo(as, 1).length,
    confirmadas: as.filter((a) => a.selo === "testado" || a.selo === "confirmado").length, emApuracao: as.filter((a) => a.selo === "nao_verificado").length,
    atualizado: as.map((a) => a.atualizado).filter(Boolean).sort().at(-1) ?? null,
  };
}

export function panoramaDoArsenal(as: Arma[]) {
  const semSpoiler = as.filter((a) => a.spoiler !== "historia");
  return {
    porTipo: (Object.keys(tipoDeArmaInfo) as TipoDeArma[]).map((t) => ({ id: t, ...tipoDeArmaInfo[t], total: as.filter((a) => a.tipos.includes(t)).length })).filter((t) => t.total > 0),
    perdiveis: ordenarArsenal(semSpoiler.filter((a) => a.perdivel === true)),
    silenciadas: ordenarArsenal(semSpoiler.filter((a) => a.silenciada)),
    porCapitulo: [...new Set(as.map((a) => a.capitulo))].sort((a, b) => a - b).map((c) => ({ capitulo: c, total: as.filter((a) => a.capitulo === c).length })),
    porPrecisao: { exato: as.filter((a) => a.precisao === "exato").length, perto: as.filter((a) => a.precisao === "perto").length, regiao: as.filter((a) => a.precisao === "regiao").length, semPino: as.filter((a) => a.precisao === null).length },
    comDinheiro: as.filter((a) => a.temDinheiro).length, comVeiculo: as.filter((a) => a.veiculos.length > 0).length, comCodigo: as.filter((a) => a.temCodigo).length,
    incertas: as.filter((a) => a.parteIncerta).length,
  };
}

const lista = (as: Arma[], n: number) => as.slice(0, n).map((a) => a.titulo).join(", ");

/** Perguntas respondidas só com o que o arquivo tem. */
export function faqDoArsenal(as: Arma[]): { q: string; a: string }[] {
  const r = resumoDoArsenal(as), p = panoramaDoArsenal(as);
  const cap1 = ordenarArsenal(doCapitulo(as, 1).filter((a) => a.spoiler !== "historia"));
  const out: { q: string; a: string }[] = [
    { q: "Onde encontrar armas secretas no GTA 6?", a: `O arquivo tem ${plural(r.total, "lugar ou encontro", "lugares e encontros")} com arma para pegar, em ${plural(r.regioes, "região", "regiões")} de Leonida. Em ${r.unicas} deles a ficha fala em arma única. Cada um tem ficha com o lugar, o que precisa e o selo de verificação. Não é a lista de todas as armas do jogo: é o que já conseguimos apurar.` },
    { q: "Quantas armas tem no GTA 6?", a: `Não publicamos um número total, porque as fontes divergem e nenhuma conferimos. O que dá para dizer é o que o arquivo tem: ${plural(r.total, "lugar com arma registrado", "lugares com arma registrados")}, ${r.unicas} com arma única.` },
    { q: "O que é arma lendária no GTA 6?", a: "Nos vídeos e guias, \"arma lendária\" costuma ser o nome dado às variantes únicas: versões de uma arma comum com nome, pintura ou peças próprias. As nossas fichas escrevem \"única\", que é o que registramos. Na busca do localizador, \"lendária\" e \"única\" dão o mesmo resultado." },
  ];
  if (cap1.length) out.push({ q: "Quais armas dá para pegar no começo do GTA 6?", a: `${plural(cap1.length, "lugar do arquivo abre", "lugares do arquivo abrem")} a partir do Capítulo 1, entre eles ${lista(cap1, 4)}. Em ${plural(as.filter((a) => a.capitulo === 0).length, "ficha", "fichas")} o capítulo não está registrado: pode estar aberto, mas não garantimos.` });
  if (p.silenciadas.length) out.push({ q: "Onde tem arma com silenciador no GTA 6?", a: `Em ${plural(p.silenciadas.length, "ficha", "fichas")} a recompensa fala em arma silenciada ou com silenciador: ${lista(p.silenciadas, 5)}. Use o filtro "Com silenciador" para ver todas com o lugar.` });
  out.push({ q: "Dá para perder alguma arma no GTA 6?", a: p.perdiveis.length ? `Dá. Em ${plural(p.perdiveis.length, "ficha", "fichas")} a fonte diz que a arma pode ficar para trás se você avançar na história: ${lista(p.perdiveis, 5)}. Veja a ficha antes de fechar o capítulo. Nas outras, ou a ficha diz que não, ou não diz nada.` : "Nenhuma ficha do arquivo registra arma perdível até agora. Onde a ficha não diz nada, a gente não afirma que não dá para perder." });
  out.push({ q: "Qual é a melhor arma do GTA 6?", a: "O localizador não responde isso: o arquivo não tem dano nem estatística das armas, e ranking sem dado seria chute. O que ele diz é onde cada arma está, o que precisa para pegar e quanto isso está confirmado." });
  out.push({ q: "O localizador precisa da minha conta da Rockstar ou da minha localização?", a: "Não. O que você marca fica só no seu aparelho. O site não lê o seu jogo nem o seu save. A região é a do mapa do jogo, escolhida por você." });
  return out;
}
