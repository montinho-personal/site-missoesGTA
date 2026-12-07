// Corre Fora do Radar: localizador de missões secretas, encontros e eventos (docs/24).
// Mesma regra de ouro das outras ferramentas: NADA é digitado à mão. Cada "corre" é uma ficha publicada, com o mesmo id
// dos cofres, da calculadora de dinheiro, do Faro de Grana e do aplicativo. Corrigir a ficha corrige a ferramenta.
// TypeScript puro. "null" significa "a ficha não diz" e nunca vira "não", "sim" nem zero.
import MiniSearch from "minisearch";
import { extrairCodigos } from "./cofres";
import { lerRepetivel } from "./dinheiro-atividades";
import { tiposDoAchado } from "./grana";
import { catalogoDeVeiculos } from "./veiculos-catalogo";
import { disponibilidade, oQueLibera, type Condicao, type Disponibilidade, type Personagem, type Progresso, type Situacao } from "./disponibilidade";
import type { PinPrecision, SpoilerLevel, VerificationStatus } from "./types";

/**
 * O que a atividade é. Classificação do site, por regra fixa sobre a ficha (etiquetas, título e condições):
 * missão = a ficha chama de missão ou trabalho; roubo = assalto a loja; evento = aparece de forma aleatória;
 * encontro = alguém ou algo num lugar; atividade = o resto da categoria de missões secretas.
 */
export type TipoDeCorre = "missao" | "roubo" | "evento" | "encontro" | "atividade";
export const tipoDeCorreInfo: Record<TipoDeCorre, { nome: string; plural: string; slug: string; icone: string; porque: string }> = {
  missao: { nome: "Missão secundária", plural: "Missões secundárias", slug: "missoes-secundarias", icone: "flag", porque: "a ficha descreve como missão ou trabalho, com começo e fim." },
  roubo: { nome: "Roubo", plural: "Roubos", slug: "roubos", icone: "lock", porque: "assalto a loja ou a caixa, feito em exploração livre." },
  evento: { nome: "Evento aleatório", plural: "Eventos aleatórios", slug: "eventos-aleatorios", icone: "radar", porque: "a ficha diz que aparece de forma aleatória: não está lá em toda visita." },
  encontro: { nome: "Encontro", plural: "Encontros", slug: "encontros", icone: "users", porque: "alguém ou alguma coisa que você encontra num lugar do mapa." },
  atividade: { nome: "Atividade secreta", plural: "Atividades secretas", slug: "atividades-secretas", icone: "compass", porque: "está na categoria de missões secretas, e a ficha não diz se é missão, evento ou encontro." },
};
export type Premio = "dinheiro" | "arma" | "veiculo" | "item";
export const premioInfo: Record<Premio, { nome: string; icone: string }> = {
  dinheiro: { nome: "Dinheiro", icone: "cash" }, arma: { nome: "Arma", icone: "target" }, veiculo: { nome: "Veículo", icone: "car" }, item: { nome: "Item ou colecionável", icone: "star" },
};

export interface FichaDeCorre {
  id: string; app_ref?: string | null; kind: string; title: string; direct_answer: string; body_md: string; steps: string[]; tags: string[]; common_mistakes?: string[];
  reward: string | null; reward_value?: number | null; reward_type: string | null; repeatable: string | null; missable: string | null;
  chapter: number; progress_required: string | null; character_req: string | null; requirements: string | null; conditions: string | null;
  location_text: string | null; landmark: string | null; pin_precision: PinPrecision | null;
  verification_status: VerificationStatus; spoiler_level: SpoilerLevel; last_verified_on: string | null; game_version: string | null; updated_at: string;
  region_slug: string | null; region_name: string | null; game_slug: string; category_slug: string; slug: string;
}

export interface Corre {
  id: string; url: string; titulo: string; resposta: string; tipo: TipoDeCorre;
  regiao: string | null; regiaoNome: string | null; capitulo: number; progresso: string | null;
  personagem: string | null; requisitos: string | null; condicoes: string | null; onde: string | null; referencia: string | null; precisao: PinPrecision | null;
  /** true = a ficha diz que não há ponto fixo (evento aleatório ou local variável). Nunca vira pino exato. */
  localVariavel: boolean;
  recompensa: string | null; valor: number | null; premios: Premio[];
  repete: boolean | null; repeteTexto: string | null; perdivel: boolean | null; perdivelTexto: string | null;
  erros: string[]; passos: string[];
  selo: VerificationStatus; spoiler: SpoilerLevel; conferidoEm: string | null; versao: string | null; atualizado: string;
  tags: string[]; temCodigo: boolean; ehAchado: boolean; veiculos: string[]; appRef: string | null;
  /** O requisito em forma de regra, montado só com o que a ficha registra. */
  requisito: Condicao;
}

