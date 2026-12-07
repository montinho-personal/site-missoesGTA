// Faro de Grana: localizador de dinheiro escondido, tesouros e recompensas (docs/23).
// Regra de ouro, a mesma do buscador de cofres: NADA aqui é digitado à mão. Cada achado é uma ficha publicada,
// com o mesmo id usado pelos cofres, pela calculadora de dinheiro e pelo aplicativo. Corrigir a ficha corrige a ferramenta.
// TypeScript puro: não lê tela, relógio nem armazenamento. "null" significa "a ficha não diz" e nunca vira zero nem "não".
import MiniSearch from "minisearch";
import { extrairCodigos } from "./cofres";
import { lerRepetivel } from "./dinheiro-atividades";
import { calcularMeta } from "./dinheiro";
import type { PinPrecision, SpoilerLevel, VerificationStatus } from "./types";

/**
 * O que a recompensa é, lido do campo "Recompensa" da ficha. Classificação do site, por regra fixa de palavras:
 * dinheiro = a ficha fala em dinheiro vivo; cofre = tem cofre no lugar; mercadoria = só vira dinheiro num receptador;
 * valioso = joia, relógio, carta ou meteorito (guarda-roupa, coleção ou venda). Um achado pode ter mais de um tipo.
 */
export type TipoDeAchado = "dinheiro" | "cofre" | "mercadoria" | "valioso";
export const tipoInfo: Record<TipoDeAchado, { nome: string; icone: string; tom: string; porque: string }> = {
  dinheiro: { nome: "Dinheiro vivo", icone: "cash", tom: "ok", porque: "A ficha fala em dinheiro para pegar no lugar." },
  cofre: { nome: "Cofre", icone: "lock", tom: "gold", porque: "Tem cofre no lugar. O código, quando existe, está no buscador de cofres." },
  mercadoria: { nome: "Mercadoria para vender", icone: "crate", tom: "orange", porque: "Droga, notas marcadas ou contrabando: só vira dinheiro quando você vende a um receptador." },
  valioso: { nome: "Item valioso", icone: "star", tom: "violet", porque: "Joia, relógio, carta colecionável ou meteorito. Nem todo item se vende: a ficha diz o que se sabe." },
};
const PALAVRAS: Record<TipoDeAchado, RegExp> = {
  dinheiro: /\bdinheiro\b|\bcarteira\b|notas soltas|\bcaixa d[ao] (loja|sal[aã]o)|em esp[eé]cie/i,
  cofre: /\bcofres?\b/i,
  mercadoria: /coca[ií]na|maconha|\bdrogas?\b|ecstasy|comprimidos|purple drank|notas marcadas|contrabando|narc[oó]ticos/i,
  valioso: /\bjoias?\b|rel[oó]gio|\bcartas?\b|\bcolar\b|\bcorrente\b|\banel\b|charutos|meteorito/i,
};
/** Trechos que negam ("sem dinheiro nem item") saem antes de procurar as palavras. */
const NEGACAO = /\bsem dinheiro[^;.]*|\bnada na rota honesta[^;.]*/gi;

export type Risco = "nenhum" | "baixo" | "medio" | "alto";
export const riscoNome: Record<Risco, string> = { nenhum: "Sem risco", baixo: "Risco baixo", medio: "Risco médio", alto: "Risco alto" };
/** Lê a primeira palavra da seção "## Risco" da ficha. Texto fora do padrão devolve null (a tela não chuta). */
export function lerRisco(body: string | null | undefined): Risco | null {
  const m = /(?:^|\n)## Risco\s*\n+\s*([A-Za-zÀ-ú]+)/.exec(body ?? "");
  const p = (m?.[1] ?? "").toLowerCase();
  return p === "nenhum" ? "nenhum" : p === "baixo" ? "baixo" : p === "médio" || p === "medio" ? "medio" : p === "alto" ? "alto" : null;
}

