// Comparador de veículos e de armas: as notas do registro do jogo, lado a lado, até três de cada vez.
// Os números vêm de content/estatisticas/ (gerado por scripts/estatisticas/) e só aparecem com a fonte.
// Nada aqui inventa nota: o que nenhuma fonte dá fica fora do comparador.
import { normalize } from "./search";

export type TipoComparavel = "veiculos" | "armas";
export type Conferencia = "duas_fontes" | "uma_fonte" | "divergem";

export interface ItemComparavel {
  id: string;
  nome: string;
  /** Classe em português (Superesportivo, Pistola...). */
  classe: string;
  /** Notas de 0 a 10, na chave de cada estatística do tipo. */
  notas: Record<string, number>;
  conferencia: Conferencia;
  /** Quando as fontes discordam: a nota de cada uma, por estatística. */
  divergencias?: Record<string, number[]>;
  /** Dados de apoio (preço, tração, pente...), já em português. */
  detalhes: { rotulo: string; valor: string }[];
  fontes: { nome: string; url: string }[];
  /** Outros nomes pelos quais o jogador procura (modelo base, marca). */
  apelidos?: string[];
}

export interface Estatistica { id: string; nome: string; curto: string; ajuda: string }

export const ESTATISTICAS: Record<TipoComparavel, Estatistica[]> = {
  veiculos: [
    { id: "velocidade", nome: "Velocidade", curto: "Velocidade", ajuda: "Velocidade máxima." },
    { id: "aceleracao", nome: "Aceleração", curto: "Aceleração", ajuda: "Quanto ganha velocidade na saída." },
    { id: "asfalto", nome: "Dirigibilidade no asfalto", curto: "Asfalto", ajuda: "Curva e controle na rua." },
    { id: "foraDeEstrada", nome: "Fora de estrada", curto: "Terra", ajuda: "Controle na terra, na areia e no mato." },
    { id: "resistencia", nome: "Resistência", curto: "Resistência", ajuda: "Quanto aguenta batida e tiro." },
  ],
  armas: [
    { id: "dano", nome: "Dano", curto: "Dano", ajuda: "Força de cada disparo." },
    { id: "precisao", nome: "Precisão", curto: "Precisão", ajuda: "Onde o tiro cai em relação à mira." },
    { id: "manejo", nome: "Manejo", curto: "Manejo", ajuda: "Recuo e rapidez para mirar." },
    { id: "alcance", nome: "Alcance", curto: "Alcance", ajuda: "Até onde o tiro ainda acerta com força." },
  ],
};

export const MAX_COMPARAR = 3;

export const fmtNota = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Média das notas que o item tem, com uma casa. Null se faltar alguma estatística do tipo. */
export function media(item: ItemComparavel, tipo: TipoComparavel): number | null {
  const ids = ESTATISTICAS[tipo].map((e) => e.id);
  if (ids.some((id) => typeof item.notas[id] !== "number")) return null;
  return Math.round((ids.reduce((s, id) => s + item.notas[id], 0) / ids.length) * 10) / 10;
}

