// Textos do radar de carros raros. Tudo sai dos dados (catálogo + fichas): se o arquivo mudar, o texto muda junto.
// Nenhuma frase aqui afirma mecânica do jogo que não esteja numa ficha publicada.
import { aparicaoNome, fmtFaixa, raridadeInfo, tipoNome, type Aparicao, type Raridade, type Veiculo } from "./veiculos";
import { fmtDinheiro } from "./dinheiro";

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
export const EXEMPLOS_DE_VEICULO = ["supercarro roxo", "carro dourado", "moto", "parecido com Porsche", "infernus"];

export function resumoDosVeiculos(vs: Veiculo[]) {
  const datas = vs.map((v) => v.atualizado).filter(Boolean).sort();
  return {
    total: vs.length, unicos: vs.filter((v) => v.raridade === "exclusivo").length, comVenda: vs.filter((v) => v.venda).length, comRegistro: vs.filter((v) => v.registro).length,
    regioes: new Set(vs.map((v) => v.regiao).filter(Boolean)).size, fichas: new Set(vs.map((v) => v.ficha)).size, atualizado: datas.at(-1) ?? null,
  };
}

export function panoramaDosVeiculos(vs: Veiculo[]) {
  const conta = <K extends string>(chave: (v: Veiculo) => K) => { const m = new Map<K, number>(); for (const v of vs) m.set(chave(v), (m.get(chave(v)) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  return {
    porRaridade: conta<Raridade>((v) => v.raridade).map(([k, n]) => ({ id: k, nome: raridadeInfo[k].nome, porque: raridadeInfo[k].porque, total: n })),
    porAparicao: conta<Aparicao>((v) => v.aparicao).map(([k, n]) => ({ id: k, nome: aparicaoNome[k], total: n })),
    porTipo: conta((v) => v.tipo).map(([k, n]) => ({ id: k, nome: tipoNome[k], total: n })),
    porCapitulo: conta((v) => String(v.capitulo)).map(([k, n]) => ({ capitulo: Number(k), total: n })).sort((a, b) => a.capitulo - b.capitulo),
    maisValem: vs.filter((v) => v.venda && v.spoiler !== "historia").sort((a, b) => b.venda!.max - a.venda!.max).slice(0, 8),
    registros: vs.filter((v) => v.registro && v.spoiler !== "historia").sort((a, b) => b.registro!.max - a.registro!.max).slice(0, 8),
    comClonador: vs.filter((v) => /clonador|key cloner/i.test(v.requisitos ?? "")).length,
    comHorario: vs.filter((v) => v.aparicao === "horario").length,
    perdiveis: vs.filter((v) => v.perdivel === true).length,
    voltam: vs.filter((v) => v.voltaAAparecer === true).length, naoVoltam: vs.filter((v) => v.voltaAAparecer === false).length,
  };
}

/** Perguntas respondidas só com o que o arquivo tem. `guiaDeRegistro` = endereço do guia de como guardar carros, quando publicado. */
export function faqDosVeiculos(vs: Veiculo[], temGuiaDeRegistro: boolean): { q: string; a: string }[] {
  const r = resumoDosVeiculos(vs), p = panoramaDosVeiculos(vs);
  const regioes = new Map<string, number>(); for (const v of vs) if (v.regiaoNome) regioes.set(v.regiaoNome, (regioes.get(v.regiaoNome) ?? 0) + 1);
  const top = [...regioes].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const reg = vs.filter((v) => v.registro).map((v) => v.registro!);
  const out: { q: string; a: string }[] = [
    { q: "Onde encontrar carros raros no GTA 6?", a: `O arquivo tem ${plural(r.total, "veículo catalogado", "veículos catalogados")} pela nossa equipe, em ${plural(r.regioes, "região", "regiões")} de Leonida. ${top.length ? `As regiões com mais registros são ${top.map(([n, t]) => `${n} (${t})`).join(", ")}. ` : ""}Cada um tem ficha com o lugar, o que precisa e o selo de verificação. Não é a lista completa do jogo: é o que já conseguimos conferir.` },
    { q: "Carro raro e veículo de destaque são a mesma coisa?", a: "Os guias em inglês chamam esses veículos de Standout, e as fichas daqui falam em veículos de destaque. Os jogadores costumam dizer carros raros. Neste radar entram os veículos com lugar conhecido que alguma fonte registrou como especial, único ou de coleção." },
    { q: "A raridade mostrada aqui é oficial?", a: `Não. É uma classificação do site, feita com regra fixa sobre o que cada ficha diz: ${p.porRaridade.map((x) => `${x.nome} (${x.total})`).join(", ")}. O jogo não publica chance de aparecer, e nós não inventamos porcentagem. Valor em dinheiro também não entra na conta: carro caro não é, por isso, carro raro.` },
  ];
  if (temGuiaDeRegistro) out.push({ q: "Como ficar com um carro raro depois de achar?", a: "Segundo as fontes do nosso guia, é preciso registrar o veículo no seu nome, pagando uma taxa. A garagem guarda o carro, mas não dá a posse. O guia de como guardar carros roubados mostra quem registra em cada capítulo." });
  if (reg.length) out.push({ q: "Quanto custa registrar um carro raro?", a: `Nas ${plural(reg.length, "ficha que traz", "fichas que trazem")} o valor, o registro vai de ${fmtDinheiro(Math.min(...reg.map((x) => x.min)))} a ${fmtDinheiro(Math.max(...reg.map((x) => x.max)))}. São valores relatados por jogadores e guias, não uma tabela oficial. Para os outros veículos, nenhuma fonte dá o número.` });
  if (p.maisValem.length) out.push({ q: "Qual carro raro vale mais para vender?", a: `Entre os veículos em que alguma fonte dá o valor de venda, o maior é ${p.maisValem[0].nome}, com ${fmtFaixa(p.maisValem[0].venda!, fmtDinheiro)}. Só ${plural(r.comVenda, "veículo tem", "veículos têm")} esse dado. O valor muda com o estado do carro e com quem compra.` });
  if (p.voltam + p.naoVoltam > 0) out.push({ q: "Se eu perder ou vender o carro, ele aparece de novo?", a: `Depende do veículo. Em ${plural(p.voltam, "ficha", "fichas")} o veículo volta a aparecer, em ${p.naoVoltam} não volta, e no resto a ficha não diz. ${p.perdiveis > 0 ? `${plural(p.perdiveis, "veículo pode", "veículos podem")} ser perdido de vez se você avançar na história. ` : ""}Confira a ficha antes de arriscar.` });
  if (p.maisValem.length) out.push({ q: "Achei um carro raro: vendo ou registro?", a: "Depende do que você quer. Vender põe dinheiro no bolso; registrar custa uma taxa e deixa o carro com você. Em alguns veículos do arquivo o registro custa mais do que a venda rende. A calculadora de venda de carros faz essa conta com os valores da ficha ou com os que você vê no jogo." });
  out.push({ q: "O radar precisa da minha conta da Rockstar ou da minha localização?", a: "Não. A coleção é marcada à mão e fica só no seu aparelho. O site não lê o seu jogo nem o seu save. A região é a do mapa do jogo, escolhida por você: a sua localização de verdade nunca é pedida." });
  return out;
}