const semNa = (t: string | null | undefined) => (t && t.trim().toLowerCase() !== "n/a" ? t.trim() : null);
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const ETIQUETAS: Record<Exclude<TipoDeCorre, "atividade">, string[]> = {
  missao: ["missao", "missão", "missão secreta", "missao secreta", "strangers and freaks"], roubo: ["roubo"], evento: ["random", "event"], encontro: ["encounter"],
};
const temEtiqueta = (f: Pick<FichaDeCorre, "tags">, lista: string[]) => f.tags.some((t) => lista.includes(t.toLowerCase()));

/** A ficha é um corre? Categoria de missões secretas, ou etiqueta/título de missão, roubo, evento ou encontro. Guia e ficha desmentida não entram. */
export function ehCorre(f: Pick<FichaDeCorre, "kind" | "verification_status" | "category_slug" | "tags" | "title">): boolean {
  if (f.kind === "guia" || f.verification_status === "desmentido") return false;
  return f.category_slug === "missoes-secretas" || Object.values(ETIQUETAS).some((l) => temEtiqueta(f, l)) || /\bmiss[aã]o\b/i.test(f.title);
}
export function tipoDoCorre(f: Pick<FichaDeCorre, "tags" | "title" | "conditions" | "missable">): TipoDeCorre {
  // "Sim: a missão some quando…": a própria ficha chama de missão no campo de perda.
  if (temEtiqueta(f, ETIQUETAS.missao) || /\bmiss[aã]o\b|^trabalhos? /i.test(f.title) || /^sim: a miss[aã]o\b/i.test(f.missable ?? "")) return "missao";
  if (temEtiqueta(f, ETIQUETAS.roubo)) return "roubo";
  if (temEtiqueta(f, ETIQUETAS.evento) || /^evento aleat/i.test(f.conditions ?? "")) return "evento";
  if (temEtiqueta(f, ETIQUETAS.encontro)) return "encontro";
  return "atividade";
}

/**
 * Dependências entre atividades. Cada linha só vale enquanto a ficha disser isso com as próprias palavras:
 * `prova` precisa estar no campo de progresso da ficha (um teste confere). Sem a prova, a dependência some sozinha.
 */
export const DEPENDENCIAS: { ficha: string; exige: string; prova: string }[] = [
  { ficha: "gta6-richardson", exige: "gta6-yasmani-joias", prova: "depois dos trabalhos de joalheria do Yasmani" },
  { ficha: "gta6-covgari", exige: "gta6-yasmani-joias", prova: "depois dos trabalhos de joalheria do Yasmani" },
  { ficha: "gta6-casa-de-empeno", exige: "gta6-yasmani-joias", prova: "depois dos trabalhos de joalheria do Yasmani" },
  { ficha: "gta6-joalherias-decor", exige: "gta6-yasmani-joias", prova: "depois dos trabalhos de joalheria do Yasmani" },
];

/** Lê o campo "Personagem" da ficha. Quando a própria ficha põe a informação em dúvida ("segundo uma fonte"), vira condição a conferir. */
export function lerPersonagem(texto: string | null): Condicao | null {
  const t = semNa(texto); if (!t) return null;
  const n = norm(t);
  const incerto = /uma fonte|segundo|gravac|nao esta confirmado/.test(n);
  if (/^jason e lucia/.test(n) && !incerto) return { tipo: "personagem", quem: ["jason", "lucia"], juntos: true };
  const quem: Personagem[] = /^jason ou lucia/.test(n) ? ["jason", "lucia"] : /^jason\b/.test(n) ? ["jason"] : /^lucia\b/.test(n) ? ["lucia"] : [];
  if (quem.length === 1 && !incerto && n.replace(/[^a-z]/g, "") === quem[0]) return { tipo: "personagem", quem };
  return { tipo: "confira", texto: `Personagem: ${t}` };
}
/** O que sobra do campo de progresso depois de tirar "A partir do Capítulo N": é condição da história, que só o jogador confere. */
const restoDoProgresso = (texto: string | null) => {
  const t = semNa(texto); if (!t) return null;
  return /^(a partir do )?cap[ií]tulo \d+\.?$/i.test(t.trim()) ? null : t;
};

