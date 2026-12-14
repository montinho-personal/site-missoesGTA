// Arsenal Escondido: localizador de armas e itens (docs/25).
// Regra de ouro, a mesma do Faro de Grana: NADA aqui é digitado à mão. Cada registro é uma ficha publicada, com o mesmo id
// usado pelo app, pelo Faro de Grana, pelo buscador de cofres e pelo localizador de carros. Corrigir a ficha corrige a ferramenta.
// TypeScript puro: não lê tela, relógio nem armazenamento. "null" significa "a ficha não diz" e nunca vira "não".
// Não há dano, estatística nem ranking de "melhor arma": o arquivo não tem esse dado (docs/pesquisa/2026-12-08-armas.md).
import MiniSearch from "minisearch";
import { lerArsenal, type Arsenal, type EstadoDaArma } from "./arsenal-registro";
import { extrairCodigos } from "./cofres";
import { requisitoDaFicha } from "./corres";
import { disponibilidade, type Condicao, type Disponibilidade, type Progresso } from "./disponibilidade";
import { tiposDoAchado } from "./grana";
import { catalogoDeVeiculos } from "./veiculos-catalogo";
import type { PinPrecision, SpoilerLevel, VerificationStatus } from "./types";

/**
 * Tipo de arma, lido do campo "Recompensa" da ficha por regra fixa de palavras. Classificação do site, não do jogo.
 * Uma ficha pode ter mais de um tipo (um esconderijo com fuzil e escopeta).
 */
export type TipoDeArma = "pistola" | "submetralhadora" | "fuzil" | "rifle" | "escopeta" | "explosivo" | "branca" | "outra";
export const tipoDeArmaInfo: Record<TipoDeArma, { nome: string; plural: string; slug: string; porque: string }> = {
  pistola: { nome: "Pistola ou revólver", plural: "Pistolas e revólveres", slug: "pistolas", porque: "A ficha fala em pistola ou revólver." },
  submetralhadora: { nome: "Submetralhadora", plural: "Submetralhadoras", slug: "submetralhadoras", porque: "A ficha fala em submetralhadora." },
  fuzil: { nome: "Fuzil", plural: "Fuzis", slug: "fuzis", porque: "A ficha fala em fuzil ou carabina." },
  rifle: { nome: "Rifle", plural: "Rifles", slug: "rifles", porque: "A ficha fala em rifle (de caça, de precisão ou pesado)." },
  escopeta: { nome: "Escopeta", plural: "Escopetas", slug: "escopetas", porque: "A ficha fala em escopeta." },
  explosivo: { nome: "Lançador ou explosivo", plural: "Lançadores e explosivos", slug: "explosivos", porque: "A ficha fala em lança-foguetes, lança-granadas ou granadas." },
  branca: { nome: "Arma branca", plural: "Armas brancas", slug: "armas-brancas", porque: "A ficha fala em faca ou taco." },
  outra: { nome: "Outra arma", plural: "Outras armas", slug: "outras", porque: "A ficha fala em arma sem dizer o tipo, ou num tipo que só aparece uma vez (como o arpão)." },
};
const PALAVRAS: Record<Exclude<TipoDeArma, "outra">, RegExp> = {
  pistola: /pistolas?\b|rev[óo]lver(es)?\b/i,
  submetralhadora: /submetralhadoras?|\bsmg\b/i,
  fuzil: /\bfuzil\b|\bfuzis\b|carabinas?\b/i,
  rifle: /\brifles?\b/i,
  escopeta: /escopetas?\b/i,
  explosivo: /lan[çc]a-(foguetes|granadas)|\bgranadas?\b/i,
  branca: /\bfacas?\b|\btacos?\b/i,
};
const OUTRA = /\barp[ãa]o\b|\barmas?\b/i;

/** Itens que vêm junto: só aparecem como etiqueta, porque relógio e carta já moram no Faro de Grana (item valioso). */
export type ItemDoArsenal = "colete" | "paraquedas" | "relogio" | "carta";
export const itemInfo: Record<ItemDoArsenal, string> = { colete: "Colete", paraquedas: "Paraquedas", relogio: "Relógio", carta: "Carta colecionável" };
const ITENS: Record<ItemDoArsenal, RegExp> = { colete: /\bcolete\b/i, paraquedas: /paraquedas/i, relogio: /rel[óo]gios?\b/i, carta: /\bcartas?\b/i };

