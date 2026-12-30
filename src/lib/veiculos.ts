// Radar de carros raros: regras do produto (puro, sem tela nem armazenamento). Dados em veiculos-catalogo.ts + fichas publicadas.
import MiniSearch from "minisearch";
import { catalogoDeVeiculos, type Cor, type Estilo, type TipoDeVeiculo, type Valor, type VeiculoBase } from "./veiculos-catalogo";
import type { PinPrecision, SpoilerLevel, VerificationStatus } from "./types";

export type { Cor, Estilo, TipoDeVeiculo, Valor, VeiculoBase };

export const tipoNome: Record<TipoDeVeiculo, string> = { carro: "Carro", moto: "Moto", militar: "Militar", aeronave: "Aeronave", barco: "Barco" };
export const estiloNome: Record<Estilo, string> = { supercarro: "Supercarro", esportivo: "Esportivo", muscle: "Muscle car", suv: "SUV", picape: "Picape", sedan: "Sedã", conversivel: "Conversível", perua: "Perua" };
export const corNome: Record<Cor, string> = { rosa: "Rosa", roxo: "Roxo", dourado: "Dourado", preto: "Preto", verde: "Verde", vermelho: "Vermelho", azul: "Azul", amarelo: "Amarelo" };

/**
 * Raridade EDITORIAL do site, não do jogo. Sai de regra fixa sobre o que a ficha diz, sem probabilidade inventada:
 * exclusivo = a ficha diz que é único; especial = versão especial de um modelo; fixo = tem ponto conhecido e a ficha não diz que é único;
 * incerto = a existência vem de fonte única ou não testada. Valor em dinheiro não entra na conta.
 */
export type Raridade = "exclusivo" | "especial" | "fixo" | "incerto";
export const raridadeInfo: Record<Raridade, { nome: string; tom: string; porque: string }> = {
  exclusivo: { nome: "Exclusivo", tom: "gold", porque: "A ficha registra este veículo como único." },
  especial: { nome: "Versão especial", tom: "violet", porque: "É uma versão especial de um modelo, com pintura ou peças próprias." },
  fixo: { nome: "Ponto conhecido", tom: "cyan", porque: "Tem lugar conhecido. Nenhuma fonte diz que é único." },
  incerto: { nome: "Raridade não confirmada", tom: "gray", porque: "A presença deste veículo vem de fonte única ou que ninguém testou." },
};
export function raridadeDe(b: VeiculoBase): Raridade {
  if (b.incerto) return "incerto";
  if (b.unico) return "exclusivo";
  if (b.versaoDe || b.marcas.some((m) => /exclusiv/i.test(m))) return "especial";
  return "fixo";
}

/** Como o veículo aparece, segundo a ficha. "horario" e "missao" nunca são tratados como garantia. */
export type Aparicao = "fixo" | "horario" | "missao";
export const aparicaoNome: Record<Aparicao, string> = { fixo: "Lugar fixo", horario: "Aparece em horário certo", missao: "Ligado a missão" };

export interface FichaDeVeiculo {
  id: string; app_ref?: string | null; kind: string; title: string; direct_answer: string; body_md: string; tags: string[];
  chapter: number; progress_required: string | null; character_req: string | null; requirements: string | null; conditions: string | null;
  location_text: string | null; landmark: string | null; repeatable: string | null; missable: string | null;
  pin_precision: PinPrecision | null; verification_status: VerificationStatus; spoiler_level: SpoilerLevel; last_verified_on: string | null; updated_at: string;
  region_slug: string | null; region_name: string | null; game_slug: string; category_slug: string; slug: string;
}

export interface Veiculo extends VeiculoBase {
  url: string; fichaTitulo: string; raridade: Raridade; aparicao: Aparicao;
  regiao: string | null; regiaoNome: string | null; capitulo: number; onde: string | null; referencia: string | null;
  requisitos: string | null; condicoes: string | null; personagem: string | null;
  /** true/false = a ficha diz; null = a ficha não diz. */
  perdivel: boolean | null; voltaAAparecer: boolean | null;
  precisao: PinPrecision | null; selo: VerificationStatus; spoiler: SpoilerLevel; conferidoEm: string | null; atualizado: string; appRef: string | null;
  /** Rastreador: o do catálogo ou, na ficha de um veículo só, o das linhas "Ficha técnica". Vazio = a ficha não diz. Dois = as fontes discordam. */
  rastreadores: Rastreador[];
  /** Id que o comparador do app aceita: só fichas da categoria Veículos (confirmado com a sessão do app em 08/12/2026). */
  refComparador: string | null;
}

