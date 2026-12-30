// Tradutor "carro real → nome no GTA 6" (docs/27).
// O jogo não usa marca de verdade: cada equivalência é uma SEMELHANÇA apontada por fontes escritas, nunca licença oficial.
// Só entra o que duas fontes independentes dizem igual (content/vida-real/veiculos.json). A tela escreve "lembra", nunca "é".
// Módulo puro: sem tela, rede, relógio nem armazenamento.
import { normalize } from "./search";
import type { ItemComparavel } from "./comparador";
import type { VeiculoBase } from "./veiculos-catalogo";

/** `semLink`: a fonte é citada pelo nome, sem link clicável (página de loja). */
export interface FonteVR { nome: string; url: string; semLink?: boolean }
/** A marca do jogo e a marca de verdade que as fontes dizem que ela lembra. */
export interface MarcaVR { marcaJogo: string; marcaReal: string; fontes: FonteVR[] }
/** Um veículo do jogo (id de content/estatisticas/veiculos.json) e o carro real que as fontes apontam. `modeloReal` null = as fontes só concordam na marca. */
export interface ModeloVR { id: string; marcaReal: string; modeloReal: string | null; fontes: FonteVR[]; divergencia?: string | null;
  /** Outros carros reais que uma das fontes também cita (o jogo costuma misturar modelos). */
  tambem?: string | null;
  /** Fichas conferidas à mão (onde achar). Quando falta, vale a regra de `fichasDoModelo`. */
  fichas?: string[] }
export interface DadosVR { marcas: MarcaVR[]; modelos: ModeloVR[] }

export interface LinhaVR {
  id: string;
  nomeJogo: string;
  classe: string;
  marcaReal: string;
  modeloReal: string | null;
  /** "Ferrari SF90 Stradale", ou só "Ferrari" quando as fontes concordam só na marca. */
  real: string;
  divergencia: string | null;
  tambem: string | null;
  fontes: FonteVR[];
  /** Fichas do arquivo com esse modelo ou uma versão dele (onde achar). */
  fichas: string[];
  /** Armas: os nomes das versões do modelo que existem no comparador, e os ids para abrir a comparação. */
  versoes?: string[];
  comparar?: string[];
  /** Outros jeitos de procurar a arma de verdade ("colt 1911", "calibre 12"). Só para a busca: não aparece na tela. */
  busca?: string[];
  /** Uma fonte só, ou fontes que discordam: a tela mostra e diz que ainda está sendo verificado (docs/27, seção 7). */
  verificando?: boolean;
  /** O que outra fonte diz que o carro lembra. */
  outras?: { real: string; fontes: FonteVR[] }[];
  /** Não tem página de notas própria no comparador. */
  semNotas?: boolean;
}
export interface GrupoVR { marcaReal: string; ancora: string; marcasDoJogo: string[]; fontesDaMarca: FonteVR[]; linhas: LinhaVR[];
  /** Fichas de outros carros da marca do jogo (a ligação é só de marca, não de modelo). */
  fichasDaMarca: string[] }

export const MIN_FONTES = 2;