export interface FichaDeAchado {
  id: string; app_ref?: string | null; kind: string; title: string; direct_answer: string; body_md: string; steps: string[]; tags: string[];
  reward: string | null; reward_value?: number | null; reward_type: string | null; repeatable: string | null; missable: string | null;
  chapter: number; progress_required: string | null; character_req: string | null; requirements: string | null; conditions: string | null;
  location_text: string | null; landmark: string | null; pin_precision: PinPrecision | null;
  verification_status: VerificationStatus; spoiler_level: SpoilerLevel; last_verified_on: string | null; game_version: string | null; updated_at: string;
  region_slug: string | null; region_name: string | null; game_slug: string; category_slug: string; slug: string;
}

export interface Achado {
  /** O id da ficha: o mesmo do buscador de cofres, da calculadora de dinheiro e do aplicativo. Uma recompensa, uma identidade. */
  id: string; url: string; titulo: string; resposta: string; recompensa: string | null; tipos: TipoDeAchado[];
  /** Maior valor citado na ficha, em dólares do jogo. É teto relatado, não garantia. null = nenhuma fonte dá o valor. */
  valor: number | null;
  /** true = parte do valor só existe depois de vender (mercadoria ou item). O saldo não sobe na hora da coleta. */
  dependeDeVenda: boolean;
  /** true = é um lugar para ir e pegar; false = encontro, evento ou missão secundária (categoria da ficha). */
  lugarLivre: boolean;
  regiao: string | null; regiaoNome: string | null; capitulo: number; progresso: string | null;
  requisitos: string | null; condicoes: string | null; personagem: string | null; onde: string | null; referencia: string | null;
  precisao: PinPrecision | null;
  /** true = a ficha diz que volta; false = uma vez só; null = a ficha não diz. */
  repete: boolean | null; repeteTexto: string | null; perdivel: boolean | null; risco: Risco | null;
  selo: VerificationStatus; spoiler: SpoilerLevel; conferidoEm: string | null; versao: string | null; atualizado: string;
  tags: string[]; temCodigo: boolean; appRef: string | null;
}

const semNa = (t: string | null | undefined) => (t && t.trim().toLowerCase() !== "n/a" ? t : null);

/** Os tipos de recompensa que o campo "Recompensa" da ficha sustenta. Veículo e arma não entram: têm ferramenta ou ficha própria. */
export function tiposDoAchado(f: Pick<FichaDeAchado, "reward" | "reward_type">): TipoDeAchado[] {
  const texto = (f.reward ?? "").replace(NEGACAO, " ");
  const tipos = (Object.keys(PALAVRAS) as TipoDeAchado[]).filter((t) => PALAVRAS[t].test(texto));
  // Cofre com valor em dólar e sem mercadoria nem item ("Dois cofres (US$ 3.100 a 3.700)") guarda dinheiro vivo.
  if (tipos.length === 1 && tipos[0] === "cofre" && /US\$/.test(texto)) tipos.unshift("dinheiro");
  // Ficha de dinheiro que só dá o número ("Cerca de US$ 2.300") é dinheiro.
  if (tipos.length === 0 && f.reward_type === "dinheiro" && texto.trim() !== "") tipos.push("dinheiro");
  return tipos;
}

/** Monta os achados a partir das fichas publicadas. Guia não é lugar; ficha desmentida não entra. */
export function montarAchados(fichas: FichaDeAchado[]): Achado[] {
  const out: Achado[] = [];
  for (const f of fichas) {
    if (f.kind === "guia" || f.verification_status === "desmentido") continue;
    const tipos = tiposDoAchado(f);
    if (tipos.length === 0) continue;
    const valor = typeof f.reward_value === "number" && f.reward_value > 0 ? Math.round(f.reward_value) : null;
    const perd = (f.missable ?? "").trim().toLowerCase();
    out.push({
      id: f.id, url: `/${f.game_slug}/${f.category_slug}/${f.slug}/`, titulo: f.title, resposta: f.direct_answer, recompensa: f.reward, tipos, valor,
      dependeDeVenda: tipos.includes("mercadoria") || tipos.includes("valioso"), lugarLivre: f.category_slug !== "missoes-secretas",
      regiao: f.region_slug, regiaoNome: f.region_name, capitulo: Number(f.chapter) || 0, progresso: f.progress_required,
      requisitos: semNa(f.requirements), condicoes: semNa(f.conditions), personagem: semNa(f.character_req), onde: f.location_text, referencia: f.landmark,
      precisao: f.pin_precision, repete: lerRepetivel(f.repeatable), repeteTexto: semNa(f.repeatable),
      perdivel: perd.startsWith("sim") ? true : perd.startsWith("não") || perd.startsWith("nao") ? false : null, risco: lerRisco(f.body_md),
      selo: f.verification_status, spoiler: f.spoiler_level, conferidoEm: f.last_verified_on, versao: f.game_version, atualizado: f.updated_at,
      tags: f.tags, temCodigo: extrairCodigos(f.body_md).length > 0, appRef: f.app_ref ?? null,
    });
  }
  return ordenar(out, "valor");
}