export function requisitoDaFicha(f: Pick<FichaDeCorre, "id" | "chapter" | "progress_required" | "character_req" | "requirements" | "conditions">, nomes: Map<string, string> = new Map()): Condicao {
  const partes: Condicao[] = [];
  const cap = Number(f.chapter) || 0;
  if (cap > 0) partes.push({ tipo: "capitulo", min: cap });
  const deps = DEPENDENCIAS.filter((d) => d.ficha === f.id && (f.progress_required ?? "").includes(d.prova) && nomes.has(d.exige));
  for (const d of deps) partes.push({ tipo: "atividade", id: d.exige, nome: nomes.get(d.exige)! });
  const resto = restoDoProgresso(f.progress_required);
  // A dependência já diz o "depois de"; o que sobra do texto só entra quando não há dependência que o explique.
  if (resto && deps.length === 0) partes.push({ tipo: "confira", texto: resto });
  const pers = lerPersonagem(f.character_req); if (pers) partes.push(pers);
  const req = semNa(f.requirements); if (req) partes.push({ tipo: "confira", texto: `Leve: ${req.replace(/^leve:\s*/i, "")}` });
  const cond = semNa(f.conditions); if (cond) partes.push({ tipo: "confira", texto: cond });
  return partes.length === 0 ? { tipo: "desconhecido" } : partes.length === 1 ? partes[0] : { tipo: "todas", de: partes };
}

/** Arma citada no campo "Recompensa" da ficha. */
const ARMA = /\b(arma|escopeta|rifle|pistola|rev[oó]lver|submetralhadora|faca|arp[aã]o|snap gun)\b/i;
const pesoSelo: Record<VerificationStatus, number> = { testado: 0, confirmado: 1, provavel: 2, nao_verificado: 3, desmentido: 4 };
const simNao = (t: string | null) => { const n = norm(t ?? "").trim(); return n.startsWith("sim") ? true : n.startsWith("nao") ? false : null; };

/** Monta o catálogo a partir das fichas publicadas. */
export function montarCorres(fichas: FichaDeCorre[]): Corre[] {
  const dentro = fichas.filter(ehCorre);
  const nomes = new Map(dentro.map((f) => [f.id, f.title]));
  const out = dentro.map((f): Corre => {
    const tipo = tipoDoCorre(f);
    const veiculos = catalogoDeVeiculos.filter((v) => v.ficha === f.id).map((v) => v.id);
    const achado = tiposDoAchado(f).length > 0;
    const valor = typeof f.reward_value === "number" && f.reward_value > 0 ? Math.round(f.reward_value) : null;
    const tags = f.tags.map((t) => t.toLowerCase());
    const premios: Premio[] = [];
    if (achado || valor !== null) premios.push("dinheiro");
    if (tags.includes("arma") || ARMA.test(f.reward ?? "")) premios.push("arma");
    if (veiculos.length > 0 || tags.includes("veiculo")) premios.push("veiculo");
    if (tags.includes("colecionavel")) premios.push("item");
    return {
      id: f.id, url: `/${f.game_slug}/${f.category_slug}/${f.slug}/`, titulo: f.title, resposta: f.direct_answer, tipo,
      regiao: f.region_slug, regiaoNome: f.region_name, capitulo: Number(f.chapter) || 0, progresso: semNa(f.progress_required),
      personagem: semNa(f.character_req), requisitos: semNa(f.requirements), condicoes: semNa(f.conditions), onde: semNa(f.location_text), referencia: semNa(f.landmark), precisao: f.pin_precision,
      localVariavel: tipo === "evento" || /sem local fixo|aleat[oó]rio/i.test(f.location_text ?? ""),
      recompensa: semNa(f.reward), valor, premios,
      repete: lerRepetivel(f.repeatable), repeteTexto: semNa(f.repeatable), perdivel: simNao(semNa(f.missable)), perdivelTexto: semNa(f.missable),
      erros: f.common_mistakes ?? [], passos: f.steps,
      selo: f.verification_status, spoiler: f.spoiler_level, conferidoEm: f.last_verified_on, versao: f.game_version, atualizado: f.updated_at,
      tags: f.tags, temCodigo: extrairCodigos(f.body_md).length > 0, ehAchado: achado, veiculos, appRef: f.app_ref ?? null,
      requisito: requisitoDaFicha(f, nomes),
    };
  });
  return out.sort((a, b) => pesoSelo[a.selo] - pesoSelo[b.selo] || a.titulo.localeCompare(b.titulo, "pt-BR"));
}

