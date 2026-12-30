// "Qual é esse carro na vida real?" em qualquer lugar do site (docs/27, seção 7): busca, fichas, artigos e cartões.
// Cada registro é um MODELO do jogo (as versões especiais herdam dele) com uma ou mais leituras de fontes escritas.
// Estado: conferido = duas fontes independentes dizem o mesmo; verificando = uma fonte só ou fontes que discordam (mostra todas);
// sem-fonte = ninguém apontou o carro real, e a tela diz isso. Nunca inventa. Módulo puro.
import { ancoraDaMarca, casaSinonimo, casaTermo, limparVR, termosDaPergunta, type FonteVR, type LinhaVR, type ModeloVR } from "./vida-real";

export interface Leitura { marca: string; modelo: string | null; fontes: FonteVR[] }
export interface ModeloBruto { id: string; nome: string; classe?: string; achar: string[]; leituras: Leitura[]; ref?: string; nota?: string; tambem?: string }
export type EstadoReal = "conferido" | "verificando" | "sem-fonte";
export interface CarroReal {
  id: string; nome: string; classe: string; achar: string[]; leituras: Leitura[]; estado: EstadoReal;
  nota: string | null; tambem: string | null;
  /** Id do comparador, quando este modelo já está no tradutor por marca. */
  ref: string | null;
}

/** Quem repete a base da GTABase conta como a mesma origem (docs/27). */
const MESMA_ORIGEM = ["gtabase.com", "criticalhits.com.br", "beebom.com", "allthings.how", "thetab.com", "gamerant.com"];
export function origemDa(f: FonteVR): string {
  const h = new URL(f.url).hostname.replace(/^www\./, "");
  return MESMA_ORIGEM.includes(h) ? "gtabase.com" : h;
}
export const nomeReal = (l: Leitura) => (l.modelo ? `${l.marca} ${l.modelo}` : l.marca);

/** Junta os registros próprios com os que o tradutor já conferiu (veiculos.json), para o dado morar num lugar só. */
export function montarCarros(brutos: ModeloBruto[], conferidos: ModeloVR[]): CarroReal[] {
  const porId = new Map(conferidos.map((m) => [m.id, m]));
  return brutos.map((b) => {
    const ref = b.ref ? porId.get(b.ref) : undefined;
    const leituras = b.leituras.length > 0 ? b.leituras : ref ? [{ marca: ref.marcaReal, modelo: ref.modeloReal, fontes: ref.fontes }] : [];
    const origens = leituras.length === 1 ? new Set(leituras[0].fontes.map(origemDa)).size : 0;
    const estado: EstadoReal = leituras.length === 0 ? "sem-fonte" : origens >= 2 && leituras[0].modelo ? "conferido" : "verificando";
    return { id: b.id, nome: b.nome, classe: b.classe ?? "", achar: b.achar, leituras, estado, nota: b.nota ?? null, tambem: b.tambem ?? ref?.tambem ?? null, ref: b.ref ?? null };
  });
}

/** "Ferrari SF90 Stradale"; com fontes que discordam, "Dodge Charger R/T 1970 ou Dodge Challenger de primeira geração". */
export const realDe = (c: CarroReal) => c.leituras.map(nomeReal).join(" ou ");

/** Para cartão e lista: uma linha curta, já com o aviso. Sem fonte, não diz nada (a ficha é que explica). */
export const realCurto = (c: CarroReal): string | null => (c.leituras.length === 0 ? null : `${realDe(c)}${c.estado === "verificando" ? " (em verificação)" : ""}`);

const limparTexto = (s: string) => ` ${limparVR(s.replace(/\]\([^)]*\)/g, "] "))} `;