const pesoSelo: Record<VerificationStatus, number> = { testado: 0, confirmado: 1, provavel: 2, nao_verificado: 3, desmentido: 4 };
export type Ordem = "valor" | "selo" | "risco";
/**
 * Ordena sem nunca tratar "valor desconhecido" como zero: quem não tem valor vai para um bloco à parte, no fim,
 * ordenado pelo selo. Use `separarPorValor` quando a tela precisar mostrar os dois blocos com títulos diferentes.
 */
export function ordenar(as: Achado[], ordem: Ordem): Achado[] {
  const pesoRisco = (a: Achado) => (a.risco === null ? 9 : ["nenhum", "baixo", "medio", "alto"].indexOf(a.risco));
  const nome = (a: Achado, b: Achado) => a.titulo.localeCompare(b.titulo, "pt-BR");
  return [...as].sort((a, b) => {
    if (ordem === "selo") return pesoSelo[a.selo] - pesoSelo[b.selo] || (b.valor ?? -1) - (a.valor ?? -1) || nome(a, b);
    if (ordem === "risco") return pesoRisco(a) - pesoRisco(b) || (b.valor ?? -1) - (a.valor ?? -1) || nome(a, b);
    if ((a.valor === null) !== (b.valor === null)) return a.valor === null ? 1 : -1;
    return (b.valor ?? 0) - (a.valor ?? 0) || pesoSelo[a.selo] - pesoSelo[b.selo] || nome(a, b);
  });
}
export const separarPorValor = (as: Achado[]) => ({ comValor: as.filter((a) => a.valor !== null), semValor: as.filter((a) => a.valor === null) });

