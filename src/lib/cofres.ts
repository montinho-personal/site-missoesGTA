// Buscador de códigos e senhas de cofres.
// Regra de ouro: NADA aqui é digitado à mão. Cada registro sai de uma ficha publicada:
// os códigos vêm da seção "## Códigos" da ficha, e os cofres sem código vêm das frases do passo a passo.
// Corrigir a ficha corrige a ferramenta. Não existe segunda base para manter.
import MiniSearch from "minisearch";
import { normalize } from "./search";
import type { SpoilerLevel, VerificationStatus } from "./types";

export type TipoDeTrava = "cofre" | "porta" | "garagem" | "computador" | "outro";

export const tipoLabel: Record<TipoDeTrava, string> = {
  cofre: "Cofre", porta: "Porta ou teclado", garagem: "Garagem", computador: "Computador", outro: "Outra senha",
};

export interface ItemDeCofre {
  /** Estável enquanto o código e o rótulo não mudam: é o que o progresso do jogador guarda. */
  id: string;
  /** null = abre sem código (arrombando, forçando); o texto de `abre` explica como. */
  codigo: string | null;
  /** O que o código abre, ou a frase da ficha que diz como o cofre abre. */
  abre: string;
  tipo: TipoDeTrava;
}

export interface LocalDeCofre {
  id: string; url: string; titulo: string;
  regiao: string | null; regiaoNome: string | null;
  capitulo: number; progresso: string | null; personagem: string | null;
  recompensa: string | null; /** Maior valor em dinheiro citado na ficha (teto, não garantia); null quando a ficha não tem valor. */ valor: number | null; onde: string | null; referencia: string | null;
  selo: VerificationStatus; spoiler: SpoilerLevel;
  conferidoEm: string | null; versao: string | null; atualizado: string;
  tags: string[]; itens: ItemDeCofre[];
  /** id da mesma ficha no aplicativo (link direto /app/s/<id>); null quando a ficha ainda não está lá. */
  appRef: string | null;
}

/** O mínimo de uma ficha que a ferramenta precisa. `Entry` do site serve. */
export interface FichaBase {
  id: string; app_ref?: string | null; kind: string; title: string; direct_answer: string; summary: string; body_md: string;
  steps: string[]; tags: string[]; chapter: number; progress_required: string | null; character_req: string | null;
  reward: string | null; reward_value?: number | null; location_text: string | null; landmark: string | null;
  verification_status: VerificationStatus; spoiler_level: SpoilerLevel;
  last_verified_on: string | null; game_version: string | null; updated_at: string;
  region_slug: string | null; region_name: string | null; game_slug: string; category_slug: string; slug: string;
}

const SECAO = /(^|\n)## Códigos\s*\n+((?:- .*(?:\n|$))+)(?:\n*Os códigos valem o que vale o selo desta ficha[^\n]*(?:\n|$))?/;

/** Lê as linhas "- **CÓDIGO**: o que abre" da seção "## Códigos" de uma ficha. */
export function extrairCodigos(body: string | null | undefined): { codigo: string; abre: string }[] {
  const m = SECAO.exec(body ?? "");
  if (!m) return [];
  return m[2].split("\n").map((l) => /^- \*\*(.+?)\*\*:?\s*(.*)$/.exec(l.trim())).filter((x): x is RegExpExecArray => Boolean(x))
    .map((x) => ({ codigo: x[1].trim(), abre: x[2].trim() || "Cofre" }));
}

/** O texto da ficha sem a seção de códigos (a página mostra os códigos num quadro próprio, no topo). */
export function semSecaoDeCodigos(body: string): string {
  return body.replace(SECAO, "$1").replace(/^\n+/, "").trim();
}

export function tipoDaTrava(abre: string): TipoDeTrava {
  const t = normalize(abre);
  if (/\bnao e do cofre\b/.test(t)) return "porta";
  if (/\bcofre/.test(t)) return "cofre";
  if (/\bgaragem/.test(t)) return "garagem";
  if (/\b(computador|laptop|notebook|pc)\b/.test(t)) return "computador";
  if (/\b(porta|portao|teclado|alcapao)\b/.test(t)) return "porta";
  return "outro";
}