export type Rastreador = NonNullable<VeiculoBase["rastreador"]>;
/** Na ordem do menos para o mais arriscado. Pedido do dono em 30/12/2026: saber de cara se tem rastreador e de que tipo. */
export const RASTREADORES: readonly { id: Rastreador; nome: string; curto: string; tom: string }[] = [
  { id: "nao", nome: "Sem rastreador", curto: "sem rastreador", tom: "ok" },
  { id: "sim", nome: "Rastreador comum", curto: "rastreador comum", tom: "gold" },
  { id: "avancado", nome: "Rastreador avançado", curto: "rastreador avançado", tom: "orange" },
];
const TIPO_DO_RASTREADOR: Record<string, Rastreador> = { "não": "nao", nao: "nao", sim: "sim", "avançado": "avancado", avancado: "avancado" };
/** Lê "- Ficha técnica: ...; rastreador avançado; ..." (cada linha é uma fonte). Sem a linha, devolve vazio: nada é deduzido. */
export function rastreadoresDoTexto(corpo: string | null | undefined): Rastreador[] {
  const achados = new Set<Rastreador>();
  for (const m of (corpo ?? "").matchAll(/- Ficha técnica: [^\n]*/g)) { const t = /rastreador (não|nao|sim|avançado|avancado)/i.exec(m[0])?.[1].toLowerCase(); if (t) achados.add(TIPO_DO_RASTREADOR[t]); }
  return RASTREADORES.map((r) => r.id).filter((id) => achados.has(id));
}
const juntarRastreadores = (doCatalogo: Rastreador | null, doTexto: Rastreador[]) => RASTREADORES.map((r) => r.id).filter((id) => id === doCatalogo || doTexto.includes(id));
/** "sem rastreador", "rastreador comum ou rastreador avançado". Nulo quando a ficha não diz. */
export const rotuloDoRastreador = (rs: Rastreador[]): string | null => (rs.length ? rs.map((id) => RASTREADORES.find((r) => r.id === id)!.curto).join(" ou ") : null);

const simNao = (t: string | null | undefined): boolean | null => { const s = (t ?? "").trim().toLowerCase(); return s.startsWith("sim") ? true : s.startsWith("não") || s.startsWith("nao") ? false : null; };
const semNa = (t: string | null) => (t && t.trim().toLowerCase() !== "n/a" ? t : null);

export function montarVeiculos(fichas: FichaDeVeiculo[], catalogo: VeiculoBase[] = catalogoDeVeiculos): Veiculo[] {
  const porId = new Map(fichas.map((f) => [f.id, f]));
  const out: Veiculo[] = [];
  for (const b of catalogo) {
    const f = porId.get(b.ficha);
    if (!f || f.verification_status === "desmentido") continue; // ficha fora do ar = veículo fora do radar
    const aparicao: Aparicao = f.category_slug === "missoes-secretas" || /miss[ãa]o|dubious provenance/i.test(f.location_text ?? "") ? "missao" : /por volta d|só das|\bh\b|\d+h/i.test(f.conditions ?? "") ? "horario" : "fixo";
    out.push({
      ...b, url: `/${f.game_slug}/${f.category_slug}/${f.slug}/`, fichaTitulo: f.title, raridade: raridadeDe(b), aparicao,
      regiao: f.region_slug, regiaoNome: f.region_name, capitulo: Number(f.chapter) || 0, onde: f.location_text, referencia: f.landmark,
      requisitos: semNa(f.requirements), condicoes: semNa(f.conditions), personagem: semNa(f.character_req),
      perdivel: simNao(f.missable), voltaAAparecer: simNao(f.repeatable),
      precisao: f.pin_precision, selo: f.verification_status, spoiler: f.spoiler_level, conferidoEm: f.last_verified_on, atualizado: f.updated_at, appRef: f.app_ref ?? null,
      rastreadores: juntarRastreadores(b.rastreador, catalogo.filter((x) => x.ficha === b.ficha).length === 1 ? rastreadoresDoTexto(f.body_md) : []),
      refComparador: f.category_slug === "veiculos" ? f.app_ref ?? null : null,
    });
  }
  const pesoR: Record<Raridade, number> = { exclusivo: 0, especial: 1, fixo: 2, incerto: 3 };
  const pesoS: Record<VerificationStatus, number> = { testado: 0, confirmado: 1, provavel: 2, nao_verificado: 3, desmentido: 4 };
  return out.sort((a, b) => pesoR[a.raridade] - pesoR[b.raridade] || pesoS[a.selo] - pesoS[b.selo] || a.nome.localeCompare(b.nome, "pt-BR"));
}