// ---------- Busca ----------
const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
// Como o jogador descreve x como a ficha escreve (português, inglês e apelido). Cada grupo é intercambiável.
const SINONIMOS = [
  ["dinheiro", "grana", "money", "cash", "bufunfa", "dolar", "dolares", "notas"],
  ["escondido", "escondida", "escondidos", "secreto", "secreta", "secretos", "hidden", "secret", "stash", "esconderijo", "esconderijos"],
  ["mala", "malas", "maleta", "bolsa", "bolsas", "bag", "sacola", "mochila", "pacote", "pacotes", "package", "packages"],
  ["tesouro", "tesouros", "treasure", "bau"],
  ["submerso", "submersa", "agua", "mergulho", "mergulhar", "mergulhe", "afundado", "afundada", "naufragado", "naufragio", "underwater", "fundo", "mar"],
  ["joia", "joias", "jewelry", "jewels", "diamante", "anel", "colar", "joalheria"],
  ["relogio", "relogios", "watch", "watches"],
  ["carta", "cartas", "card", "cards", "colecionavel", "colecionaveis"],
  ["droga", "drogas", "cocaina", "maconha", "weed", "ecstasy", "narcoticos"],
  ["cofre", "cofres", "safe", "safes", "vault"],
  ["cabana", "barraco", "casebre", "casinha", "choupana", "cabin", "shack", "hut", "palafita", "palafitas"],
  ["casa", "mansao", "house", "mansion", "apartamento", "cobertura"],
  ["lago", "lagoa", "lake"],
  ["pantano", "brejo", "mangue", "swamp", "marsh"],
  ["armazem", "galpao", "deposito", "warehouse", "storage"],
  ["porto", "docas", "estaleiro", "cais", "pier", "dock", "boatworks"],
  ["barco", "lancha", "boat", "iate", "yacht", "navio"],
  ["motel", "hotel", "pousada"],
  ["trailer", "trailers", "acampamento", "camping", "rv", "park"],
  ["papagaio", "arara", "parrot"],
  ["caranguejo", "crab", "siri"],
  ["posto", "outpost"],
  ["telhado", "cobertura", "rooftop", "terraco"],
  ["construcao", "obra", "predio", "edificio"],
  ["abandonado", "abandonada", "vazio", "vazia", "ruina", "ruinas", "incendiado"],
  ["ilha", "island", "key", "keys"],
  ["aviao", "plane", "queda"],
  ["receptador", "fence", "penhor", "penhores", "pawn"],
];
const SIN = new Map<string, string[]>();
for (const g of SINONIMOS) for (const w of g) SIN.set(w, [...new Set([...(SIN.get(w) ?? []), ...g])]);
const PARADA = new Set(["de", "do", "da", "dos", "das", "o", "a", "os", "as", "em", "no", "na", "nos", "nas", "um", "uma", "e", "gta", "6", "vi", "para", "pra", "que", "com", "perto", "qual", "onde", "fica", "tem", "como", "pegar", "achar", "encontrar", "da", "the", "of", "in", "embaixo", "debaixo", "dentro", "atras"]);
/** Palavras que valem para quase tudo: só contam quando são a busca inteira ("dinheiro escondido" mostra o catálogo todo). */
const GENERICAS = new Set(["dinheiro", "grana", "money", "cash", "bufunfa", "dolar", "dolares", "notas", "escondido", "escondida", "escondidos", "secreto", "secreta", "secretos", "hidden", "secret", "recompensa", "recompensas", "locais", "local", "lugares", "lugar", "locations"]);

interface Doc { id: string; titulo: string; tipos: string; recompensa: string; regiao: string; onde: string; tags: string; resposta: string }
const paraDoc = (a: Achado): Doc => ({
  id: a.id, titulo: a.titulo, tipos: a.tipos.map((t) => tipoInfo[t].nome).join(" "), recompensa: a.recompensa ?? "", regiao: a.regiaoNome ?? "",
  onde: [a.onde, a.referencia].filter(Boolean).join(" "), tags: a.tags.join(" "), resposta: a.resposta,
});
export function indiceDeAchados(as: Achado[]) {
  const ms = new MiniSearch<Doc>({
    fields: ["titulo", "tipos", "recompensa", "regiao", "onde", "tags", "resposta"], storeFields: ["id"],
    tokenize: (t) => normalize(t).split(/[^a-z0-9]+/).filter(Boolean),
    processTerm: (t) => (PARADA.has(t) ? null : t),
    searchOptions: { boost: { titulo: 4, tags: 2.5, regiao: 2, onde: 2, recompensa: 1.5, tipos: 1.5 }, prefix: true, fuzzy: (t) => (t.length > 3 && !/^\d+$/.test(t) ? 0.25 : false), combineWith: "OR" },
  });
  ms.addAll(as.map(paraDoc));
  return ms;
}
export function expandirBuscaDeAchado(q: string) {
  const palavras = normalize(q).split(/[^a-z0-9]+/).filter((w) => w && !PARADA.has(w));
  const especificas = palavras.filter((w) => !GENERICAS.has(w));
  const originais = especificas.length ? especificas : palavras;
  const extra = new Set<string>();
  for (const w of originais) for (const s of SIN.get(w) ?? []) if (!originais.includes(s)) extra.add(s);
  return { originais, todos: [...originais, ...extra].join(" "), soGenericas: especificas.length === 0 && palavras.length > 0 };
}
/** Ids do mais para o menos relevante, com as palavras que casaram (para explicar o resultado). null = mostrar tudo. */
export function buscarAchados(ms: MiniSearch<Doc>, q: string): { id: string; casou: string[] }[] | null {
  const { originais, todos, soGenericas } = expandirBuscaDeAchado(q);
  if (originais.length === 0 || soGenericas) return null; // "dinheiro escondido" é o catálogo inteiro, não um filtro
  const res = ms.search(todos, { boostTerm: (t) => (originais.some((o) => t.startsWith(o) || o.startsWith(t)) ? 2 : 0.5) });
  if (res.length === 0) return [];
  const topo = res[0].score;
  return res.map((r) => ({ id: String(r.id), score: r.score, casou: originais.filter((o) => r.terms.some((t) => t.startsWith(o) || o.startsWith(t) || (SIN.get(o) ?? []).includes(t))) }))
    .filter((r) => r.score >= topo * 0.15 || r.casou.length === originais.length).map(({ id, casou }) => ({ id, casou }));
}