// Cofre sem código só entra quando a própria ficha diz como ele abre. Frase que só cita um cofre de passagem fica de fora.
const ABRE_SEM_CODIGO = /\b(arromb\w+|forc\w+|sem codigo|nao tem codigo|abre na mao|break open|chave de fenda|opcao de arrombar)\b/;
export function cofresSemCodigo(steps: string[]): string[] {
  return steps.filter((s) => { const t = normalize(s); return /\bcofre/.test(t) && ABRE_SEM_CODIGO.test(t) && !/\bcodigo \d/.test(t); });
}

const slugDe = (s: string) => normalize(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32);

/** Monta os registros da ferramenta a partir das fichas publicadas. Guias (kind "guia") não viram local. */
export function montarLocais(fichas: FichaBase[]): LocalDeCofre[] {
  const out: LocalDeCofre[] = [];
  for (const f of fichas) {
    if (f.kind === "guia") continue;
    const codigos = extrairCodigos(f.body_md);
    const itens: ItemDeCofre[] = codigos.map((c) => ({ id: `${f.id}:${slugDe(c.codigo)}`, codigo: c.codigo, abre: c.abre, tipo: tipoDaTrava(c.abre) }));
    if (itens.every((i) => i.tipo !== "cofre")) {
      for (const [n, frase] of cofresSemCodigo(f.steps).entries()) itens.push({ id: `${f.id}:sem-codigo-${n + 1}`, codigo: null, abre: frase, tipo: "cofre" });
    }
    if (itens.length === 0) continue;
    out.push({
      id: f.id, url: `/${f.game_slug}/${f.category_slug}/${f.slug}/`, titulo: f.title,
      regiao: f.region_slug, regiaoNome: f.region_name, capitulo: Number(f.chapter) || 0, progresso: f.progress_required,
      personagem: f.character_req && f.character_req.toLowerCase() !== "n/a" ? f.character_req : null,
      recompensa: f.reward, valor: typeof f.reward_value === "number" && f.reward_value > 0 ? Math.round(f.reward_value) : null, onde: f.location_text, referencia: f.landmark,
      selo: f.verification_status, spoiler: f.spoiler_level, conferidoEm: f.last_verified_on, versao: f.game_version, atualizado: f.updated_at,
      tags: f.tags, itens, appRef: f.app_ref ?? null,
    });
  }
  // Primeiro quem tem código, depois o selo mais forte, depois o nome.
  const peso: Record<VerificationStatus, number> = { testado: 0, confirmado: 1, provavel: 2, nao_verificado: 3, desmentido: 4 };
  return out.sort((a, b) => Number(b.itens.some((i) => i.codigo)) - Number(a.itens.some((i) => i.codigo)) || peso[a.selo] - peso[b.selo] || a.titulo.localeCompare(b.titulo, "pt-BR"));
}

export const contarItens = (locais: LocalDeCofre[]) => locais.reduce((n, l) => n + l.itens.length, 0);
export const contarCodigos = (locais: LocalDeCofre[]) => locais.reduce((n, l) => n + l.itens.filter((i) => i.codigo).length, 0);

/** Região só ganha página própria com conteúdo de verdade: pelo menos 3 lugares. */
export const MIN_LOCAIS_POR_REGIAO = 3;
export function regioesComPagina(locais: LocalDeCofre[]): { slug: string; nome: string; locais: number; codigos: number }[] {
  const m = new Map<string, { slug: string; nome: string; locais: number; codigos: number }>();
  for (const l of locais) {
    if (!l.regiao || !l.regiaoNome) continue;
    const r = m.get(l.regiao) ?? { slug: l.regiao, nome: l.regiaoNome, locais: 0, codigos: 0 };
    r.locais += 1; r.codigos += l.itens.filter((i) => i.codigo).length; m.set(l.regiao, r);
  }
  return [...m.values()].filter((r) => r.locais >= MIN_LOCAIS_POR_REGIAO).sort((a, b) => b.locais - a.locais);
}

