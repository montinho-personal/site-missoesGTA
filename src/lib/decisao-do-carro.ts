// "Já tenho os dois: qual ficar, qual registrar, qual vender?" (pedido do dono, 30/12/2026).
// Só decide com nota ou preço de fonte. Faltou preço de um deles, ou as faixas se cruzam: diz isso em vez de escolher. Módulo puro.
import { fmtNota, media, type ItemComparavel, type TipoComparavel } from "./comparador";
import { custoTexto, usd, type Custo, type CustosDoCarro } from "./custos";

export interface Resposta { id: "ficar" | "registrar" | "vender"; pergunta: string; escolhido: string | null; frase: string; /** O preço de cada um, uma linha por carro. */ valores?: string }

const nomes = (l: string[]) => l.join(", ").replace(/, ([^,]*)$/, " e $1");
const certeza = (c: Custo) => (c.fontes < 2 ? " (uma fonte só, em verificação)" : "");

function porPreco(itens: ItemComparavel[], custos: Record<string, CustosDoCarro | null | undefined>, campo: "registro" | "venda"): Omit<Resposta, "id" | "pergunta"> {
  const com = itens.map((i) => ({ i, c: custos[i.id]?.[campo] ?? null }));
  const oque = campo === "registro" ? "o registro" : "a venda";
  const sem = com.filter((x) => !x.c);
  const valores = com.filter((x): x is { i: ItemComparavel; c: Custo } => x.c !== null);
  const lista = valores.map((x) => `${x.i.nome}: ${custoTexto(x.c)}${certeza(x.c)}`).join("\n") || undefined;
  if (sem.length > 0) return { escolhido: null, frase: `Ainda não achamos fonte com ${oque} de ${nomes(sem.map((x) => x.i.nome))}.`, valores: lista };
  const [a, b] = [...valores].sort((x, y) => (campo === "registro" ? x.c.min - y.c.min : y.c.max - x.c.max));
  if (a.c.min === b.c.min && a.c.max === b.c.max) return { escolhido: null, frase: "Dá no mesmo.", valores: lista };
  const claro = campo === "registro" ? a.c.max < b.c.min : a.c.min > b.c.max;
  if (!claro) return { escolhido: null, frase: `As fontes não fecham ${oque}, então não cravamos.`, valores: lista };
  const dif = campo === "registro" ? b.c.min - a.c.max : a.c.min - b.c.max;
  return { escolhido: a.i.id, frase: `${usd(dif)} ${campo === "registro" ? "mais barato" : "a mais"} que ${b.i.nome}.`, valores: lista };
}

export function decidir(itens: ItemComparavel[], tipo: TipoComparavel, custos: Record<string, CustosDoCarro | null | undefined>): Resposta[] {
  if (tipo !== "veiculos" || itens.length < 2) return [];
  const m = itens.map((i) => ({ i, n: media(i, tipo) })).filter((x): x is { i: ItemComparavel; n: number } => x.n !== null).sort((a, b) => b.n - a.n);
  const ficar: Resposta = { id: "ficar", pergunta: "Qual ficar pra dirigir?", escolhido: null, frase: "Faltam notas para dizer." };
  if (m.length === itens.length) {
    if (m[0].n === m[1].n) ficar.frase = `Empate na média das notas (${fmtNota(m[0].n)}). Decida pelo que você mais usa: estrada, terra ou fuga.`;
    else { ficar.escolhido = m[0].i.id; ficar.frase = `Média das notas ${fmtNota(m[0].n)}, contra ${fmtNota(m[1].n)} de ${m[1].i.nome}.`; }
  }
  return [
    ficar,
    { id: "registrar", pergunta: "Qual é mais barato registrar?", ...porPreco(itens, custos, "registro") },
    { id: "vender", pergunta: "Qual vender?", ...porPreco(itens, custos, "venda") },
  ];
}

/** Da mesma classe dos escolhidos, quem passa do melhor deles no que a pessoa procura. Vazio = ela já tem o topo. */
export function sugestoesMelhores(escolhidos: ItemComparavel[], itens: ItemComparavel[], tipo: TipoComparavel, estat: string, n = 3): { item: ItemComparavel; nota: number; ganho: number }[] {
  const nota = (i: ItemComparavel) => (estat === "media" ? media(i, tipo) : i.notas[estat]) ?? null;
  const minhas = escolhidos.map(nota).filter((x): x is number => x !== null);
  if (minhas.length === 0) return [];
  const topo = Math.max(...minhas), classes = new Set(escolhidos.map((i) => i.classe)), ids = new Set(escolhidos.map((i) => i.id));
  return itens.filter((i) => classes.has(i.classe) && !ids.has(i.id)).map((item) => ({ item, nota: nota(item) ?? -1 })).filter((x) => x.nota > topo)
    .sort((a, b) => b.nota - a.nota || a.item.nome.localeCompare(b.item.nome, "pt-BR")).slice(0, n)
    .map((x) => ({ ...x, ganho: Math.round((x.nota - topo) * 10) / 10 }));
}