// ---------- Filtros (só o que as fichas sustentam) ----------
export interface FiltroDeAchado { tipo?: TipoDeAchado; regiao?: string; repete?: "sim" | "nao"; soLugar?: boolean; comValor?: boolean; semSpoiler?: boolean }
/** "A ficha não diz" nunca é lido como "não": quem não informa a repetição só sai quando o filtro pede um lado explícito. */
export function filtrarAchados(as: Achado[], f: FiltroDeAchado): Achado[] {
  return as.filter((a) => (!f.tipo || a.tipos.includes(f.tipo)) && (!f.regiao || a.regiao === f.regiao)
    && (!f.repete || (f.repete === "sim" ? a.repete === true : a.repete === false)) && (!f.soLugar || a.lugarLivre) && (!f.comValor || a.valor !== null) && (!f.semSpoiler || a.spoiler === "nenhum"));
}
export function opcoesDeAchado(as: Achado[]) {
  const tipos = (Object.keys(tipoInfo) as TipoDeAchado[]).map((t) => [t, as.filter((a) => a.tipos.includes(t)).length] as const).filter(([, n]) => n > 0);
  const regioes = [...new Map(as.filter((a) => a.regiao).map((a) => [a.regiao!, a.regiaoNome ?? a.regiao!]))].map(([slug, nome]) => ({ slug, nome, total: as.filter((a) => a.regiao === slug).length })).sort((a, b) => b.total - a.total);
  return { tipos, regioes, capitulos: [...new Set(as.map((a) => a.capitulo).filter((c) => c > 0))].sort((a, b) => a - b),
    repetem: as.filter((a) => a.repete === true).length, unicos: as.filter((a) => a.repete === false).length, lugares: as.filter((a) => a.lugarLivre).length };
}

// ---------- Recortes com página própria (só os que têm conteúdo) ----------
export const MIN_POR_RECORTE = 3;
export const regioesComPaginaDeAchados = (as: Achado[]) => opcoesDeAchado(as).regioes.filter((r) => r.total >= MIN_POR_RECORTE);
/** Capítulos com página: o número é o "a partir do capítulo N" que a ficha registra. Capítulo 0 (ficha não diz) não vira página. */
export const capitulosComPagina = (as: Achado[]) => opcoesDeAchado(as).capitulos.map((c) => ({ capitulo: c, total: as.filter((a) => a.capitulo === c).length })).filter((c) => c.total >= MIN_POR_RECORTE);

// ---------- O garimpo do jogador (registro manual; nada é lido do jogo) ----------
export type Estado = "quero" | "achei" | "coletei" | "travado" | "revisar";
export const estadoNome: Record<Estado, string> = { quero: "Quero visitar", achei: "Achei o lugar", coletei: "Recompensa coletada", travado: "Não consegui entrar", revisar: "Informação para revisar" };
export interface Registro { estado: Estado; /** O que o jogador disse que recebeu de verdade. null = não informou. */ recebido?: number | null }
export type Garimpo = Record<string, Registro>;
/**
 * O estado que vale para um achado. O registro daqui manda; sem ele, vale o "feito" das outras ferramentas
 * (calculadora de dinheiro e buscador de cofres usam o mesmo id): assim a mesma recompensa nunca conta duas vezes.
 */