// ---------- Busca ----------
// Como o jogador descreve o lugar x como a ficha escreve (português, inglês e apelido). Cada grupo é intercambiável.
const SINONIMOS = [
  ["cofre", "cofres", "safe", "safes", "vault", "caixa forte"],
  ["senha", "senhas", "codigo", "codigos", "code", "codes", "combinacao", "combinacoes", "combination", "password", "pin", "numero"],
  ["cabana", "barraco", "casebre", "casinha", "choupana", "cabin", "shack", "hut"],
  ["casa", "mansao", "house", "mansion", "safehouse", "esconderijo", "hideout"],
  ["lago", "lagoa", "lake"],
  ["pantano", "brejo", "mangue", "swamp", "marsh"],
  ["garagem", "garage", "oficina"],
  ["armazem", "galpao", "deposito", "warehouse", "storage"],
  ["porto", "portuario", "docas", "estaleiro", "cais", "pier", "dock", "boatworks", "boatyard", "shipping", "yard"],
  ["barco", "lancha", "boat", "boathouse"],
  ["ferro velho", "ferrovelho", "sucata", "desmanche", "junkyard"],
  ["boliche", "bowling"],
  ["hotel", "motel", "pousada"],
  ["bunker", "abrigo", "subsolo", "subterraneo"],
  ["joalheria", "joalherias", "joias", "jewelry", "jewellery", "penhor", "penhores", "pawn", "empeno"],
  ["laboratorio", "lab", "pesquisa", "research"],
  ["trailer", "trailers", "acampamento", "camping", "rv", "park"],
  ["maconha", "erva", "weed", "plantacao", "estufa", "grow"],
  ["metanfetamina", "meth", "droga", "drogas", "trap"],
  ["tenis", "sneaker", "sneakers"],
  ["charuto", "charutos", "cigar"],
  ["ilha", "island", "key"],
  ["caranguejo", "crab", "siri"],
  ["posto", "outpost"],
  // "Sala do tenente" é como os guias chamam o cômodo do cofre do La Cascara Motel; a ficha do app ainda não usa a palavra.
  ["tenente", "lieutenant", "cascara"],
  ["motoqueiro", "motoqueiros", "motoclube", "biker", "bikers"],
  ["policia", "delegacia", "police", "prisao", "presidio", "cadeia"],
  ["teclado", "keypad", "painel"],
  ["computador", "laptop", "notebook", "pc"],
  ["porta", "portao", "door", "gate", "alcapao"],
  ["abandonado", "abandonada", "vazio", "vazia", "ruina"],
  ["escritorio", "office", "sala", "room"],
  ["rosa", "pink"], ["dourado", "dourada", "ouro", "gold", "golden"],
];
const SIN = new Map<string, string[]>();
for (const g of SINONIMOS) for (const w of g) SIN.set(w, g);
const PARADA = new Set(["de", "do", "da", "dos", "das", "o", "a", "os", "as", "em", "no", "na", "nos", "nas", "um", "uma", "e", "gta", "6", "vi", "para", "que", "com", "perto", "qual", "onde", "fica", "como", "abrir", "abre", "the", "of"]);

export function expandirBusca(q: string): { originais: string[]; todos: string } {
  const originais = normalize(q).split(/[^a-z0-9$]+/).filter((w) => w && !PARADA.has(w));
  const extra = new Set<string>();
  for (const w of originais) for (const s of SIN.get(w) ?? []) if (!originais.includes(s)) extra.add(s);
  return { originais, todos: [...originais, ...extra].join(" ") };
}