/** Trecho que a própria ficha põe em dúvida: a tela avisa que parte da lista vem de uma fonte só. */
const DUVIDA = /segundo uma fonte|(?<!nenh)uma fonte (cita|fala)|provavelmente|segundo os guias|uma lista de armas/i;

export interface FichaDeArma {
  id: string; app_ref?: string | null; kind: string; title: string; direct_answer: string; body_md: string; tags: string[];
  reward: string | null; reward_type: string | null; repeatable: string | null; missable: string | null;
  chapter: number; progress_required: string | null; character_req: string | null; requirements: string | null; conditions: string | null;
  location_text: string | null; landmark: string | null; pin_precision: PinPrecision | null;
  verification_status: VerificationStatus; spoiler_level: SpoilerLevel; last_verified_on: string | null; updated_at: string;
  region_slug: string | null; region_name: string | null; game_slug: string; category_slug: string; slug: string;
}

export interface Arma {
  /** O id da ficha: o mesmo do app e das outras ferramentas. */
  id: string; url: string; titulo: string; resposta: string;
  /** O campo "Recompensa" da ficha, palavra por palavra. É ele que diz qual arma é: o site não extrai nome de modelo. */
  recompensa: string; tipos: TipoDeArma[]; itens: ItemDoArsenal[];
  /** true = a ficha escreve "única"; null = não escreve (não quer dizer que é comum). */
  unica: true | null; silenciada: true | null; dourada: true | null;
  /** Parte do que a ficha lista vem de fonte única ("segundo uma fonte"). */
  parteIncerta: boolean;
  regiao: string | null; regiaoNome: string | null; capitulo: number; progresso: string | null;
  requisitos: string | null; condicoes: string | null; personagem: string | null; onde: string | null; referencia: string | null;
  precisao: PinPrecision | null; requisito: Condicao;
  /** true/false = a ficha diz; null = a ficha não diz. */
  perdivel: boolean | null; perdivelTexto: string | null; repete: boolean | null;
  selo: VerificationStatus; spoiler: SpoilerLevel; conferidoEm: string | null; atualizado: string; appRef: string | null;
  /** Ligações com as outras ferramentas, pelo mesmo id. */
  temCodigo: boolean; temDinheiro: boolean; veiculos: string[]; categoria: string;
}

const semNa = (t: string | null | undefined) => (t && t.trim().toLowerCase() !== "n/a" ? t : null);
const simNao = (t: string | null | undefined): boolean | null => { const s = (t ?? "").trim().toLowerCase(); return s.startsWith("sim") ? true : s.startsWith("não") || s.startsWith("nao") ? false : null; };

/** Os tipos de arma que o campo "Recompensa" sustenta. A etiqueta "arma" sem palavra de tipo vira "outra". */
export function tiposDeArma(f: Pick<FichaDeArma, "reward" | "reward_type" | "tags">): TipoDeArma[] {
  const texto = f.reward ?? "";
  const tipos: TipoDeArma[] = (Object.keys(PALAVRAS) as Exclude<TipoDeArma, "outra">[]).filter((t) => PALAVRAS[t].test(texto));
  if (tipos.length === 0 && (OUTRA.test(texto) || f.reward_type === "arma" || f.tags.includes("arma"))) return ["outra"];
  if (/\barp[ãa]o\b/i.test(texto)) tipos.push("outra");
  return tipos;
}

/**
 * Monta o arsenal a partir das fichas publicadas. Entra a ficha que não é guia, não foi desmentida e cuja recompensa fala em arma
 * (ou que tem a etiqueta "arma"). Item sozinho (relógio, carta) não entra: já está no Faro de Grana.
 */