export function estadoDe(id: string, garimpo: Garimpo, feitosFora: string[]): Estado | null {
  return garimpo[id]?.estado ?? (feitosFora.includes(id) ? "coletei" : null);
}
export const jaVisitou = (e: Estado | null) => e === "achei" || e === "coletei";

/**
 * A conta do que falta. Regras (Missão 05, item 47):
 * - soma só valor conhecido; desconhecido é contado à parte, nunca como zero;
 * - recompensa coletada sai do pendente, mesmo a repetível (o site não presume que ela voltou);
 * - cada id entra uma vez só, mesmo que venha repetido na lista;
 * - com capítulo informado, o que só abre depois fica fora do pendente e é contado à parte.
 */
export function somarGarimpo(as: Achado[], garimpo: Garimpo, feitosFora: string[], capitulo = 0) {
  const unicos = [...new Map(as.map((a) => [a.id, a])).values()];
  const coletados = unicos.filter((a) => estadoDe(a.id, garimpo, feitosFora) === "coletei");
  const abertos = unicos.filter((a) => !coletados.includes(a));
  const depois = capitulo > 0 ? abertos.filter((a) => a.capitulo > capitulo) : [];
  const pendentes = abertos.filter((a) => !depois.includes(a));
  const soma = (xs: Achado[]) => xs.reduce((s, a) => s + (a.valor ?? 0), 0);
  const recebidos = coletados.map((a) => garimpo[a.id]?.recebido).filter((v): v is number => typeof v === "number" && v > 0);
  return {
    total: unicos.length, catalogado: soma(unicos), semValorNoCatalogo: unicos.filter((a) => a.valor === null).length,
    coletados: coletados.length, coletado: soma(coletados), recebidoInformado: recebidos.length ? recebidos.reduce((s, v) => s + v, 0) : null,
    pendentes: pendentes.length, pendente: soma(pendentes), pendentesSemValor: pendentes.filter((a) => a.valor === null).length,
    pendenteNaMao: soma(pendentes.filter((a) => !a.dependeDeVenda)), abremDepois: depois.length,
    repetiveisColetados: coletados.filter((a) => a.repete === true).length,
    visitados: unicos.filter((a) => jaVisitou(estadoDe(a.id, garimpo, feitosFora))).length,
    quero: unicos.filter((a) => estadoDe(a.id, garimpo, feitosFora) === "quero").length,
  };
}
export function progressoPorRegiao(as: Achado[], garimpo: Garimpo, feitosFora: string[]) {
  const m = new Map<string, { slug: string; nome: string; total: number; coletados: number }>();
  for (const a of as) { if (!a.regiao) continue; const r = m.get(a.regiao) ?? { slug: a.regiao, nome: a.regiaoNome ?? a.regiao, total: 0, coletados: 0 }; r.total++; if (estadoDe(a.id, garimpo, feitosFora) === "coletei") r.coletados++; m.set(a.regiao, r); }
  return [...m.values()].sort((a, b) => b.total - a.total);
}

// ---------- Meta financeira (usa o motor da calculadora de dinheiro; nada é somado ao saldo aqui) ----------
/**
 * Quanto um achado adianta a meta do jogador, ANTES da coleta: é projeção, o saldo de verdade não muda.
 * Devolve null quando não há meta, quando ela já foi batida ou quando o achado não tem valor conhecido.
 */
export function impactoNaMeta(saldo: number | null, meta: number | null, valor: number | null) {
  if (valor === null || valor <= 0) return null;
  const r = calcularMeta({ saldo, meta, ganhoPorHora: null, minutosPorSessao: null });
  if (r.restante === null || r.restante <= 0 || meta === null) return null;
  const saldoProjetado = r.saldo + valor;
  return { saldoAtual: r.saldo, saldoProjetado, restanteProjetado: Math.max(0, meta - saldoProjetado), fatiaDoQueFalta: Math.min(100, (valor / r.restante) * 100) };
}
/** Lançamento da coleta no controle da calculadora de dinheiro: id fixo por achado, então registrar duas vezes não duplica. */
export const idDoLancamento = (achadoId: string) => `achado:${achadoId}`;
export function lancamentoDaColeta(achadoId: string, recebido: number | null, existentes: { id: string }[]) {
  if (recebido === null || !(recebido > 0) || existentes.some((m) => m.id === idDoLancamento(achadoId))) return null;
  return { id: idDoLancamento(achadoId), tipo: "receita" as const, valor: Math.round(recebido), categoria: "Achado", quando: "" };
}