/** Os carros citados num texto. O nome mais comprido ganha: "Coquette D10" não conta também como "Coquette". */
export function carrosDoTexto(texto: string, carros: CarroReal[]): CarroReal[] {
  let t = limparTexto(texto);
  const frases = carros.flatMap((c) => c.achar.map((f) => ({ c, f: ` ${limparVR(f)} ` }))).sort((a, b) => b.f.length - a.f.length);
  const onde = new Map<CarroReal, number>();
  for (const { c, f } of frases) {
    let i = t.indexOf(f);
    while (i >= 0) {
      onde.set(c, Math.min(onde.get(c) ?? Infinity, i));
      t = `${t.slice(0, i)} ${"#".repeat(f.length - 2)} ${t.slice(i + f.length)}`;
      i = t.indexOf(f);
    }
  }
  return [...onde.entries()].sort((a, b) => a[1] - b[1]).map(([c]) => c);
}

export interface TextosDaFicha { kind: string; title: string; reward?: string | null; direct_answer?: string | null; summary?: string | null; body_md?: string | null; steps?: string[] | null; rewardType?: string | null }
/** `principais`: o carro da ficha (título e recompensa). `citados`: os outros que o texto menciona. No artigo só há citados, na ordem em que aparecem. */
export function carrosDaFicha(e: TextosDaFicha, carros: CarroReal[]): { principais: CarroReal[]; citados: CarroReal[] } {
  const resto = [e.direct_answer, e.summary, e.body_md, ...(e.steps ?? [])].filter(Boolean).join(" . ");
  if (e.kind === "guia") return { principais: [], citados: carrosDoTexto(`${e.title} . ${resto}`, carros) };
  const principais = carrosDoTexto(`${e.title} . ${e.reward ?? ""}`, carros);
  return { principais, citados: carrosDoTexto(resto, carros).filter((c) => !principais.includes(c)) };
}

/** A linha do cartão: o carro real do veículo principal da ficha. Com mais de dois carros, fica para a página da ficha. */
export function realDoCartao(e: TextosDaFicha, carros: CarroReal[]): string | null {
  if (e.kind === "guia") return null;
  const nomes = carrosDaFicha(e, carros).principais.map(realCurto).filter((x): x is string => x !== null);
  return nomes.length === 0 || nomes.length > 2 ? null : nomes.join(" e ");
}

/** O que a busca do site baixa: só o que mostra. */
export interface CarroNaBusca { id: string; nome: string; real: string | null; marcas: string[]; estado: EstadoReal; chaves: string[]; url: string | null; titulo: string | null; mais: number }
export function paraBusca(c: CarroReal, fichas: { url: string; title: string }[]): CarroNaBusca {
  return { id: c.id, nome: c.nome, real: c.leituras.length ? realDe(c) : null, marcas: [...new Set(c.leituras.map((l) => l.marca))], estado: c.estado, chaves: c.achar,
    url: fichas[0]?.url ?? null, titulo: fichas[0]?.title ?? null, mais: Math.max(0, fichas.length - 1) };
}

/** Uma letra trocada, a mais ou a menos ("lamborgini", "infernos"). Só em palavra de 5 letras ou mais. */
export function quaseIgual(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let fa = a.length - 1, fb = b.length - 1;
  while (fa >= i && fb >= i && a[fa] === b[fb]) { fa--; fb--; }
  return fa - i <= 0 && fb - i <= 0;
}

const ENCHIMENTO = new Set(["onde", "achar", "encontrar", "encontro", "fica", "ficam", "como", "pegar", "conseguir", "localizacao", "local", "real", "reais", "vida", "nome", "qual", "quais", "que", "e", "na", "em", "um", "uma", "pra", "para", "gta6", "jogo", "verdade", "carros", "motos", "veiculo", "tem", "chama", "chamado", "lembra", "parece", "missao", "missoes", "ficha", "segredo"]);

/**
 * Procura pelo nome do jogo ou da vida real. Todas as palavras têm de casar com o MESMO carro, senão não é busca de carro:
 * "ferrari" e "sf90" acham; "casa do banshee na praia" não.
 */
