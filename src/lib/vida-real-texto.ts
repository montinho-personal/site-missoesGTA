// Textos do tradutor de carros da vida real, montados só com o que os dados conferidos dizem (docs/27).
import type { GrupoFamosos, GrupoVR } from "./vida-real";

const lista = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`);

/** Marcas mais procuradas primeiro, só as que têm resposta. */
const PROCURADAS = ["Ferrari", "Lamborghini", "Porsche", "Nissan", "McLaren", "BMW", "Mercedes-Benz", "Ford", "Chevrolet", "Dodge", "Toyota", "Honda", "Tesla", "Bugatti", "Audi", "Volkswagen"];

export function exemplosVR(grupos: GrupoVR[], n = 6): string[] {
  const tem = new Map(grupos.filter((g) => g.linhas.length > 0 || g.marcasDoJogo.length > 0).map((g) => [g.marcaReal, g]));
  return PROCURADAS.filter((m) => tem.has(m)).slice(0, n);
}

function respostaDaMarca(g: GrupoVR, jogo: string): string {
  const modelos = g.linhas.filter((l) => l.modeloReal && !l.verificando).slice(0, 4).map((l) => `${l.nomeJogo} (lembra ${l.real})`);
  const marca = g.marcasDoJogo.length ? `Com esse nome, não. No ${jogo}, quem lembra a ${g.marcaReal} é a ${lista(g.marcasDoJogo)}.` : `Com esse nome, não. O ${jogo} usa marcas inventadas.`;
  return modelos.length ? `${marca} Exemplos conferidos em duas fontes: ${lista(modelos)}.` : `${marca} Ainda não temos um modelo específico conferido em duas fontes.`;
}

export function faqVR(grupos: GrupoVR[], jogo: string, famosos: GrupoFamosos[] = []): { q: string; a: string }[] {
  const porMarca = new Map(grupos.map((g) => [g.marcaReal, g]));
  const total = grupos.reduce((s, g) => s + g.linhas.filter((l) => !l.verificando).length, 0);
  const faq: { q: string; a: string }[] = [
    { q: `Quais carros reais estão no ${jogo}?`, a: `Nenhum com o nome de verdade. O ${jogo} usa marcas inventadas, e a imprensa aponta em qual carro real cada uma se inspira. Esta página junta ${total.toLocaleString("pt-BR")} carros em que duas fontes concordam e avisa quais ainda estão em verificação.` },
  ];
  for (const m of PROCURADAS) {
    const g = porMarca.get(m);
    if (g && (g.linhas.length > 0 || g.marcasDoJogo.length > 0) && faq.length < 6) faq.push({ q: `Tem ${m} no ${jogo}?`, a: respostaDaMarca(g, jogo) });
  }
  for (const f of famosos.slice(0, 2)) faq.push({ q: `Tem carro de ${f.obra} no ${jogo}?`, a: `Tem ${f.itens.length === 1 ? "um carro que as fontes ligam" : `${f.itens.length} carros que as fontes ligam`} a ${f.obra}: ${lista(f.itens.map((i) => i.rotulo))}. Nenhum usa o nome do filme: são homenagens, e cada ficha conta onde achar.` });
  const senna = porMarca.get("McLaren")?.linhas.filter((l) => l.modeloReal === "Senna" && !l.verificando) ?? [];
  if (senna.length > 0) faq.push({ q: `Tem o carro do Senna no ${jogo}?`, a: `Do piloto Ayrton Senna, não achamos nenhum em fonte escrita. O que existe é o carro que leva o nome dele: o McLaren Senna, que as fontes dizem ser a inspiração do ${lista(senna.map((l) => l.nomeJogo))}.` });
  faq.push({ q: `Por que o ${jogo} não usa os nomes de verdade?`, a: "A série sempre criou as próprias marcas em vez de licenciar as montadoras. Por isso as semelhanças são apontadas por quem cobre carros e jogos, e muitos modelos misturam mais de um carro real." });
  faq.push({ q: "De onde vêm as equivalências?", a: "De matérias escritas da imprensa de carros e de jogos. Um carro só vale como conferido quando duas fontes dizem a mesma coisa. Quando só uma aponta, ou quando elas discordam, a lista mostra quem disse o quê e marca como em verificação. Vídeo, fórum e rede social não contam." });
  return faq;
}

/** Armas de verdade mais procuradas (pesquisa de 23/12): só vira exemplo ou pergunta a que tem resposta conferida. */
const ARMAS_PROCURADAS: { termo: string; re: RegExp }[] = [
  { termo: "AK-47", re: /AK-47/ }, { termo: "Glock", re: /^Glock/ }, { termo: "Desert Eagle", re: /Desert Eagle/ }, { termo: "AR-15", re: /AR-15/ },
  { termo: "Colt 1911", re: /1911/ }, { termo: "Uzi", re: /Uzi/ }, { termo: "MP5", re: /MP5/ }, { termo: "Beretta", re: /^Beretta/ }, { termo: "Taurus", re: /^Taurus/ }, { termo: "SPAS-12", re: /SPAS-12/ },
];
const linhasDe = (grupos: GrupoVR[], a: (typeof ARMAS_PROCURADAS)[number]) => grupos.flatMap((g) => g.linhas).filter((l) => a.re.test(l.real));

export function exemplosArmasVR(grupos: GrupoVR[], n = 6): string[] {
  return ARMAS_PROCURADAS.filter((a) => linhasDe(grupos, a).length > 0).slice(0, n).map((a) => a.termo);
}

export function faqArmasVR(grupos: GrupoVR[], jogo: string, brasil: string | null = null): { q: string; a: string }[] {
  const total = grupos.reduce((s, g) => s + g.linhas.length, 0);
  const faq: { q: string; a: string }[] = [
    { q: `Quais armas reais estão no ${jogo}?`, a: `Nenhuma com o nome de verdade. O ${jogo} usa fabricantes inventados, e a imprensa de armas e de jogos aponta em qual arma real cada modelo se inspira. Esta página junta ${total.toLocaleString("pt-BR")} modelos em que duas fontes concordam.` },
  ];
  for (const a of ARMAS_PROCURADAS) {
    const ls = linhasDe(grupos, a);
    if (ls.length > 0 && faq.length < 8) faq.push({ q: `Tem ${a.termo} no ${jogo}?`, a: `Com esse nome, não. Segundo as fontes, quem lembra ${ls.length === 1 ? "essa arma é" : "essa família é"} ${lista(ls.slice(0, 4).map((l) => `${l.nomeJogo} (lembra ${l.real})`))}.` });
  }
  if (brasil) faq.push({ q: `Tem arma brasileira no ${jogo}?`, a: brasil });
  faq.push({ q: `Por que o ${jogo} não usa os nomes de verdade?`, a: "A série sempre criou os próprios fabricantes em vez de licenciar marcas de armas. Por isso as semelhanças são apontadas por quem cobre armas e jogos, e alguns modelos misturam mais de uma arma real." });
  faq.push({ q: "De onde vêm as equivalências?", a: "De matérias escritas da imprensa de armas e de jogos. Um modelo só entra quando duas fontes dizem a mesma coisa. Vídeo, fórum, rede social e wiki de fãs não contam, e o que ninguém conferiu fica de fora." });
  return faq;
}