// ---------- Modo Caça ao Tesouro ----------
export type ObjetivoDaCaca = "maior_valor" | "na_mao" | "seguro" | "faltam";
export interface Caca { regiao?: string | null; capitulo: number; objetivo: ObjetivoDaCaca; soLugar: boolean; garimpo: Garimpo; feitosFora: string[] }
export interface SugestaoDeCaca { achado: Achado; motivo: string; aviso: string | null }
/**
 * Primeiro tira o que não serve (outra região, capítulo à frente, já coletado, evento quando o jogador só quer lugar);
 * depois ordena pelo objetivo. Não mede distância nem tempo: o arquivo não tem esses dados, e a tela diz isso.
 */
export function planejarCaca(as: Achado[], c: Caca): { sugestoes: SugestaoDeCaca[]; fora: { achado: Achado; porque: string }[] } {
  const fora: { achado: Achado; porque: string }[] = [];
  const ok: Achado[] = [];
  for (const a of as) {
    const e = estadoDe(a.id, c.garimpo, c.feitosFora);
    if (c.regiao && a.regiao !== c.regiao) fora.push({ achado: a, porque: a.regiao ? "Fica em outra região." : "A ficha não diz a região." });
    else if (c.capitulo > 0 && a.capitulo > c.capitulo) fora.push({ achado: a, porque: `Só abre a partir do capítulo ${a.capitulo}.` });
    else if (e === "coletei") fora.push({ achado: a, porque: a.repete === true ? "Você já coletou. A ficha diz que volta, mas não diz quando." : a.repete === false ? "Você já coletou, e essa é uma vez só." : "Você já coletou, e a ficha não diz se volta." });
    else if (c.soLugar && !a.lugarLivre) fora.push({ achado: a, porque: "É encontro, evento ou missão secundária, não um lugar para ir e pegar." });
    else if (c.objetivo === "na_mao" && a.dependeDeVenda) fora.push({ achado: a, porque: "Parte da recompensa só vira dinheiro depois de vender." });
    else if (c.objetivo === "seguro" && (a.risco === "alto" || a.risco === "medio")) fora.push({ achado: a, porque: `A ficha registra ${riscoNome[a.risco].toLowerCase()}.` });
    else ok.push(a);
  }
  const quer = (a: Achado) => (estadoDe(a.id, c.garimpo, c.feitosFora) === "quero" ? 0 : 1);
  const lista = c.objetivo === "seguro" ? ordenar(ok, "risco") : c.objetivo === "faltam" ? ordenar(ok, "selo") : ordenar(ok, "valor");
  lista.sort((a, b) => quer(a) - quer(b));
  const sugestoes = lista.map((a) => {
    const partes = [
      quer(a) === 0 ? "está na sua lista" : null,
      a.valor !== null ? "tem valor relatado" : "tem recompensa registrada, sem valor nas fontes",
      c.regiao ? "fica na região que você escolheu" : null,
      c.objetivo === "seguro" && a.risco ? `a ficha registra ${riscoNome[a.risco].toLowerCase()}` : null,
    ].filter(Boolean);
    const aviso = a.selo === "nao_verificado" ? "Tem relato, mas ainda não confirmamos: pode não estar lá." : a.precisao === "regiao" ? "Só a região é conhecida: o ponto certo ainda não." : a.capitulo === 0 && !a.requisitos ? "A ficha não diz se há requisito." : null;
    return { achado: a, motivo: `Entrou porque ${partes.join(", ")}.`, aviso };
  });
  return { sugestoes, fora };
}

// ---------- Convite nas fichas ----------
/** O achado de uma ficha, quando ela é um. Usado para o quadro "Faro de Grana" dentro da própria ficha. */
export const achadoDaFicha = (fichaId: string, as: Achado[]) => as.find((a) => a.id === fichaId) ?? null;