export const veiculosDaFicha = (fichaId: string, catalogo: VeiculoBase[] = catalogoDeVeiculos) => catalogo.filter((b) => b.ficha === fichaId);

// ---------- Busca ----------
const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
// Sinônimos e apelidos. Os de carro real só ligam a palavra ao que a FICHA compara (campo `lembra`), nunca a um modelo por conta própria.
const SINONIMOS = [
  ["carro", "carros", "carango", "nave", "maquina", "veiculo", "veiculos", "car", "cars", "vehicle"],
  ["moto", "motos", "motocicleta", "bike", "motorcycle", "chopper"],
  ["supercarro", "superesportivo", "supercar", "hipercarro", "hypercar", "exotico", "exotic"],
  ["esportivo", "sports", "sport"],
  ["muscle", "musculoso", "v8"],
  ["picape", "caminhonete", "pickup", "truck"],
  ["suv", "jipe", "utilitario"],
  ["sedan", "seda"],
  ["conversivel", "convertible", "cabriolet", "teto aberto"],
  ["perua", "wagon"],
  ["tanque", "tank", "blindado", "militar"],
  ["helicoptero", "helicopter", "heli"],
  ["caca", "cacas", "jato", "jet", "aviao"],
  ["iate", "iates", "barco", "yacht", "lancha"],
  ["dourado", "ouro", "gold", "golden", "blinged"],
  ["rosa", "pink"], ["roxo", "roxa", "purple", "lilas"], ["preto", "preta", "black"], ["verde", "green"], ["vermelho", "vermelha", "red"], ["azul", "blue"], ["amarelo", "amarela", "yellow"],
  ["unico", "unica", "exclusivo", "exclusiva", "unique", "raro", "rara", "raros", "rare", "secreto", "secretos", "secret", "iconico", "iconicos", "escondido", "escondidos", "hidden"],
  ["nitro", "nos", "turbo"],
  ["destaque", "standout", "especial", "especiais", "special"],
  ["garagem", "garage"], ["mansao", "mansion", "vila"],
  ["velozes", "furiosos", "fast", "furious", "toretto", "dom"],
  ["caca-fantasmas", "ghostbusters", "ecto"],
];
const SIN = new Map<string, string[]>();
for (const g of SINONIMOS) for (const w of g) SIN.set(w, g);
const PARADA = new Set(["de", "do", "da", "dos", "das", "o", "a", "os", "as", "em", "no", "na", "nos", "nas", "um", "uma", "e", "gta", "6", "vi", "para", "que", "com", "perto", "qual", "onde", "fica", "como", "the", "of", "encontrar", "achar", "pegar", "parecido", "parecida", "tipo", "esse", "essa", "tem"]);

const GENERICAS = new Set(["carro", "carros", "carango", "nave", "naves", "maquina", "veiculo", "veiculos", "car", "cars", "vehicle", "vehicles"]);