export function montarArsenal(fichas: FichaDeArma[]): Arma[] {
  const out: Arma[] = [];
  for (const f of fichas) {
    if (f.kind === "guia" || f.verification_status === "desmentido" || !semNa(f.reward)) continue;
    const tipos = tiposDeArma(f);
    if (tipos.length === 0) continue;
    const r = f.reward!;
    out.push({
      id: f.id, url: `/${f.game_slug}/${f.category_slug}/${f.slug}/`, titulo: f.title, resposta: f.direct_answer, recompensa: r, tipos,
      itens: (Object.keys(ITENS) as ItemDoArsenal[]).filter((i) => ITENS[i].test(r)),
      unica: /(^|[^\p{L}])[úu]nic[ao]s?(?![\p{L}])/iu.test(r) ? true : null, silenciada: /silenci|supressor/i.test(r) ? true : null, dourada: /dourad/i.test(r) ? true : null,
      parteIncerta: DUVIDA.test(r),
      regiao: f.region_slug, regiaoNome: f.region_name, capitulo: Number(f.chapter) || 0, progresso: semNa(f.progress_required),
      requisitos: semNa(f.requirements), condicoes: semNa(f.conditions), personagem: semNa(f.character_req), onde: semNa(f.location_text), referencia: semNa(f.landmark),
      precisao: f.pin_precision, requisito: requisitoDaFicha(f),
      perdivel: simNao(f.missable), perdivelTexto: semNa(f.missable), repete: simNao(f.repeatable),
      selo: f.verification_status, spoiler: f.spoiler_level, conferidoEm: f.last_verified_on, atualizado: f.updated_at, appRef: f.app_ref ?? null,
      temCodigo: extrairCodigos(f.body_md).length > 0, temDinheiro: tiposDoAchado(f).length > 0,
      veiculos: catalogoDeVeiculos.filter((v) => v.ficha === f.id).map((v) => v.id), categoria: f.category_slug,
    });
  }
  return ordenarArsenal(out);
}

const pesoSelo: Record<VerificationStatus, number> = { testado: 0, confirmado: 1, provavel: 2, nao_verificado: 3, desmentido: 4 };
/** Ordem fixa: perdível primeiro (é o que some), depois a mais confirmada, o capítulo mais cedo e o nome. Não é ranking de qualidade. */
export function ordenarArsenal(as: Arma[]): Arma[] {
  const cap = (a: Arma) => (a.capitulo === 0 ? 99 : a.capitulo);
  return [...as].sort((a, b) => Number(b.perdivel === true) - Number(a.perdivel === true) || pesoSelo[a.selo] - pesoSelo[b.selo] || cap(a) - cap(b) || a.titulo.localeCompare(b.titulo, "pt-BR"));
}

/** A situação da arma para o progresso que o jogador informou, pelo motor de disponibilidade (docs/ferramentas-diretrizes, regra 22). */
export const situacaoDaArma = (a: Arma, p: Progresso, pegas: string[] = []): Disponibilidade =>
  disponibilidade({ id: a.id, requisito: a.requisito, capitulo: a.capitulo, repete: a.repete, perdivel: a.perdivel }, { ...p, feitas: pegas });

// ---------- Busca ----------
const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
// Como o jogador fala x como a ficha escreve (português, inglês e apelido). "Lendária" é como os vídeos chamam a variante única.
const SINONIMOS = [
  ["pistola", "pistolas", "pistol", "handgun", "revolver", "revolveres", "berro", "oitao", "38", "357"],
  ["submetralhadora", "submetralhadoras", "smg", "metralhadora", "metralhadoras", "micro"],
  ["fuzil", "fuzis", "carabina", "ak", "assault", "rifle de assalto", "kz"],
  ["rifle", "rifles", "sniper", "precisao", "franco", "atirador", "atiradores", "cacador", "caca", "hunting"],
  ["escopeta", "escopetas", "doze", "shotgun", "calibre", "serrada", "espingarda"],
  ["explosivo", "explosivos", "granada", "granadas", "lanca", "foguete", "foguetes", "rpg", "bazuca", "rocket", "launcher"],
  ["faca", "facas", "knife", "punhal", "branca", "brancas", "melee"],
  ["taco", "tacos", "bat", "beisebol", "porrete"],
  ["arpao", "speargun", "mergulho"],
  ["silenciador", "silenciada", "silenciado", "silenciosa", "supressor", "silenced", "suppressor", "suppressed"],
  ["dourada", "dourado", "ouro", "gold", "golden"],
  ["unica", "unicas", "unico", "lendaria", "lendarias", "legendary", "unique", "rara", "raras", "exclusiva", "exclusivas", "secreta", "secretas", "secret", "escondida", "escondidas", "hidden", "especial", "variante"],
  ["bunker", "abrigo", "porao"],
  ["cabana", "barraco", "casebre", "shack", "palafita", "palafitas"],
  ["armazem", "galpao", "deposito", "warehouse", "storage"],
  ["arvore", "tree", "galho"],
  ["pantano", "brejo", "mangue", "swamp"],
  ["tunel", "prisao", "cadeia", "tunnel", "prison"],
  ["motel", "hotel"],
  ["colete", "armor", "armadura"],
];
const SIN = new Map<string, string[]>();
for (const g of SINONIMOS) for (const w of g) SIN.set(w, [...new Set([...(SIN.get(w) ?? []), ...g])]);
const PARADA = new Set(["de", "do", "da", "dos", "das", "o", "a", "os", "as", "em", "no", "na", "nos", "nas", "um", "uma", "e", "gta", "6", "vi", "para", "pra", "que", "com", "perto", "qual", "onde", "fica", "tem", "como", "pegar", "achar", "encontrar", "the", "of", "in", "localizacao", "location", "locations"]);
/** Palavras que valem para quase tudo: só contam quando são a busca inteira ("armas secretas" mostra o arsenal todo). */
const GENERICAS = new Set(["arma", "armas", "weapon", "weapons", "gun", "guns", "secreta", "secretas", "secret", "escondida", "escondidas", "hidden", "lugar", "lugares"]);