export const limparVR = (s: string) => normalize(s).replace(/['’`´]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
export const ancoraDaMarca = (marca: string) => limparVR(marca).replace(/ /g, "-");

/** Do jeito que o brasileiro chama: o termo digitado vira também o nome que a fonte usa. */
const SINONIMOS: Record<string, string[]> = {
  fusca: ["beetle"], kombi: ["type 2", "transporter", "bus"], vw: ["volkswagen"], volks: ["volkswagen"], chevy: ["chevrolet"], gm: ["chevrolet"],
  merc: ["mercedes"], mercedes: ["mercedes benz"], bmw: ["bmw"], lambo: ["lamborghini"], lamborguini: ["lamborghini"], ferari: ["ferrari"], porshe: ["porsche"], porche: ["porsche"],
  ak: ["ak 47", "akm", "kalashnikov"], ak47: ["ak 47", "akm", "kalashnikov"], ar15: ["ar 15"], ar: ["ar 15"], m4: ["m4", "ar 15"], m16: ["m16", "ar 15"],
  deagle: ["desert eagle"], colt: ["colt"], "1911": ["1911", "m1911"], doze: ["12"], calibre: ["gauge"], bazuca: ["rpg"], fuzil: ["fuzil", "rifle"], "38": ["38"], trintaeoito: ["38"],
  wagon: ["classe g"], gwagon: ["classe g"], g63: ["classe g"], r34: ["skyline"], corveta: ["corvette"], vette: ["corvette"], toretto: ["charger"], dom: ["charger", "chevelle"],
  skyline: ["gt r", "gtr"], gtr: ["gt r", "skyline"], harley: ["harley davidson"], camaro: ["camaro"], mustang: ["mustang"], rolls: ["rolls royce"], land: ["land rover"],
};

/** Palavras do nome que não são o modelo: o fabricante e o ano ('70, 1965). */
function palavrasDoModelo(nome: string, fabricante: string | null): string[] {
  const fab = new Set(limparVR(fabricante ?? "").split(" ").filter(Boolean));
  return limparVR(nome).split(" ").filter((w) => w && !fab.has(w) && !/^\d{2,4}$/.test(w));
}

/** Fichas do catálogo que têm esse modelo ou uma versão dele: todas as palavras do modelo aparecem no nome ou no "versão de". */
export function fichasDoModelo(item: ItemComparavel, catalogo: VeiculoBase[]): string[] {
  const fab = item.detalhes.find((d) => d.rotulo === "Fabricante")?.valor ?? null;
  const modelo = palavrasDoModelo(item.nome, fab);
  if (modelo.length === 0) return [];
  const out: string[] = [];
  for (const c of catalogo) {
    if (c.semNome || c.incerto) continue;
    const alvo = new Set(limparVR(`${c.nome} ${c.versaoDe ?? ""}`).split(" "));
    if (modelo.every((w) => alvo.has(w)) && !out.includes(c.ficha)) out.push(c.ficha);
  }
  return out;
}

/** Só o que tem veículo no comparador e fontes suficientes vira linha. Ordem: marca real, depois modelo real, depois nome no jogo. */
export function montarLinhas(dados: DadosVR, itens: ItemComparavel[], catalogo: VeiculoBase[] = []): LinhaVR[] {
  const porId = new Map(itens.map((i) => [i.id, i]));
  const vistos = new Set<string>();
  const linhas: LinhaVR[] = [];
  for (const m of dados.modelos) {
    const item = porId.get(m.id);
    if (!item || vistos.has(m.id) || m.fontes.length < MIN_FONTES || !m.marcaReal.trim()) continue;
    vistos.add(m.id);
    const modeloReal = m.modeloReal?.trim() || null;
    linhas.push({ id: m.id, nomeJogo: item.nome, classe: item.classe, marcaReal: m.marcaReal.trim(), modeloReal, real: modeloReal ? `${m.marcaReal.trim()} ${modeloReal}` : m.marcaReal.trim(),
      divergencia: m.divergencia?.trim() || null, tambem: m.tambem?.trim() || null, fontes: m.fontes, fichas: m.fichas ? [...m.fichas] : fichasDoModelo(item, catalogo) });
  }
  const pt = (a: string, b: string) => a.localeCompare(b, "pt-BR");
  return linhas.sort((a, b) => pt(a.marcaReal, b.marcaReal) || pt(a.modeloReal ?? "", b.modeloReal ?? "") || pt(a.nomeJogo, b.nomeJogo));
}

/** Armas: a equivalência é por MODELO BASE do jogo ("K17"), que tem várias versões no comparador ("EJ's K17", "Caminos Signature K17"). */
export interface ModeloArmaVR { modelo: string; classe: string; ids: string[]; marcaReal: string; modeloReal: string | null; fontes: FonteVR[]; divergencia?: string | null; tambem?: string | null; busca?: string[] }
export interface DadosArmasVR { marcas: MarcaVR[]; modelos: ModeloArmaVR[] }

/** Uma linha por modelo base, com as versões que existem no comparador. Modelo sem nenhuma versão no comparador ou com menos de duas fontes fica de fora. */
export function montarLinhasDeArmas(dados: DadosArmasVR, itens: ItemComparavel[]): LinhaVR[] {
  const porId = new Map(itens.map((i) => [i.id, i]));
  const vistos = new Set<string>();
  const linhas: LinhaVR[] = [];
  for (const m of dados.modelos) {
    const versoes = m.ids.map((id) => porId.get(id)).filter((i): i is ItemComparavel => !!i);
    if (versoes.length === 0 || m.fontes.length < MIN_FONTES || !m.marcaReal.trim() || vistos.has(m.modelo)) continue;
    vistos.add(m.modelo);
    const modeloReal = m.modeloReal?.trim() || null;
    linhas.push({ id: versoes[0].id, nomeJogo: m.modelo, classe: m.classe, marcaReal: m.marcaReal.trim(), modeloReal, real: modeloReal ? `${m.marcaReal.trim()} ${modeloReal}` : m.marcaReal.trim(),
      divergencia: m.divergencia?.trim() || null, tambem: m.tambem?.trim() || null, fontes: m.fontes, fichas: [], versoes: versoes.map((v) => v.nome), comparar: versoes.slice(0, 3).map((v) => v.id), busca: m.busca ?? [] });
  }
  const pt = (a: string, b: string) => a.localeCompare(b, "pt-BR");
  return linhas.sort((a, b) => pt(a.marcaReal, b.marcaReal) || pt(a.modeloReal ?? "", b.modeloReal ?? "") || pt(a.nomeJogo, b.nomeJogo));
}

/** Fichas cuja recompensa ou título cita uma versão da arma pelo nome inteiro ("EJ's K17"). Nome de uma palavra só é genérico demais e não conta. */
export function fichasDaArma(versoes: string[], fichas: { id: string; texto: string }[], limite = 6): string[] {
  const nomes = versoes.map(limparVR).filter((n) => n.split(" ").length >= 2);
  const out: string[] = [];
  for (const f of fichas) {
    const t = ` ${limparVR(f.texto)} `;
    if (nomes.some((n) => t.includes(` ${n} `)) && !out.includes(f.id)) out.push(f.id);
    if (out.length === limite) break;
  }
  return out;
}

/** Uma prateleira por marca real, com as marcas do jogo que as fontes ligam a ela. Marca sem nenhum modelo conferido ainda aparece, só com a ligação de marca. */
export function agrupar(dados: { marcas: MarcaVR[] }, linhas: LinhaVR[], catalogo: VeiculoBase[] = []): GrupoVR[] {
  const grupos = new Map<string, GrupoVR>();
  const pegar = (marcaReal: string) => {
    const k = ancoraDaMarca(marcaReal);
    if (!grupos.has(k)) grupos.set(k, { marcaReal, ancora: k, marcasDoJogo: [], fontesDaMarca: [], linhas: [], fichasDaMarca: [] });
    return grupos.get(k)!;
  };
  for (const l of linhas) pegar(l.marcaReal).linhas.push(l);
  for (const m of dados.marcas) {
    if (m.fontes.length < MIN_FONTES) continue;
    const g = pegar(m.marcaReal);
    if (!g.marcasDoJogo.includes(m.marcaJogo)) g.marcasDoJogo.push(m.marcaJogo);
    for (const f of m.fontes) if (!g.fontesDaMarca.some((x) => x.url === f.url)) g.fontesDaMarca.push(f);
  }
  for (const g of grupos.values()) {
    const jaTem = new Set(g.linhas.flatMap((l) => l.fichas));
    for (const c of catalogo) if (c.fabricante && g.marcasDoJogo.includes(c.fabricante) && !c.incerto && !jaTem.has(c.ficha) && !g.fichasDaMarca.includes(c.ficha)) g.fichasDaMarca.push(c.ficha);
  }
  return [...grupos.values()].sort((a, b) => b.linhas.length - a.linhas.length || a.marcaReal.localeCompare(b.marcaReal, "pt-BR"));
}

export const termosDaPergunta = (q: string) => limparVR(q).split(" ").filter((t) => t && !["gta", "6", "vi", "no", "do", "da", "de", "o", "a", "qual", "nome", "carro", "moto", "tem", "arma", "e"].includes(t));
export const casaTermo = (chave: string, palavras: string[], t: string) => [t, ...(SINONIMOS[t] ?? [])].some((s) => (s.includes(" ") ? chave.includes(s) : palavras.some((w) => w.startsWith(s))));

/** Só pelo jeito brasileiro de chamar ("gtr", "ak"), sem casar por começo de palavra. */
export const casaSinonimo = (chave: string, palavras: string[], t: string) => (SINONIMOS[t] ?? []).some((s) => (s.includes(" ") ? chave.includes(s) : palavras.includes(s)));

/** Procura pelo carro de verdade (marca ou modelo) ou pelo nome no jogo. Todas as palavras têm de aparecer; quem casa pelo nome real vem antes. */
export function buscarVidaReal(linhas: LinhaVR[], q: string, limite = 30): LinhaVR[] {
  const termos = termosDaPergunta(q);
  if (termos.length === 0) return [];
  const out: { l: LinhaVR; p: number }[] = [];
  for (const l of linhas) {
    const real = limparVR(`${l.real} ${(l.busca ?? []).join(" ")}`), jogo = limparVR(`${l.nomeJogo} ${l.classe} ${(l.versoes ?? []).join(" ")}`);
    const pr = real.split(" "), pj = jogo.split(" ");
    if (!termos.every((t) => casaTermo(real, pr, t) || casaTermo(jogo, pj, t))) continue;
    // Casar no nome de verdade vale mais do que casar só no apelido de busca.
    const nome = limparVR(l.real), pn = nome.split(" ");
    out.push({ l, p: termos.filter((t) => casaTermo(real, pr, t)).length * 2 + termos.filter((t) => casaTermo(nome, pn, t)).length * 2 + (l.modeloReal ? 1 : 0) + (l.fichas.length ? 0.5 : 0) });
  }
  return out.sort((a, b) => b.p - a.p || a.l.real.localeCompare(b.l.real, "pt-BR") || a.l.nomeJogo.localeCompare(b.l.nomeJogo, "pt-BR")).slice(0, limite).map((x) => x.l);
}

/** As marcas (prateleiras) que casam com a busca, para responder "qual é a Ferrari do jogo" mesmo sem modelo conferido. */
export function buscarMarcas(grupos: GrupoVR[], q: string): GrupoVR[] {
  const termos = termosDaPergunta(q);
  if (termos.length === 0) return [];
  return grupos.filter((g) => { const c = limparVR(`${g.marcaReal} ${g.marcasDoJogo.join(" ")}`), p = c.split(" "); return termos.some((t) => casaTermo(c, p, t)); });
}

/** Carro de filme, de jogo antigo ou de gente famosa: quem diz é a FICHA do arquivo (com as fontes dela). `prova` são as palavras que têm de estar no texto da ficha. */
export interface FamosoVR { ficha: string; obra: string; tipo: "filme" | "jogo" | "historia"; rotulo: string; prova: string[] }
export interface GrupoFamosos { obra: string; tipo: FamosoVR["tipo"]; itens: { ficha: string; rotulo: string }[] }

/** Uma prateleira por filme, jogo ou história, só com as fichas que podem aparecer (publicadas, com selo confirmado ou provável). */
export function montarFamosos(itens: FamosoVR[], fichasOk: ReadonlySet<string>): GrupoFamosos[] {
  const grupos = new Map<string, GrupoFamosos>();
  for (const i of itens) {
    if (!fichasOk.has(i.ficha)) continue;
    if (!grupos.has(i.obra)) grupos.set(i.obra, { obra: i.obra, tipo: i.tipo, itens: [] });
    const g = grupos.get(i.obra)!;
    if (!g.itens.some((x) => x.ficha === i.ficha)) g.itens.push({ ficha: i.ficha, rotulo: i.rotulo });
  }
  return [...grupos.values()].sort((a, b) => b.itens.length - a.itens.length || a.obra.localeCompare(b.obra, "pt-BR"));
}

/** Procura pelo filme, pelo personagem ou pelo carro famoso. Todas as palavras têm de aparecer no nome da obra ou no rótulo. */
export function buscarFamosos(grupos: GrupoFamosos[], q: string): { obra: string; ficha: string; rotulo: string }[] {
  const termos = termosDaPergunta(q);
  if (termos.length === 0) return [];
  const out: { obra: string; ficha: string; rotulo: string }[] = [];
  for (const g of grupos) for (const i of g.itens) {
    const c = limparVR(`${g.obra} ${i.rotulo}`), p = c.split(" ");
    if (termos.every((t) => casaTermo(c, p, t))) out.push({ obra: g.obra, ...i });
  }
  return out;
}

export const pluralVR = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

export function resumoVR(grupos: GrupoVR[]) {
  const linhas = grupos.flatMap((g) => g.linhas);
  return { marcas: grupos.length, modelos: linhas.filter((l) => !l.verificando).length, comModelo: linhas.filter((l) => l.modeloReal).length, comFicha: linhas.filter((l) => l.fichas.length > 0).length, verificando: linhas.filter((l) => l.verificando).length };
}
