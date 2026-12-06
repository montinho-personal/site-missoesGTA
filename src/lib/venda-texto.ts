// Textos da calculadora de venda de carros. Tudo sai dos dados (catálogo + fichas): nenhuma frase afirma mecânica que não esteja numa ficha publicada.
import { fmtDinheiro } from "./dinheiro";
import { fmtFaixa, type Veiculo } from "./veiculos";
import { ranquear } from "./venda";

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function resumoDaVenda(vs: Veiculo[]) {
  const comVenda = ranquear(vs, "venda");
  const comOsDois = comVenda.filter((v) => v.registro);
  const datas = comVenda.map((v) => v.atualizado).filter(Boolean).sort();
  return {
    total: vs.length, comVenda: comVenda.length, maior: comVenda[0] ?? null, menor: comVenda.at(-1) ?? null,
    umaFonte: comVenda.filter((v) => v.venda!.umaFonte).length,
    comOsDois: comOsDois.length,
    /** Veículos em que registrar custa mais do que a venda rende, segundo as fichas. */
    registroMaior: comOsDois.filter((v) => v.registro!.max > v.venda!.max),
    naoVoltam: comVenda.filter((v) => v.voltaAAparecer === false).length,
    atualizado: datas.at(-1) ?? null,
  };
}

/** O que o arquivo sabe e o que não sabe sobre vender carros. Cada item cita as fichas de onde saiu. */
export const mecanicas: { sabemos: { texto: string; fichas: string[] }[]; naoSabemos: string[] } = {
  sabemos: [
    { texto: "Dá para vender veículos a compradores do jogo: as fichas citam o Moses, em Port Gellhorn, e o Randy, em Vice City.", fichas: ["gta6-vamos-moses", "gta6-infernus"] },
    { texto: "O valor muda com o estado do carro. A ficha do Vamos fala em valor de base, e a do Schafter em valor com o carro em bom estado.", fichas: ["gta6-vamos-moses", "gta6-casa-guardia"] },
    { texto: "Para a entrega ao Randy, as fichas mandam consertar antes no posto em frente à oficina. Uma fonte fala em bônus de US$ 10.000 por carro inteiro.", fichas: ["gta6-rsx", "gta6-infernus"] },
    { texto: "Vender e registrar são caminhos diferentes: registrar é pagar para ficar com o carro. Em alguns casos o registro custa mais do que o carro vale na venda.", fichas: ["gta6-tunel-prisao", "gta6-0017"] },
    { texto: "Veículo de destaque vendido pode não voltar a aparecer no esconderijo.", fichas: ["gta6-sound4sound"] },
    { texto: "Um guia cita tempo de espera entre uma venda e outra.", fichas: ["gta6-0019"] },
  ],
  naoSabemos: [
    "Quanto cada tipo de dano tira do valor. Nenhuma ficha dá fórmula nem porcentagem.",
    "Quanto custa o conserto em cada lugar.",
    "De quanto é a espera entre vendas e se existe limite por dia.",
    "Se modificações mudam o valor de venda.",
    "Se carro com rastreador avançado pode ser vendido fora da lista do Randy.",
  ],
};

export function faqDaVenda(vs: Veiculo[]): { q: string; a: string }[] {
  const r = resumoDaVenda(vs);
  const out: { q: string; a: string }[] = [
    { q: "Dá para vender carros no GTA 6?", a: "Dá. As fichas do arquivo citam dois compradores: o Moses, na oficina de Port Gellhorn, do Capítulo 2 em diante, e o Randy, em Vice City, que compra os carros da lista de pedidos dele. Um guia cita também as lojas Pay 'N' Spray." },
  ];
  if (r.maior) out.push({ q: "Qual carro vale mais para vender no GTA 6?", a: `Entre os ${plural(r.comVenda, "veículo", "veículos")} com valor de venda nas nossas fichas, o maior é ${r.maior.nome}, com ${fmtFaixa(r.maior.venda!, fmtDinheiro)}${r.maior.venda!.umaFonte ? ", segundo uma fonte só" : ""}. Não é o mais valioso do jogo inteiro: é o maior entre os que conseguimos conferir.` });
  out.push({ q: "Vale a pena consertar o carro antes de vender?", a: "Depende de três números: quanto pagam pelo carro do jeito que está, quanto pagariam por ele consertado e quanto custa o conserto. As fichas dizem que o estado muda o valor, mas nenhuma dá a fórmula. Por isso a calculadora compara os dois cenários com os valores que você vê no jogo e mostra até quanto o conserto pode custar." });
  if (r.registroMaior.length) out.push({ q: "Precisa registrar o carro antes de vender?", a: `Nenhuma ficha diz que precisa. Registrar é pagar para ficar com o carro, e nem sempre compensa: em ${plural(r.registroMaior.length, "veículo do arquivo", "veículos do arquivo")} o registro custa mais do que a venda rende (por exemplo, ${r.registroMaior[0].nome}: registro de ${fmtDinheiro(r.registroMaior[0].registro!.max)} e venda de ${fmtDinheiro(r.registroMaior[0].venda!.max)}).` });
  out.push({ q: "Existe limite para vender carros?", a: "Um guia do arquivo cita tempo de espera entre uma venda e outra, sem dizer de quanto. Enquanto esse número não for confirmado, a calculadora não multiplica vendas: cada negócio conta uma vez." });
  out.push({ q: "Vale mais vender ou guardar um carro raro?", a: `Não existe resposta só de dinheiro. A calculadora mostra quanto entra no bolso, se a ficha diz que o carro volta a aparecer e quanto custa o registro para ficar com ele. ${r.naoVoltam > 0 ? `Em ${plural(r.naoVoltam, "veículo com valor de venda", "veículos com valor de venda")}, a ficha diz que ele não volta. ` : ""}O peso de gostar do carro é seu: isso a gente não transforma em número.` });
  out.push({ q: "Os valores desta calculadora são garantidos?", a: `Não. São valores relatados nas fontes de cada ficha, e ${r.umaFonte} dos ${r.comVenda} vêm de uma fonte só. O jogo pode pagar diferente conforme o estado do carro. Qualquer número pode ser trocado por aquele que você viu na tela do jogo.` });
  out.push({ q: "A calculadora lê a minha conta ou o meu save?", a: "Não. Tudo o que você digita fica só no seu aparelho. O site não pede a conta da Rockstar, não lê o jogo e não sabe o seu saldo: o que aparece é o que você anotou." });
  return out;
}