interface Doc { id: string; titulo: string; recompensa: string; tipos: string; regiao: string; onde: string; tags: string; marcas: string }
const paraDoc = (a: Arma, tags: string[]): Doc => ({
  id: a.id, titulo: a.titulo, recompensa: a.recompensa, tipos: a.tipos.map((t) => `${tipoDeArmaInfo[t].nome} ${tipoDeArmaInfo[t].plural}`).join(" "),
  regiao: a.regiaoNome ?? "", onde: [a.onde, a.referencia].filter(Boolean).join(" "), tags: tags.join(" "),
  marcas: [a.unica ? "unica" : "", a.silenciada ? "silenciador" : "", a.dourada ? "dourada" : "", a.perdivel ? "perdivel" : ""].join(" "),
});
export function indiceDoArsenal(as: Arma[], tagsPorId: Map<string, string[]> = new Map()) {
  const ms = new MiniSearch<Doc>({
    fields: ["titulo", "recompensa", "tipos", "regiao", "onde", "tags", "marcas"], storeFields: ["id"],
    tokenize: (t) => normalize(t).split(/[^a-z0-9]+/).filter(Boolean),
    processTerm: (t) => (PARADA.has(t) ? null : t),
    searchOptions: { boost: { recompensa: 4, titulo: 3, tipos: 3, marcas: 2.5, regiao: 2, onde: 1.5, tags: 1.5 }, prefix: true, fuzzy: (t) => (t.length > 3 && !/^\d+$/.test(t) ? 0.25 : false), combineWith: "OR" },
  });
  ms.addAll(as.map((a) => paraDoc(a, tagsPorId.get(a.id) ?? [])));
  return ms;
}
export function expandirBuscaDeArma(q: string) {
  const palavras = normalize(q).split(/[^a-z0-9]+/).filter((w) => w && !PARADA.has(w));
  const especificas = palavras.filter((w) => !GENERICAS.has(w));
  const originais = especificas.length ? especificas : palavras;
  const extra = new Set<string>();
  for (const w of originais) for (const s of SIN.get(w) ?? []) if (!originais.includes(s)) extra.add(s);
  return { originais, todos: [...originais, ...extra].join(" "), soGenericas: especificas.length === 0 && palavras.length > 0 };
}
/** Ids do mais para o menos relevante, com as palavras que casaram. null = mostrar tudo. */
export function buscarArmas(ms: ReturnType<typeof indiceDoArsenal>, q: string): { id: string; casou: string[] }[] | null {
  const { originais, todos, soGenericas } = expandirBuscaDeArma(q);
  if (originais.length === 0 || soGenericas) return null;
  const res = ms.search(todos, { boostTerm: (t) => (originais.some((o) => t.startsWith(o) || o.startsWith(t)) ? 2 : 0.5) });
  if (res.length === 0) return [];
  const topo = res[0].score;
  return res.map((r) => ({ id: String(r.id), score: r.score, casou: originais.filter((o) => r.terms.some((t) => t.startsWith(o) || o.startsWith(t) || (SIN.get(o) ?? []).includes(t))) }))
    .filter((r) => r.score >= topo * 0.15 || r.casou.length === originais.length).map(({ id, casou }) => ({ id, casou }));
}