// ---------- Busca ----------
// Como o jogador descreve x como a ficha escreve. Muitas vezes ele não sabe o nome: descreve o que viu.
const SINONIMOS = [
  ["missao", "missoes", "mission", "missions", "quest", "trabalho", "trabalhos", "servico", "bico"],
  ["evento", "eventos", "event", "events", "aleatorio", "aleatorios", "random"],
  ["encontro", "encontros", "encounter", "encounters", "estranho", "estranhos", "doidos", "stranger", "strangers", "freaks"],
  ["roubo", "roubos", "assalto", "assaltos", "robbery", "heist", "assaltar", "roubar"],
  ["noite", "madrugada", "night", "escuro"],
  ["estrada", "rodovia", "acostamento", "pista", "highway", "road"],
  ["praia", "beach", "areia"],
  ["bar", "taverna", "tavern", "boteco"],
  ["cabana", "barraco", "casebre", "cabin", "shack"],
  ["policia", "policial", "policiais", "cops", "cop", "police", "tira", "tiras"],
  ["cachorro", "cao", "dog"],
  ["urso", "bear"], ["vaca", "cow"], ["tubarao", "shark"],
  ["aviao", "plane", "queda", "crash"],
  ["barco", "lancha", "boat", "jet", "ski"],
  ["carro", "veiculo", "car", "vehicle", "nave"],
  ["arma", "armas", "weapon", "gun", "escopeta", "shotgun", "revolver", "rifle", "arpao"],
  ["dinheiro", "grana", "money", "cash", "recompensa"],
  ["joia", "joias", "joalheria", "jewelry", "relogio", "watch"],
  ["bebado", "drunk", "marinheiro"],
  ["cacador", "cacadores", "hunter", "hunters", "caca", "cacada", "manhunt"],
  ["motel", "hotel"], ["ilha", "island", "key"],
  ["pelado", "nu", "naked"], ["lutador", "luta", "briga", "fight", "fighter"],
  ["motorista", "driver", "passageiro", "carona", "passenger"],
  ["perdivel", "perdiveis", "missable", "perder"],
  ["furacao", "hurricane", "tempestade"], ["banheiro", "privada", "vaso", "flush", "flushers"],
];
const SIN = new Map<string, string[]>();
for (const g of SINONIMOS) for (const w of g) SIN.set(w, [...new Set([...(SIN.get(w) ?? []), ...g])]);
const PARADA = new Set(["de", "do", "da", "dos", "das", "o", "a", "os", "as", "em", "no", "na", "nos", "nas", "num", "numa", "um", "uma", "e", "gta", "6", "vi", "para", "pra", "que", "com", "perto", "qual", "onde", "fica", "tem", "como", "fazer", "achar", "encontrar", "the", "of", "in", "apareceu", "aparece", "depois", "da", "eu"]);
/** Palavras que valem para o catálogo inteiro: sozinhas, mostram tudo em vez de filtrar. */
const GENERICAS = new Set(["missao", "missoes", "mission", "missions", "secreta", "secretas", "secreto", "secret", "hidden", "oculta", "ocultas", "escondida", "escondidas", "secundaria", "secundarias", "side", "atividade", "atividades", "lista", "todas"]);