interface Doc { id: string; titulo: string; abre: string; codigos: string; regiao: string; onde: string; tags: string; apoio: string }
const paraDoc = (l: LocalDeCofre): Doc => ({
  id: l.id, titulo: l.titulo, abre: l.itens.map((i) => i.abre).join(" "), codigos: l.itens.map((i) => i.codigo ?? "").join(" "),
  regiao: l.regiaoNome ?? "", onde: [l.onde, l.referencia].filter(Boolean).join(" "), tags: l.tags.join(" "),
  apoio: [l.recompensa, l.personagem, l.progresso].filter(Boolean).join(" "),
});

export function indiceDeCofres(locais: LocalDeCofre[]) {
  const ms = new MiniSearch<Doc>({
    fields: ["titulo", "abre", "codigos", "regiao", "onde", "tags", "apoio"], storeFields: ["id"],
    tokenize: (t) => normalize(t).split(/[^a-z0-9$]+/).filter(Boolean),
    processTerm: (t) => (PARADA.has(t) ? null : t),
    searchOptions: { boost: { titulo: 4, codigos: 4, tags: 2.5, regiao: 2, abre: 2, onde: 1.5 }, prefix: true, fuzzy: (t) => (t.length > 3 && !/^\d+$/.test(t) ? 0.25 : false), combineWith: "OR" },
  });
  ms.addAll(locais.map(paraDoc));
  return ms;
}

/** Devolve os ids dos locais, do mais para o menos relevante. Busca vazia devolve null (= mostrar tudo). */
export function buscarCofres(ms: MiniSearch<Doc>, q: string): string[] | null {
  const { originais, todos } = expandirBusca(q);
  if (originais.length === 0) return null;
  // Palavra que não aparece em ficha nenhuma (ex.: "tenente") só fala pelos sinônimos: eles valem como a palavra digitada.
  // Ela também sai da busca aproximada: "boliche" não pode puxar "police" por parecença quando "bowling" já diz o que é.
  const fortes = new Set<string>();
  const soPelosSinonimos = new Set<string>();
  for (const o of originais) if (ms.search(o, { prefix: false, fuzzy: false }).length === 0 && SIN.has(o)) { soPelosSinonimos.add(o); for (const s of SIN.get(o) ?? []) fortes.add(s); }
  const consulta = todos.split(" ").filter((t) => !soPelosSinonimos.has(t)).join(" ");
  const res = ms.search(consulta, { boostTerm: (t) => (originais.some((o) => t.startsWith(o) || o.startsWith(t)) || fortes.has(t) ? 2 : 0.5) });
  if (res.length === 0) return [];
  // Corta a cauda fraca: quem casou só um sinônimo solto não aparece ao lado de quem casou a descrição inteira.
  const topo = res[0].score;
  // Quem bate com mais palavras digitadas (por elas mesmas ou por um sinônimo) vem antes: "carangejo do pantano" é o caranguejo,
  // que fica numa ilhota do pântano, e não o carro do pântano, que só bate com "pantano".
  const cobre = (r: (typeof res)[number]) => originais.filter((o) => r.queryTerms.some((t) => t === o || (SIN.get(o) ?? []).includes(t))).length;
  return res.filter((r) => r.score >= topo * 0.12).map((r, i) => ({ r, i, c: cobre(r) })).sort((a, b) => b.c - a.c || a.i - b.i).map(({ r }) => String(r.id));
}

/** O termo que vai para a medição: curto, sem e-mail e sem sequência longa de números. Nada que identifique alguém. */
export function limparTermo(q: string): string {
  return normalize(q).replace(/\S+@\S+/g, "").replace(/\d{9,}/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
}

// ---------- Recomendação automática nas fichas ----------
const FALA_DE_COFRE = /\b(cofres?|senha d[oae]|c[oó]digo d[oae] (cofre|porta|garagem|teclado))\b/i;
/** A ficha fala de cofre ou código, mas não tem registro próprio na ferramenta: merece o convite para o buscador. */
export function falaDeCofre(f: { title: string; direct_answer: string; body_md: string; steps: string[]; tags: string[] }): boolean {
  return f.tags.some((t) => t === "safe" || t === "cofre") || FALA_DE_COFRE.test([f.title, f.direct_answer, f.body_md, ...f.steps].join(" "));
}