export function buscarCarros<T extends CarroNaBusca>(carros: T[], q: string): T[] {
  const termos = termosDaPergunta(q).filter((t) => !ENCHIMENTO.has(t));
  if (termos.length === 0 || termos.join("").length < 2) return [];
  const procurar = (casa: (chave: string, palavras: string[], t: string) => boolean) => carros.map((c) => {
    const nome = limparVR(`${c.nome} ${c.chaves.join(" ")}`), real = limparVR(c.real ?? ""), pn = nome.split(" "), pr = real ? real.split(" ") : [];
    let p = 0;
    for (const t of termos) {
      const n = casa(nome, pn, t), r = real !== "" && casa(real, pr, t);
      if (!n && !r) return null;
      p += (pn.includes(t) || pr.includes(t) ? 2 : 1) + (n && r ? 0.5 : 0);
    }
    return { c, p: p + (c.estado === "conferido" ? 0.5 : 0) + (c.url ? 0.75 : 0) };
  }).filter((x): x is { c: T; p: number } => x !== null).sort((a, b) => b.p - a.p || a.c.nome.localeCompare(b.c.nome, "pt-BR")).map((x) => x.c);
  // Palavra de até 3 letras só vale inteira: "cor" não é Corvette, mas "bmw", "rsx" e "gtr" acham.
  const certos = procurar((chave, palavras, t) => (t.length < 4 && !palavras.includes(t) ? casaSinonimo(chave, palavras, t) : casaTermo(chave, palavras, t)));
  return certos.length > 0 ? certos : procurar((_, palavras, t) => palavras.some((w) => quaseIgual(w, t)));
}

/** Marca de verdade que casa com a busca inteira ("ferrari"), para levar à prateleira dela na lista. */
export function marcaDaBusca(achados: CarroNaBusca[], q: string): string | null {
  const termos = termosDaPergunta(q).filter((t) => !ENCHIMENTO.has(t));
  const m = [...new Set(achados.flatMap((c) => c.marcas))].find((x) => { const c = limparVR(x), p = c.split(" "); return termos.every((t) => casaTermo(c, p, t) || p.some((w) => quaseIgual(w, t))); });
  return m ?? null;
}

/** Os modelos que o tradutor por marca ainda não tinha, no formato de linha dele. Sem fonte não vira linha. */
export function linhasDosCarros(carros: CarroReal[], fichasDe: (c: CarroReal) => string[]): LinhaVR[] {
  return carros.filter((c) => !c.ref && c.leituras.length > 0).map((c) => ({
    id: c.id, nomeJogo: c.nome, classe: c.classe, marcaReal: c.leituras[0].marca, modeloReal: c.leituras[0].modelo, real: nomeReal(c.leituras[0]),
    divergencia: null, tambem: c.tambem, fontes: c.leituras[0].fontes, fichas: fichasDe(c), semNotas: true,
    verificando: c.estado === "verificando", outras: c.leituras.slice(1).map((l) => ({ real: nomeReal(l), fontes: l.fontes })), busca: [...c.achar, ...c.leituras.slice(1).map(nomeReal)],
  }));
}

/** O endereço da lista já no carro ou na marca. */
export const linkDaLista = (game: string, c?: { leituras: Leitura[] } | null) => `/${game}/carros-da-vida-real/${c?.leituras[0] ? `#${ancoraDaMarca(c.leituras[0].marca)}` : ""}`;

/** Pergunta que muita gente faz, respondida na ficha do carro. Quando as fontes divergem, a resposta cita as duas e avisa. */
export function faqDoCarroReal(principais: CarroReal[], ehVeiculo: boolean): { q: string; a: string }[] {
  if (!ehVeiculo || principais.length > 2) return [];
  return principais.filter((c) => c.leituras.length > 0).map((c) => {
    const quem = (l: Leitura) => l.fontes.map((f) => f.nome).join(" e ");
    const a = c.estado === "conferido" ? `Lembra: ${realDe(c)}, segundo mais de uma fonte. É semelhança apontada pela imprensa: a Rockstar não confirma.`
      : c.leituras.length > 1 ? `As fontes não concordam: ${c.leituras.map((l) => `${nomeReal(l)} (${quem(l)})`).join(" ou ")}. Ainda estamos verificando.`
      : `Por enquanto, a indicação é ${realDe(c)} (${quem(c.leituras[0])}). Ainda estamos verificando.`;
    return { q: `Qual é o ${c.nome} na vida real?`, a };
  });
}