interface Doc { id: string; titulo: string; tipo: string; regiao: string; onde: string; recompensa: string; quem: string; quando: string; tags: string; resposta: string }
const paraDoc = (c: Corre): Doc => ({
  id: c.id, titulo: c.titulo, tipo: tipoDeCorreInfo[c.tipo].nome, regiao: c.regiaoNome ?? "", onde: [c.onde, c.referencia].filter(Boolean).join(" "),
  recompensa: [c.recompensa, ...c.premios.map((p) => premioInfo[p].nome)].filter(Boolean).join(" "), quem: c.personagem ?? "", quando: [c.condicoes, c.progresso].filter(Boolean).join(" "), tags: c.tags.join(" "), resposta: c.resposta,
});
export function indiceDeCorres(cs: Corre[]) {
  const ms = new MiniSearch<Doc>({
    fields: ["titulo", "tipo", "regiao", "onde", "recompensa", "quem", "quando", "tags", "resposta"], storeFields: ["id"],
    tokenize: (t) => norm(t).split(/[^a-z0-9]+/).filter(Boolean), processTerm: (t) => (PARADA.has(t) ? null : t),
    searchOptions: { boost: { titulo: 4, tags: 2.5, regiao: 2, onde: 2, recompensa: 1.5, tipo: 1.5, quando: 1.5 }, prefix: true, fuzzy: (t) => (t.length > 3 && !/^\d+$/.test(t) ? 0.25 : false), combineWith: "OR" },
  });
  ms.addAll(cs.map(paraDoc));
  return ms;
}
export function expandirBuscaDeCorre(q: string) {
  const palavras = norm(q).split(/[^a-z0-9]+/).filter((w) => w && !PARADA.has(w));
  const especificas = palavras.filter((w) => !GENERICAS.has(w));
  const originais = especificas.length ? especificas : palavras;
  const extra = new Set<string>();
  for (const w of originais) for (const s of SIN.get(w) ?? []) if (!originais.includes(s)) extra.add(s);
  return { originais, todos: [...originais, ...extra].join(" "), soGenericas: especificas.length === 0 && palavras.length > 0 };
}
/** Ids do mais para o menos relevante, com as palavras que casaram. null = mostrar tudo ("missões secretas" é o catálogo inteiro). */
export function buscarCorres(ms: MiniSearch<Doc>, q: string): { id: string; casou: string[] }[] | null {
  const { originais, todos, soGenericas } = expandirBuscaDeCorre(q);
  if (originais.length === 0 || soGenericas) return null;
  const res = ms.search(todos, { boostTerm: (t) => (originais.some((o) => t.startsWith(o) || o.startsWith(t)) ? 2 : 0.5) });
  if (res.length === 0) return [];
  const topo = res[0].score;
  // Resultado que só casou "por parecido" (erro de digitação) precisa cobrir pelo menos metade das palavras: uma palavra parecida numa frase de três é ruído, não achado.
  const cobre = (r: { queryTerms: string[] }) => originais.filter((o) => r.queryTerms.includes(o)).length * 2 >= originais.length;
  return res.map((r) => ({ id: String(r.id), score: r.score, parecido: cobre(r), casou: originais.filter((o) => r.terms.some((t) => t.startsWith(o) || o.startsWith(t) || (SIN.get(o) ?? []).includes(t))) }))
    .filter((r) => (r.casou.length > 0 || r.parecido) && (r.score >= topo * 0.15 || r.casou.length === originais.length)).map(({ id, casou }) => ({ id, casou }));
}