interface Doc { id: string; nome: string; fabricante: string; estilo: string; cores: string; marcas: string; lembra: string; regiao: string; onde: string; apoio: string }
const paraDoc = (v: Veiculo): Doc => ({
  id: v.id, nome: `${v.nome} ${v.versaoDe ?? ""}`, fabricante: v.fabricante ?? "", estilo: `${v.estilo ? estiloNome[v.estilo] : ""} ${tipoNome[v.tipo]}`, cores: v.cores.map((c) => corNome[c]).join(" "),
  marcas: `${v.marcas.join(" ")} ${rotuloDoRastreador(v.rastreadores) ?? ""}`, lembra: v.lembra ?? "", regiao: v.regiaoNome ?? "", onde: `${v.onde ?? ""} ${v.referencia ?? ""}`,
  apoio: `${v.fichaTitulo} veiculo de destaque standout ${v.unico ? "unico exclusivo" : ""} ${v.raridade === "especial" ? "versao especial" : ""}`,
});
export function indiceDeVeiculos(veiculos: Veiculo[]) {
  const ms = new MiniSearch<Doc>({
    fields: ["nome", "fabricante", "estilo", "cores", "marcas", "lembra", "regiao", "onde", "apoio"], storeFields: ["id"],
    tokenize: (t) => normalize(t).split(/[^a-z0-9]+/).filter(Boolean),
    processTerm: (t) => (PARADA.has(t) ? null : t),
    searchOptions: { boost: { nome: 4, fabricante: 3, lembra: 3, cores: 2.5, estilo: 2.5, marcas: 2, regiao: 1.5 }, prefix: true, fuzzy: (t) => (t.length > 3 && !/^\d+$/.test(t) ? 0.25 : false), combineWith: "OR" },
  });
  ms.addAll(veiculos.map(paraDoc));
  return ms;
}
export function expandirBuscaDeVeiculo(q: string) {
  const palavras = normalize(q).split(/[^a-z0-9]+/).filter((w) => w && !PARADA.has(w));
  // "carro", "nave" e afins valem para quase tudo: só contam quando são a busca inteira.
  const especificas = palavras.filter((w) => !GENERICAS.has(w));
  const originais = especificas.length ? especificas : palavras;
  const extra = new Set<string>();
  for (const w of originais) for (const s of SIN.get(w) ?? []) if (!originais.includes(s)) extra.add(s);
  return { originais, todos: [...originais, ...extra].join(" ") };
}
/** Ids do mais para o menos relevante, com as palavras que casaram (para explicar o resultado). null = busca vazia. */
export function buscarVeiculos(ms: MiniSearch<Doc>, q: string): { id: string; casou: string[] }[] | null {
  const { originais, todos } = expandirBuscaDeVeiculo(q);
  if (originais.length === 0) return null;
  const res = ms.search(todos, { boostTerm: (t) => (originais.some((o) => t.startsWith(o) || o.startsWith(t)) ? 2 : 0.5) });
  if (res.length === 0) return [];
  const topo = res[0].score;
  // Fica quem pontuou perto do primeiro, e também quem casou com todas as palavras (mesmo por sinônimo, como "gold" e dourado).
  return res.map((r) => ({ id: String(r.id), score: r.score, casou: originais.filter((o) => r.terms.some((t) => t.startsWith(o) || o.startsWith(t) || (SIN.get(o) ?? []).includes(t))) }))
    .filter((r) => r.score >= topo * 0.15 || r.casou.length === originais.length).map(({ id, casou }) => ({ id, casou }));
}

