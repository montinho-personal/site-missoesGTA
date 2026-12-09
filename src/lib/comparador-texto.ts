// Textos das páginas dos comparadores. Tudo sai das notas coletadas: nenhuma frase cita veículo ou arma à mão.
import { ESTATISTICAS, fmtNota, media, ranking, type ItemComparavel, type TipoComparavel } from "./comparador";

export const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

export function resumoDoComparador(itens: ItemComparavel[]) {
  return {
    total: itens.length,
    duas: itens.filter((i) => i.conferencia === "duas_fontes").length,
    uma: itens.filter((i) => i.conferencia === "uma_fonte").length,
    divergem: itens.filter((i) => i.conferencia === "divergem").length,
  };
}

const lider = (itens: ItemComparavel[], tipo: TipoComparavel, estat: string) => {
  const [a] = ranking(itens, tipo, estat, 1);
  if (!a) return null;
  const nota = estat === "media" ? media(a, tipo)! : a.notas[estat];
  const empatados = itens.filter((i) => (estat === "media" ? media(i, tipo) : i.notas[estat]) === nota);
  return { nomes: empatados.slice(0, 3).map((i) => i.nome), mais: Math.max(0, empatados.length - 3), nota };
};
const nomesDe = (l: NonNullable<ReturnType<typeof lider>>) => `${l.nomes.join(", ").replace(/, ([^,]*)$/, " e $1")}${l.mais ? ` (e mais ${l.mais} empatados)` : ""}`;

export function faqDoComparador(itens: ItemComparavel[], tipo: TipoComparavel): { q: string; a: string }[] {
  const r = resumoDoComparador(itens);
  const fonte = `As notas vêm de duas bases públicas, a GTABase e a Dexerto, que copiam o que o jogo mostra. Quando as duas trazem o mesmo número, marcamos "Confere em duas fontes"; quando só uma tem o item, "Uma fonte só"; quando discordam, mostramos as duas.`;
  if (tipo === "veiculos") {
    const vel = lider(itens, tipo, "velocidade"), terra = lider(itens, tipo, "foraDeEstrada"), res = lider(itens, tipo, "resistencia"), med = lider(itens, tipo, "media");
    return [
      ...(vel ? [{ q: "Qual é o carro mais rápido do GTA 6?", a: `Pela nota de velocidade do jogo, ${nomesDe(vel)}, com ${fmtNota(vel.nota)} de 10. Velocidade não é tudo: compare também a aceleração e a curva no asfalto.` }] : []),
      ...(med ? [{ q: "Qual é o melhor veículo no geral?", a: `Na média das cinco notas, ${nomesDe(med)} (${fmtNota(med.nota)}). A média é uma conta nossa, não do jogo: o melhor depende do que você vai fazer.` }] : []),
      ...(terra ? [{ q: "Qual veículo anda melhor na terra?", a: `A maior nota de fora de estrada é de ${nomesDe(terra)} (${fmtNota(terra.nota)}).` }] : []),
      ...(res ? [{ q: "Qual veículo aguenta mais pancada?", a: `A maior nota de resistência é de ${nomesDe(res)} (${fmtNota(res.nota)}).` }] : []),
      { q: "O que significa cada nota?", a: "O registro de veículos do jogo dá cinco notas de 0 a 10: velocidade, aceleração, dirigibilidade no asfalto, fora de estrada e resistência. Quanto maior, melhor." },
      { q: "De onde vêm os números?", a: `${fonte} Hoje são ${plural(r.total, "veículo", "veículos")}, ${r.duas} conferidos nas duas.` },
      { q: "Por que um carro que eu conheço não aparece?", a: "Aviões, barcos e alguns veículos ainda não têm as cinco notas nas fontes. Só entra no comparador quem tem as cinco: sem nota, não inventamos." },
    ];
  }
  const dano = lider(itens, tipo, "dano"), prec = lider(itens, tipo, "precisao"), alc = lider(itens, tipo, "alcance"), med = lider(itens, tipo, "media");
  return [
    ...(med ? [{ q: "Qual é a melhor arma do GTA 6?", a: `Na média das quatro notas, ${nomesDe(med)} (${fmtNota(med.nota)}). A média é uma conta nossa, não do jogo: para perto, uma escopeta de nota menor pode servir mais.` }] : []),
    ...(dano ? [{ q: "Qual arma tem mais dano?", a: `A maior nota de dano é de ${nomesDe(dano)} (${fmtNota(dano.nota)}).` }] : []),
    ...(prec ? [{ q: "Qual arma é a mais precisa?", a: `A maior nota de precisão é de ${nomesDe(prec)} (${fmtNota(prec.nota)}).` }] : []),
    ...(alc ? [{ q: "Qual arma acerta mais longe?", a: `A maior nota de alcance é de ${nomesDe(alc)} (${fmtNota(alc.nota)}).` }] : []),
    { q: "O que significa cada nota?", a: "Cada arma tem quatro notas de 0 a 10: dano, precisão, manejo e alcance. Armas brancas não têm nota e ficam fora." },
    { q: "De onde vêm os números?", a: `${fonte} Hoje são ${plural(r.total, "arma", "armas")}, ${r.duas} conferidas nas duas.` },
    { q: "Por que as fontes divergem em alguns rifles de precisão?", a: "Em poucas armas as duas bases trazem números diferentes. Não sabemos qual está certa: mostramos a nota da GTABase na barra e as duas na linha de conferência." },
  ];
}

export function descricaoDaEstatistica(tipo: TipoComparavel) {
  return ESTATISTICAS[tipo].map((e) => `${e.nome.toLowerCase()}`).join(", ").replace(/, ([^,]*)$/, " e $1");
}