// ---------- Filtros (só o que as fichas sustentam) ----------
export interface FiltroDeCorre { tipo?: TipoDeCorre; regiao?: string; premio?: Premio; repete?: "sim" | "nao"; personagem?: Personagem; perdivel?: boolean; situacao?: Situacao }
/** "A ficha não diz" nunca é lido como "não". Personagem: fica quem pede aquele personagem ou não registra personagem nenhum. */
export function filtrarCorres(cs: Corre[], f: FiltroDeCorre, sit?: (c: Corre) => Situacao): Corre[] {
  return cs.filter((c) => (!f.tipo || c.tipo === f.tipo) && (!f.regiao || c.regiao === f.regiao) && (!f.premio || c.premios.includes(f.premio))
    && (!f.repete || (f.repete === "sim" ? c.repete === true : c.repete === false)) && (!f.perdivel || c.perdivel === true)
    && (!f.personagem || norm(c.personagem ?? "").includes(f.personagem)) && (!f.situacao || !sit || sit(c) === f.situacao));
}
export function opcoesDeCorre(cs: Corre[]) {
  const conta = <K extends string>(ks: (K | null)[]) => { const m = new Map<K, number>(); for (const k of ks) if (k) m.set(k, (m.get(k) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  const regioes = new Map<string, { slug: string; nome: string; total: number }>();
  for (const c of cs) if (c.regiao && c.regiaoNome) { const r = regioes.get(c.regiao) ?? { slug: c.regiao, nome: c.regiaoNome, total: 0 }; r.total++; regioes.set(c.regiao, r); }
  return {
    tipos: conta(cs.map((c) => c.tipo)), premios: conta(cs.flatMap((c) => c.premios)), regioes: [...regioes.values()].sort((a, b) => b.total - a.total),
    capitulos: [...new Set(cs.map((c) => c.capitulo).filter((n) => n > 0))].sort((a, b) => a - b),
    repetem: cs.filter((c) => c.repete === true).length, unicos: cs.filter((c) => c.repete === false).length, perdiveis: cs.filter((c) => c.perdivel === true).length,
    jason: cs.filter((c) => norm(c.personagem ?? "").includes("jason")).length, lucia: cs.filter((c) => norm(c.personagem ?? "").includes("lucia")).length,
  };
}
export const MIN_POR_RECORTE = 3;
/** Tipos com gente suficiente para ter página própria. "Atividade secreta" é o resto sem classificação: não vira página. */
export const tiposComPagina = (cs: Corre[]) => opcoesDeCorre(cs).tipos.filter(([t, n]) => t !== "atividade" && n >= MIN_POR_RECORTE).map(([t, n]) => ({ tipo: t, total: n, ...tipoDeCorreInfo[t] }));
export const regioesComPaginaDeCorres = (cs: Corre[]) => opcoesDeCorre(cs).regioes.filter((r) => r.total >= MIN_POR_RECORTE);

// ---------- Progresso do jogador (registro manual; um objeto por campanha) ----------
export type EstadoDoCorre = "quero" | "andamento" | "concluida" | "falhei";
export const estadoDoCorreNome: Record<EstadoDoCorre, string> = { quero: "Quero fazer", andamento: "Estou fazendo", concluida: "Concluída", falhei: "Falhei ou sumiu" };
export interface RegistroDoCorre { estado: EstadoDoCorre; passo?: number }
export type Dossie = Record<string, RegistroDoCorre>;
/**
 * O estado de um corre. O registro daqui manda; sem registro, vale o que as outras ferramentas já sabem
 * (cofre aberto, ficha feita na calculadora, recompensa coletada no Faro de Grana): mesma ficha, mesma identidade.
 */
export function estadoDoCorre(id: string, dossie: Dossie, feitosFora: string[]): EstadoDoCorre | null {
  return dossie[id]?.estado ?? (feitosFora.includes(id) ? "concluida" : null);
}
export const idsConcluidos = (cs: Corre[], dossie: Dossie, feitosFora: string[]) => cs.filter((c) => estadoDoCorre(c.id, dossie, feitosFora) === "concluida").map((c) => c.id);
export const situacaoDoCorre = (c: Corre, p: Progresso): Disponibilidade => disponibilidade(c, p);

/** Progresso do catálogo, não do jogo: é quanto do nosso arquivo você marcou, e a tela diz isso. */
export function resumoDoDossie(cs: Corre[], dossie: Dossie, feitosFora: string[]) {
  const por = (e: EstadoDoCorre) => cs.filter((c) => estadoDoCorre(c.id, dossie, feitosFora) === e).length;
  const regioes = new Map<string, { slug: string; nome: string; total: number; concluidas: number }>();
  for (const c of cs) { if (!c.regiao) continue; const r = regioes.get(c.regiao) ?? { slug: c.regiao, nome: c.regiaoNome ?? c.regiao, total: 0, concluidas: 0 }; r.total++; if (estadoDoCorre(c.id, dossie, feitosFora) === "concluida") r.concluidas++; regioes.set(c.regiao, r); }
  return { total: cs.length, concluidas: por("concluida"), andamento: por("andamento"), quero: por("quero"), falhei: por("falhei"), porRegiao: [...regioes.values()].sort((a, b) => b.total - a.total) };
}

// ---------- Meu próximo corre ----------
export type ObjetivoDoCorre = "qualquer" | "dinheiro" | "raros" | "perdiveis";
export interface Pedido { regiao?: string | null; objetivo: ObjetivoDoCorre; progresso: Progresso; dossie: Dossie; feitosFora: string[] }
export interface Sugestao { corre: Corre; d: Disponibilidade; motivo: string }
/**
 * Primeiro tira o que não serve (outra região, bloqueada, única já feita, fora do objetivo), dizendo por quê.
 * Depois separa em três grupos, sem misturar: o que bate com o que você informou, o que depende de uma condição
 * que só você confere, e o que a ficha não registra requisito. Não mede tempo nem distância: o arquivo não tem.
 */
export function proximoCorre(cs: Corre[], p: Pedido): { prontas: Sugestao[]; sobCondicao: Sugestao[]; semRegistro: Sugestao[]; fora: { corre: Corre; porque: string }[] } {
  const fora: { corre: Corre; porque: string }[] = []; const ok: Sugestao[] = [];
  for (const c of cs) {
    const d = disponibilidade(c, p.progresso);
    if (p.regiao && c.regiao !== p.regiao) fora.push({ corre: c, porque: c.regiao ? "Fica em outra região." : "A ficha não diz a região." });
    else if (d.situacao === "concluida") fora.push({ corre: c, porque: c.repete === false ? "Você já concluiu, e é uma vez só." : "Você já concluiu, e a ficha não diz se dá para repetir." });
    else if (d.situacao === "bloqueada") fora.push({ corre: c, porque: `Falta: ${d.pendentes.join("; ")}.` });
    else if (d.situacao === "talvez_perdida") fora.push({ corre: c, porque: "A ficha diz que dá para perder, e você já passou do capítulo dela. Confira na ficha se ainda está aberta." });
    else if (p.objetivo === "dinheiro" && !c.premios.includes("dinheiro")) fora.push({ corre: c, porque: "A ficha não registra dinheiro como recompensa." });
    else if (p.objetivo === "raros" && !c.premios.some((x) => x !== "dinheiro")) fora.push({ corre: c, porque: "A ficha não registra arma, veículo nem item como recompensa." });
    else if (p.objetivo === "perdiveis" && c.perdivel !== true) fora.push({ corre: c, porque: c.perdivel === false ? "A ficha diz que não dá para perder." : "A ficha não diz que dá para perder." });
    else {
      const partes = [
        estadoDoCorre(c.id, p.dossie, p.feitosFora) === "quero" ? "está na sua lista" : null,
        d.situacao === "repetivel" ? "você já fez, e a ficha diz que dá para repetir" : null,
        p.regiao ? "fica na região que você escolheu" : null,
        c.perdivel === true ? "a ficha diz que dá para perder" : null,
        p.objetivo === "dinheiro" ? (c.valor !== null ? "tem valor relatado" : "paga em dinheiro, sem valor nas fontes") : null,
        p.objetivo === "raros" ? `dá ${c.premios.filter((x) => x !== "dinheiro").map((x) => premioInfo[x].nome.toLowerCase()).join(" e ")}` : null,
        d.atendidos.length ? `bate com o que você informou (${d.atendidos.join("; ").toLowerCase()})` : null,
      ].filter(Boolean);
      ok.push({ corre: c, d, motivo: partes.length ? `Entrou porque ${partes.join(", ")}.` : "Entrou porque nada na ficha impede." });
    }
  }
  const quer = (s: Sugestao) => (estadoDoCorre(s.corre.id, p.dossie, p.feitosFora) === "quero" ? 0 : 1);
  ok.sort((a, b) => quer(a) - quer(b) || Number(b.corre.perdivel === true) - Number(a.corre.perdivel === true)
    || (p.objetivo === "dinheiro" ? (b.corre.valor ?? -1) - (a.corre.valor ?? -1) : 0) || pesoSelo[a.corre.selo] - pesoSelo[b.corre.selo]);
  return {
    prontas: ok.filter((s) => s.d.situacao === "disponivel" || s.d.situacao === "repetivel"), sobCondicao: ok.filter((s) => s.d.situacao === "sob_condicao"),
    semRegistro: ok.filter((s) => s.d.situacao === "desconhecida"), fora,
  };
}

// ---------- Dicas progressivas ----------
/** Três degraus, do mais leve ao completo, só com campos da ficha. Degrau sem dado diz que a ficha não registra. */
export function dicasDoCorre(c: Corre): { leve: string; direcionada: string[]; completa: string[] } {
  const leve = [c.regiaoNome ? `Fica em ${c.regiaoNome}.` : "A ficha não registra a região.", `É ${tipoDeCorreInfo[c.tipo].nome.toLowerCase()}.`,
    c.capitulo > 0 ? `Abre a partir do capítulo ${c.capitulo}.` : null, c.localVariavel ? "Não tem ponto fixo: pode não estar lá na primeira visita." : null].filter(Boolean).join(" ");
  const direcionada = [c.onde ? `Onde começa: ${c.onde}` : "A ficha não diz onde começa.", c.referencia ? `Como reconhecer: ${c.referencia}` : null,
    c.personagem ? `Personagem: ${c.personagem}` : null, c.condicoes ? `Quando: ${c.condicoes}` : null, c.requisitos ? `Leve: ${c.requisitos}` : null].filter((x): x is string => Boolean(x));
  return { leve, direcionada, completa: c.passos };
}

// ---------- Falhei. E agora? ----------
export type Problema = "falhei" | "sumiu" | "nao_aparece" | "nao_inicia" | "recompensa";
export const problemaNome: Record<Problema, string> = {
  falhei: "Falhei na missão", sumiu: "A missão sumiu do mapa", nao_aparece: "O evento não apareceu", nao_inicia: "Não consigo começar", recompensa: "Não ganhei a recompensa",
};
export interface Resposta { titulo: string; texto: string; origem: "ficha" | "sem_registro" }
/**
 * Responde só com o que a ficha registra. Onde ela não diz, a resposta é "não sabemos", com todas as letras:
 * nada de prazo de espera inventado, nada de "volta sozinha", nada de mandar apagar save.
 */
export function consultarFalha(c: Corre, problema: Problema, d: Disponibilidade): Resposta[] {
  const out: Resposta[] = [];
  const ficha = (titulo: string, texto: string) => out.push({ titulo, texto, origem: "ficha" });
  const semRegistro = (titulo: string, texto: string) => out.push({ titulo, texto, origem: "sem_registro" });
  if (problema === "falhei" || problema === "sumiu" || problema === "recompensa") {
    if (c.repete === true) ficha("Dá para tentar de novo?", `A ficha diz que sim (${c.repeteTexto}). Não diz depois de quanto tempo: nenhuma fonte dá o prazo.`);
    else if (c.repete === false) ficha("Dá para tentar de novo?", `A ficha registra como única: "${c.repeteTexto}". Se você tem um save anterior, é o caminho que as fontes conhecem.`);
    else semRegistro("Dá para tentar de novo?", "A ficha não diz se dá para repetir nem o que acontece depois de falhar. Esse arquivo ainda está em investigação.");
  }
  if (c.perdivel === true) ficha("Dá para perder de vez?", `Sim, segundo a ficha: ${c.perdivelTexto}`);
  else if (problema === "sumiu") { if (c.perdivel === false) ficha("Dá para perder de vez?", `A ficha diz que não: ${c.perdivelTexto}`); else semRegistro("Dá para perder de vez?", "A ficha não diz se esta atividade pode se perder. Não afirmamos que ela volta sozinha."); }
  if (problema === "nao_aparece" || problema === "sumiu" || problema === "nao_inicia") {
    if (c.localVariavel) ficha("Por que não está lá?", `${c.tipo === "evento" ? "É evento aleatório" : "A ficha diz que não há ponto fixo"}: não aparecer numa visita é esperado. Nenhuma fonte dá a frequência.${c.onde ? ` Onde foi relatado: ${c.onde}` : ""}`);
    if (c.condicoes) ficha("Confira a condição", c.condicoes);
    if (c.personagem) ficha("Confira o personagem", c.personagem);
    if (d.pendentes.length) ficha("O que falta, pelo que você informou", d.pendentes.join("; ") + ".");
    else if (c.capitulo > 0 || c.progresso) ficha("Confira o momento da história", c.progresso ?? `A partir do capítulo ${c.capitulo}.`);
    if (c.requisitos) ficha("Confira o que precisa levar", c.requisitos);
    if (!c.localVariavel && !c.condicoes && !c.personagem && c.capitulo === 0 && !c.progresso && !c.requisitos) semRegistro("Por que não está lá?", "A ficha não registra requisito, horário nem personagem. Não dá para dizer o que está faltando.");
  }
  if (problema === "recompensa" && c.recompensa) ficha("O que a ficha diz da recompensa", c.recompensa);
  for (const e of c.erros) ficha("Erro comum", e);
  if (c.selo === "nao_verificado") ficha("Atenção ao selo", "Esta ficha tem relato, mas ainda não foi confirmada. O problema pode ser a informação, não você.");
  return out;
}

/** O que esta atividade libera e do que ela depende, para o desenho das dependências. */
export function vizinhanca(c: Corre, cs: Corre[]) {
  const porId = new Map(cs.map((x) => [x.id, x]));
  const exige = DEPENDENCIAS.filter((d) => d.ficha === c.id).map((d) => porId.get(d.exige)).filter((x): x is Corre => Boolean(x));
  return { exige, libera: oQueLibera(c.id, cs).map((id) => porId.get(id)!).filter(Boolean) };
}
export const correDaFicha = (fichaId: string, cs: Corre[]) => cs.find((c) => c.id === fichaId) ?? null;