/** Sem acento, sem apóstrofo ("Dante's" = "dantes") e com o resto da pontuação virando espaço ("FF-50" = "ff 50"). */
const limpar = (s: string) => normalize(s).replace(/['’`´]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9 ]/g, " ");
const chaveDeBusca = (i: ItemComparavel) => limpar([i.nome, i.classe, ...(i.apelidos ?? [])].join(" "));

/** Procura pelo nome, pela classe ou pelo modelo base. Todas as palavras têm de aparecer; nome que começa com o termo vem antes. */
export function buscarItens(itens: ItemComparavel[], q: string, limite = 8): ItemComparavel[] {
  const termos = limpar(q).split(/\s+/).filter(Boolean);
  if (termos.length === 0) return [];
  const pontuados: { i: ItemComparavel; p: number }[] = [];
  for (const i of itens) {
    const chave = chaveDeBusca(i);
    const palavras = chave.split(/\s+/);
    if (!termos.every((t) => palavras.some((w) => w.startsWith(t)) || chave.includes(t))) continue;
    const nome = limpar(i.nome);
    let p = 0;
    if (nome.startsWith(termos[0])) p += 4;
    if (nome.split(/\s+/).some((w) => termos.includes(w))) p += 2;
    if (termos.every((t) => nome.includes(t))) p += 2;
    pontuados.push({ i, p: p - nome.length / 100 });
  }
  return pontuados.sort((a, b) => b.p - a.p || a.i.nome.localeCompare(b.i.nome, "pt-BR")).slice(0, limite).map((x) => x.i);
}

/** Os ids da URL (?c=a,b,c), sem repetidos, só os que existem, no máximo três. */
export function lerEscolhidos(param: string | null | undefined, itens: ItemComparavel[]): string[] {
  const existe = new Set(itens.map((i) => i.id));
  const out: string[] = [];
  for (const id of (param ?? "").split(",").map((s) => s.trim()).filter(Boolean)) {
    if (existe.has(id) && !out.includes(id)) out.push(id);
    if (out.length === MAX_COMPARAR) break;
  }
  return out;
}

export interface Resultado {
  /** Por estatística: os ids com a maior nota (empate leva todos), ou vazio se todos empatam. */
  melhores: Record<string, string[]>;
  /** Frases curtas: "Mais rápido: X". */
  veredito: string[];
}

const FRASE: Record<string, string> = {
  velocidade: "Mais rápido", aceleracao: "Sai mais forte", asfalto: "Faz curva melhor no asfalto", foraDeEstrada: "Melhor na terra", resistencia: "Aguenta mais pancada",
  dano: "Bate mais forte", precisao: "Mais preciso", manejo: "Mais fácil de controlar", alcance: "Acerta mais longe",
};

export function comparar(escolhidos: ItemComparavel[], tipo: TipoComparavel): Resultado {
  const melhores: Record<string, string[]> = {};
  const veredito: string[] = [];
  if (escolhidos.length < 2) return { melhores, veredito };
  for (const e of ESTATISTICAS[tipo]) {
    const comNota = escolhidos.filter((i) => typeof i.notas[e.id] === "number");
    if (comNota.length < 2) { melhores[e.id] = []; continue; }
    const max = Math.max(...comNota.map((i) => i.notas[e.id]));
    const topo = comNota.filter((i) => i.notas[e.id] === max);
    melhores[e.id] = topo.length === comNota.length ? [] : topo.map((i) => i.id);
    if (melhores[e.id].length > 0) veredito.push(`${FRASE[e.id]}: ${topo.map((i) => i.nome).join(" e ")} (${fmtNota(max)})`);
    else veredito.push(`${e.nome}: empate em ${fmtNota(max)}`);
  }
  return { melhores, veredito };
}

/** Quem está na frente numa estatística e por quanto (contra o segundo). Null quando falta nota ou só há um item; `lider` null é empate. */
export function diferenca(escolhidos: ItemComparavel[], estat: string): { lider: ItemComparavel | null; valor: number } | null {
  const ordem = escolhidos.filter((i) => typeof i.notas[estat] === "number").sort((a, b) => b.notas[estat] - a.notas[estat]);
  if (ordem.length < 2) return null;
  const valor = Math.round((ordem[0].notas[estat] - ordem[1].notas[estat]) * 10) / 10;
  return { lider: valor > 0 ? ordem[0] : null, valor };
}

/** Os mais bem avaliados numa estatística (ou na média), para as sugestões de partida. */
export function ranking(itens: ItemComparavel[], tipo: TipoComparavel, estat: string | "media", n = 10, classe?: string): ItemComparavel[] {
  const nota = (i: ItemComparavel) => (estat === "media" ? media(i, tipo) : i.notas[estat]) ?? -1;
  return itens.filter((i) => (!classe || i.classe === classe) && nota(i) >= 0).sort((a, b) => nota(b) - nota(a) || a.nome.localeCompare(b.nome, "pt-BR")).slice(0, n);
}

export function classes(itens: ItemComparavel[]): { nome: string; total: number }[] {
  const m = new Map<string, number>();
  for (const i of itens) m.set(i.classe, (m.get(i.classe) ?? 0) + 1);
  return [...m].map(([nome, total]) => ({ nome, total })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export const conferenciaNome: Record<Conferencia, string> = {
  duas_fontes: "Confere em duas fontes",
  uma_fonte: "Uma fonte só",
  divergem: "Fontes divergem",
};