// ---------- Filtros (só o que os dados sustentam) ----------
export interface Filtro { tipo?: TipoDeVeiculo; estilo?: Estilo; cor?: Cor; regiao?: string; raridade?: Raridade; fabricante?: string; comVenda?: boolean; rastreador?: Rastreador }
export function filtrar(vs: Veiculo[], f: Filtro): Veiculo[] {
  return vs.filter((v) => (!f.tipo || v.tipo === f.tipo) && (!f.estilo || v.estilo === f.estilo) && (!f.cor || v.cores.includes(f.cor)) && (!f.regiao || v.regiao === f.regiao)
    && (!f.raridade || v.raridade === f.raridade) && (!f.fabricante || v.fabricante === f.fabricante) && (!f.comVenda || v.venda !== null) && (!f.rastreador || v.rastreadores.includes(f.rastreador)));
}
/** As opções de cada filtro com a contagem. Opção sem nenhum veículo não aparece. */
export function opcoes(vs: Veiculo[]) {
  const conta = <K extends string>(chaves: (v: Veiculo) => K[]) => { const m = new Map<K, number>(); for (const v of vs) for (const k of chaves(v)) m.set(k, (m.get(k) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  return {
    tipos: conta((v) => [v.tipo]), estilos: conta((v) => (v.estilo ? [v.estilo] : [])), cores: conta((v) => v.cores), raridades: conta((v) => [v.raridade]),
    rastreadores: RASTREADORES.map((r) => [r.id, vs.filter((v) => v.rastreadores.includes(r.id)).length] as [Rastreador, number]).filter(([, n]) => n > 0),
    fabricantes: conta((v) => (v.fabricante ? [v.fabricante] : [])).filter(([, n]) => n >= 2),
    regioes: [...new Map(vs.filter((v) => v.regiao).map((v) => [v.regiao!, v.regiaoNome ?? v.regiao!]))].map(([slug, nome]) => ({ slug, nome, total: vs.filter((v) => v.regiao === slug).length })).sort((a, b) => b.total - a.total),
  };
}

// ---------- Páginas de grupo (só as que têm conteúdo próprio) ----------
export const MIN_POR_GRUPO = 3;
export const grupos: { slug: string; nome: string; titulo: string; texto: string; filtro: Filtro }[] = [
  { slug: "unicos", nome: "Carros únicos", titulo: "Carros únicos do GTA 6", texto: "Os veículos que as fichas registram como únicos: só existe aquele, naquele lugar. Perdeu, pode não ter outro.", filtro: { raridade: "exclusivo" } },
  { slug: "versoes-especiais", nome: "Versões especiais", titulo: "Versões especiais de carros do GTA 6", texto: "Modelos conhecidos com pintura, placa ou peças que você não acha na versão comum.", filtro: { raridade: "especial" } },
  { slug: "supercarros", nome: "Supercarros", titulo: "Supercarros e hipercarros do GTA 6", texto: "Os que as fichas descrevem como supercarro ou hipercarro, com o lugar de cada um.", filtro: { estilo: "supercarro" } },
  { slug: "muscle-cars", nome: "Muscle cars", titulo: "Muscle cars do GTA 6", texto: "Capô comprido, motor grande e, às vezes, um compressor saindo para fora.", filtro: { estilo: "muscle" } },
  { slug: "motos", nome: "Motos", titulo: "Motos raras do GTA 6", texto: "As motos de destaque que o arquivo já registrou.", filtro: { tipo: "moto" } },
  { slug: "para-vender", nome: "Para vender", titulo: "Carros para vender no GTA 6", texto: "Só os veículos em que alguma fonte dá o valor de venda. O valor é o relatado, e muda com o estado do carro.", filtro: { comVenda: true } },
];
export const gruposComPagina = (vs: Veiculo[]) => grupos.map((g) => ({ ...g, total: filtrar(vs, g.filtro).length })).filter((g) => g.total >= MIN_POR_GRUPO);
export const regioesComPaginaDeVeiculos = (vs: Veiculo[]) => opcoes(vs).regioes.filter((r) => r.total >= MIN_POR_GRUPO);

// ---------- Coleção (registro manual do jogador; nada é sincronizado com o jogo) ----------
export type Situacao = "quero" | "encontrado" | "guardado" | "vendido" | "perdido";
export const situacaoNome: Record<Situacao, string> = { quero: "Quero encontrar", encontrado: "Encontrado", guardado: "Guardado na garagem", vendido: "Vendido", perdido: "Perdido" };
/** "Já achei" = encontrado, guardado, vendido ou perdido. "Quero" ainda não achou. */
export const jaAchou = (s: Situacao | undefined) => Boolean(s && s !== "quero");
export function progressoDaColecao(vs: Veiculo[], garagem: Record<string, Situacao>) {
  const achados = vs.filter((v) => jaAchou(garagem[v.id]));
  const porChave = (chave: (v: Veiculo) => string | null, nome: (v: Veiculo) => string) => {
    const m = new Map<string, { nome: string; total: number; achados: number }>();
    for (const v of vs) { const k = chave(v); if (!k) continue; const g = m.get(k) ?? { nome: nome(v), total: 0, achados: 0 }; g.total++; if (jaAchou(garagem[v.id])) g.achados++; m.set(k, g); }
    return [...m.values()].sort((a, b) => b.total - a.total);
  };
  return { total: vs.length, achados: achados.length, quero: vs.filter((v) => garagem[v.id] === "quero").length, guardados: vs.filter((v) => garagem[v.id] === "guardado").length,
    porTipo: porChave((v) => v.tipo, (v) => tipoNome[v.tipo]), porRegiao: porChave((v) => v.regiao, (v) => v.regiaoNome ?? "") };
}

// ---------- Modo Caçada ----------
export type ObjetivoDaCacada = "raros" | "vender" | "colecao" | "disponiveis";
export interface Cacada { regiao?: string | null; capitulo: number; objetivo: ObjetivoDaCacada; soNaoAchados: boolean; garagem: Record<string, Situacao> }
export interface Sugestao { veiculo: Veiculo; motivo: string; aviso: string | null }
/**
 * Primeiro tira o que não serve (outra região, capítulo à frente, já achado quando o jogador pediu só os que faltam);
 * depois ordena pelo objetivo. Veículo sem requisito conhecido NÃO é tirado: vai com o aviso de que a ficha não diz.
 */
export function planejarCacada(vs: Veiculo[], c: Cacada): { sugestoes: Sugestao[]; fora: { veiculo: Veiculo; porque: string }[] } {
  const fora: { veiculo: Veiculo; porque: string }[] = [];
  const ok: Veiculo[] = [];
  for (const v of vs) {
    if (c.regiao && v.regiao !== c.regiao) fora.push({ veiculo: v, porque: v.regiao ? "Fica em outra região." : "A ficha não diz a região." });
    else if (c.capitulo > 0 && v.capitulo > c.capitulo) fora.push({ veiculo: v, porque: `Só abre a partir do capítulo ${v.capitulo}.` });
    else if (c.soNaoAchados && jaAchou(c.garagem[v.id])) fora.push({ veiculo: v, porque: "Você já marcou como encontrado." });
    else if (c.objetivo === "vender" && !v.venda) fora.push({ veiculo: v, porque: "Nenhuma fonte dá o valor de venda." });
    else ok.push(v);
  }
  const pesoR: Record<Raridade, number> = { exclusivo: 0, especial: 1, fixo: 2, incerto: 3 };
  const pesoS: Record<VerificationStatus, number> = { testado: 0, confirmado: 1, provavel: 2, nao_verificado: 3, desmentido: 4 };
  const quer = (v: Veiculo) => (c.garagem[v.id] === "quero" ? 0 : 1);
  ok.sort((a, b) => c.objetivo === "vender" ? (b.venda?.max ?? 0) - (a.venda?.max ?? 0)
    : c.objetivo === "disponiveis" ? pesoS[a.selo] - pesoS[b.selo] || a.capitulo - b.capitulo
    : quer(a) - quer(b) || pesoR[a.raridade] - pesoR[b.raridade] || pesoS[a.selo] - pesoS[b.selo]);
  const sugestoes = ok.map((v) => {
    const partes = [
      c.garagem[v.id] === "quero" ? "está na sua lista de desejos" : null,
      c.objetivo === "vender" && v.venda ? "tem valor de venda relatado" : v.raridade === "exclusivo" ? "a ficha registra como único" : v.raridade === "especial" ? "é versão especial" : "tem lugar conhecido",
      c.regiao ? "fica na região que você escolheu" : null,
      !jaAchou(c.garagem[v.id]) ? "você ainda não marcou como encontrado" : null,
    ].filter(Boolean);
    const aviso = v.incerto ? "Vem de fonte única ou não testada: pode não estar lá." : v.aparicao === "horario" ? "Aparece em horário certo, sem garantia: pode pedir mais de uma passada." : v.capitulo === 0 && !v.requisitos ? "A ficha não diz se há requisito." : null;
    return { veiculo: v, motivo: `Entrou porque ${partes.join(", ")}.`, aviso };
  });
  return { sugestoes, fora };
}

export const fmtFaixa = (x: Valor, fmt: (n: number) => string) => (x.min === x.max ? fmt(x.min) : `${fmt(x.min)} a ${fmt(x.max)}`);

// ---------- "Achei um carro e não sei qual é" (sem IA: só as pistas que o jogador marca) ----------
export interface Pistas { tipo?: TipoDeVeiculo; estilo?: Estilo; cor?: Cor; regiao?: string }
export interface Candidato { veiculo: Veiculo; bateu: string[]; naoSabe: string[] }
/**
 * Sai da lista só o que a ficha CONTRADIZ (ex.: você viu um verde e a ficha diz rosa).
 * Onde a ficha não diz nada, o veículo continua como candidato, com o aviso do que falta. Desconhecido não é "não".
 */
export function identificar(vs: Veiculo[], p: Pistas): Candidato[] {
  const out: Candidato[] = [];
  for (const v of vs) {
    const bateu: string[] = [], naoSabe: string[] = [];
    if (p.tipo) { if (v.tipo !== p.tipo) continue; bateu.push(tipoNome[v.tipo].toLowerCase()); }
    if (p.estilo) { if (v.estilo === null) naoSabe.push("o estilo"); else if (v.estilo !== p.estilo) continue; else bateu.push(estiloNome[v.estilo].toLowerCase()); }
    if (p.cor) { if (v.cores.length === 0) naoSabe.push("a cor"); else if (!v.cores.includes(p.cor)) continue; else bateu.push(`cor ${corNome[p.cor].toLowerCase()}`); }
    if (p.regiao) { if (v.regiao === null) naoSabe.push("a região"); else if (v.regiao !== p.regiao) continue; else bateu.push(`fica em ${v.regiaoNome}`); }
    out.push({ veiculo: v, bateu, naoSabe });
  }
  return out.sort((a, b) => b.bateu.length - a.bateu.length);
}
export const temPista = (p: Pistas) => Boolean(p.tipo || p.estilo || p.cor || p.regiao);

/** Endereço da calculadora de dinheiro já com o custo do registro como meta. Só existe quando a ficha traz o valor. */
export const linkDaMeta = (game: string, v: { nome: string; registro: Valor | null }) =>
  v.registro ? `/${game}/calculadora-de-dinheiro/?meta=${v.registro.max}&nome=${encodeURIComponent(`Registrar ${v.nome}`.slice(0, 40))}` : null;

// ---------- Comparador de veículos (no aplicativo) ----------
/**
 * Objetivos do comparador do app que já funcionam com o guia de hoje (conferido com a sessão do app em 08/12/2026, commit 5f65b71).
 * Os de desempenho (mais rápido, fugir, fora de estrada) ficam de fora até o app ter as notas: o site não promete "o mais rápido".
 */
export type ObjetivoDoComparador = "facilDePegar" | "antesQueSuma" | "colecionar" | "guardar" | "vender";
export const MAX_NO_COMPARADOR = 4;
/**
 * Link do comparador do app com os veículos já escolhidos. O id é o da ficha no app (`app_ref`), o mesmo de /app/s/<id>.
 * Sem repetidos, até quatro, e ficha sem `app_ref` fica de fora. Sem nenhum, abre o comparador vazio.
 */
export function linkDoComparador(appBase: string, appRefs: (string | null | undefined)[], objetivo: ObjetivoDoComparador, campanha: string): string {
  const ids = [...new Set(appRefs.filter((x): x is string => Boolean(x && /^[a-z0-9-]+$/.test(x))))].slice(0, MAX_NO_COMPARADOR);
  const p = new URLSearchParams();
  if (ids.length) p.set("v", ids.join(","));
  p.set("o", objetivo);
  p.set("utm_source", "site"); p.set("utm_medium", "comparador"); p.set("utm_campaign", campanha);
  return `${appBase.replace(/\/$/, "")}/app/carros/comparar?${p.toString().replace(/%2C/g, ",")}`;
}
/** O objetivo que faz sentido para um veículo: vender quando a ficha tem valor de venda; senão, colecionar. */
/** Só pede o objetivo para quem pode entrar no comparador. */
export const objetivoDoVeiculo = (v: Pick<Veiculo, "venda">): ObjetivoDoComparador => (v.venda ? "vender" : "colecionar");