// ---------- Filtros (só o que as fichas sustentam) ----------
export interface FiltroDeArma { tipo?: TipoDeArma; regiao?: string; unica?: boolean; silenciada?: boolean; perdivel?: boolean; semSpoiler?: boolean; capitulo?: number }
/** "A ficha não diz" nunca é lido como "não". Com capítulo, só sai o que a ficha registra como de capítulo posterior. */
export function filtrarArsenal(as: Arma[], f: FiltroDeArma): Arma[] {
  return as.filter((a) => (!f.tipo || a.tipos.includes(f.tipo)) && (!f.regiao || a.regiao === f.regiao) && (!f.unica || a.unica === true)
    && (!f.silenciada || a.silenciada === true) && (!f.perdivel || a.perdivel === true) && (!f.semSpoiler || a.spoiler === "nenhum")
    && (!f.capitulo || a.capitulo <= f.capitulo));
}
export function opcoesDoArsenal(as: Arma[]) {
  const tipos = (Object.keys(tipoDeArmaInfo) as TipoDeArma[]).map((t) => [t, as.filter((a) => a.tipos.includes(t)).length] as const).filter(([, n]) => n > 0);
  const regioes = [...new Map(as.filter((a) => a.regiao).map((a) => [a.regiao!, a.regiaoNome ?? a.regiao!]))].map(([slug, nome]) => ({ slug, nome, total: as.filter((a) => a.regiao === slug).length })).sort((a, b) => b.total - a.total);
  return { tipos, regioes, unicas: as.filter((a) => a.unica).length, silenciadas: as.filter((a) => a.silenciada).length, perdiveis: as.filter((a) => a.perdivel === true).length };
}

// ---------- Recortes com página própria (só os que têm conteúdo) ----------
export const MIN_POR_RECORTE = 3;
export const regioesComPaginaDeArmas = (as: Arma[]) => opcoesDoArsenal(as).regioes.filter((r) => r.total >= MIN_POR_RECORTE);
/** Tipos com página ("/armas-secretas/pistolas/"). "Outra" não vira página: é sobra, não intenção de busca. */
export const tiposComPagina = (as: Arma[]) => opcoesDoArsenal(as).tipos.filter(([t, n]) => t !== "outra" && n >= MIN_POR_RECORTE).map(([t, n]) => ({ tipo: t, slug: tipoDeArmaInfo[t].slug, nome: tipoDeArmaInfo[t].plural, total: n }));
/** Recorte "capítulo 1": as que a ficha registra como abertas desde o começo. Capítulo 0 (a ficha não diz) não entra. */
export const doCapitulo = (as: Arma[], c: number) => as.filter((a) => a.capitulo === c);

// ---------- O arsenal do jogador (registro manual; nada é lido do jogo) ----------
export { lerArsenal, type Arsenal, type EstadoDaArma };
export const estadoDaArmaNome: Record<EstadoDaArma, string> = { quero: "Quero pegar", peguei: "Já peguei" };
/** A conta do arsenal. Cada id conta uma vez; o perdível que ainda falta é contado à parte, porque é o que some. */
export function somarArsenal(as: Arma[], arsenal: Arsenal, capitulo = 0) {
  const unicas = [...new Map(as.map((a) => [a.id, a])).values()];
  const pegas = unicas.filter((a) => arsenal[a.id] === "peguei");
  const faltam = unicas.filter((a) => arsenal[a.id] !== "peguei");
  return {
    total: unicas.length, pegas: pegas.length, faltam: faltam.length, quero: unicas.filter((a) => arsenal[a.id] === "quero").length,
    perdiveisFaltando: faltam.filter((a) => a.perdivel === true).length,
    abremDepois: capitulo > 0 ? faltam.filter((a) => a.capitulo > capitulo).length : 0,
    porTipo: (Object.keys(tipoDeArmaInfo) as TipoDeArma[]).map((t) => ({ tipo: t, total: unicas.filter((a) => a.tipos.includes(t)).length, pegas: pegas.filter((a) => a.tipos.includes(t)).length })).filter((x) => x.total > 0),
  };
}

/** A arma de uma ficha, quando ela é uma. Usado no quadro "Arma desta ficha". */
export const armaDaFicha = (fichaId: string, as: Arma[]) => as.find((a) => a.id === fichaId) ?? null;
