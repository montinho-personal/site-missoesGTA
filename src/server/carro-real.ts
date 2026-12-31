import "server-only";
import modelos from "../../content/vida-real/modelos.json";
import relogios from "../../content/vida-real/relogios.json";
import armas from "../../content/vida-real/armas.json";
import veiculos from "../../content/vida-real/veiculos.json";
import { carrosDaFicha, carrosDoTexto, itensPorModelo, linkDaLista, modeloDoItem, montarArmas, montarCarros, montarRelogios, notasDaPagina, realCurto, realDoCartao, type CarroReal, type ModeloBruto, type TextosDaFicha } from "@/lib/carro-real";
import type { ItemComparavel, TipoComparavel } from "@/lib/comparador";
import { limparVR, type ModeloArmaVR, type ModeloVR } from "@/lib/vida-real";
import { custoCurto, custosDoCarro, precoDaArma, type CustosDoCarro } from "@/lib/custos";
import { catalogoDeVeiculos } from "@/lib/veiculos-catalogo";
import { getEstatisticas } from "./estatisticas";
import type { Veiculo } from "@/lib/veiculos";

const CARROS = montarCarros(modelos.modelos as ModeloBruto[], veiculos.modelos as ModeloVR[]);
const ARMAS = montarArmas(armas.modelos as ModeloArmaVR[]);
const RELOGIOS = montarRelogios(relogios.modelos as ModeloBruto[]);
export const getRelogiosReais = (gameSlug = "gta-6"): CarroReal[] => (gameSlug === "gta-6" ? RELOGIOS : []);
export const getArmasReais = (gameSlug = "gta-6"): CarroReal[] => (gameSlug === "gta-6" ? ARMAS : []);
/** Todos os modelos do jogo com o carro real que as fontes apontam (docs/27, seção 7). Só GTA 6. */
export const getCarrosReais = (gameSlug = "gta-6"): CarroReal[] => (gameSlug === "gta-6" ? CARROS : []);
export const carrosReaisEm: string = modelos.coletado_em;

const guardado = new Map<string, string | null>();
/** A linha "Na vida real" dos cartões. O resultado fica guardado por texto: a mesma ficha aparece em muitas listas. */
export function realDaFicha(e: TextosDaFicha & { id: string; category_slug?: string }): string | null {
  const k = `${e.id}|${e.title}|${e.reward ?? ""}`;
  if (!guardado.has(k)) guardado.set(k, (e.category_slug === "armas-e-itens" ? [ARMAS, CARROS, RELOGIOS] : [CARROS, ARMAS, RELOGIOS]).map((l) => realDoCartao(e, l)).find(Boolean) ?? null);
  return guardado.get(k)!;
}

/** O localizador de carros raros mostra e procura pelo carro real. A comparação da ficha fica quando não há outra. */
export const comCarroReal = (vs: Veiculo[]): Veiculo[] => vs.map((v) => {
  const c = v.tipo === "aeronave" || v.tipo === "militar" ? undefined : carrosDoTexto(`${v.nome} . ${v.versaoDe ?? ""}`, CARROS)[0];
  const real = c ? realCurto(c) : null;
  return real ? { ...v, lembra: real } : v;
});

/** O comparador mostra "Na vida real" e acha pelo nome real. */
export const itensComReal = (itens: ItemComparavel[], tipo: TipoComparavel): ItemComparavel[] => itens.map((i) => {
  const c = modeloDoItem(i, tipo === "armas" ? ARMAS : CARROS);
  const real = c ? realCurto(c) : null;
  return real ? { ...i, detalhes: [{ rotulo: "Na vida real, lembra", valor: real }, ...i.detalhes], apelidos: [...(i.apelidos ?? []), real] } : i;
});

const MAPA = { veiculos: itensPorModelo(getEstatisticas("veiculos").itens, CARROS), armas: itensPorModelo(getEstatisticas("armas").itens, ARMAS) };
const tipoDe = (c: CarroReal): TipoComparavel => (c.tipo === "arma" ? "armas" : "veiculos");
export const itensDoModelo = (c: CarroReal): string[] => (MAPA[tipoDe(c)].get(c.id) ?? []).map((i) => i.id);
/** As notas do comparador para o carro (ou a arma) em destaque na página. */
export const notasDoReal = (titulo: string, c: CarroReal) => c.tipo === "relogio" ? null : notasDaPagina(titulo, c, getEstatisticas(tipoDe(c)).itens, c.tipo === "arma" ? ARMAS : CARROS, MAPA[tipoDe(c)], tipoDe(c));

export interface LigacaoDoItem { real: string | null; custo: string | null; custos: CustosDoCarro | null; lista: string; ficha: { url: string; titulo: string } | null }
/** Do comparador para fora: o carro real na lista e a ficha de onde achar. A ficha da própria versão ganha da do modelo. */
export function ligacoesDoComparador(tipo: TipoComparavel, game: string, fichas: (TextosDaFicha & { id: string; url: string })[]): Record<string, LigacaoDoItem> {
  const modelos = tipo === "armas" ? ARMAS : CARROS, casa = tipo === "armas" ? "/armas-e-itens/" : "/veiculos/";
  const textos = fichas.filter((f) => f.kind !== "guia").map((f) => ({ f, t: ` ${limparVR(`${f.title} . ${f.reward ?? ""}`)} `, titulo: ` ${limparVR(f.title)} ` }));
  const out: Record<string, LigacaoDoItem> = {};
  for (const i of getEstatisticas(tipo, game).itens) {
    const c = modeloDoItem(i, modelos), nome = ` ${limparVR(i.nome)} `;
    // Só nome de duas palavras ou mais: "Baller" e "Riata" sozinhos cairiam na ficha de outra versão.
    const minhas = nome.trim().includes(" ") ? textos.filter((x) => x.t.includes(nome)).sort((a, b) => Number(b.titulo.includes(nome)) - Number(a.titulo.includes(nome)) || Number(b.f.url.includes(casa)) - Number(a.f.url.includes(casa))) : [];
    const ficha = minhas[0] ? { url: minhas[0].f.url, titulo: minhas[0].f.title } : null;
    const custos = minhas[0] && c && tipo === "veiculos" ? custosDaFicha(minhas[0].f)[c.id] ?? null : null;
    if (c?.leituras.length || ficha) out[i.id] = { real: c ? realCurto(c) : null, custo: custoCurto(custos), custos, lista: linkDaLista(game, c, tipo === "armas" ? "arma" : "carro"), ficha };
  }
  return out;
}

const DO_CATALOGO = new Map<string, typeof catalogoDeVeiculos>();
for (const v of catalogoDeVeiculos) DO_CATALOGO.set(v.ficha, [...(DO_CATALOGO.get(v.ficha) ?? []), v]);

/** Registro e venda de cada carro em destaque na ficha. Guia não tem: ele fala de vários carros. */
export function custosDaFicha(e: TextosDaFicha & { id: string }): Record<string, CustosDoCarro> {
  if (e.kind === "guia") return {};
  const principais = carrosDaFicha(e, CARROS).principais, veiculos = DO_CATALOGO.get(e.id) ?? [];
  const out: Record<string, CustosDoCarro> = {};
  for (const c of principais) {
    const unico = principais.length === 1 && veiculos.length <= 1;
    const v = unico ? veiculos[0] : veiculos.find((x) => carrosDoTexto(`${x.nome} . ${x.versaoDe ?? ""}`, CARROS)[0] === c);
    const custos = custosDoCarro(e.body_md, v ?? null, unico);
    if (custos) out[c.id] = custos;
  }
  return out;
}

const custosGuardados = new Map<string, string | null>();
/** A linha de custo do cartão: só quando a ficha tem um carro em destaque. */
export function custoDoCartao(e: TextosDaFicha & { id: string; updated_at?: string }): string | null {
  const k = `${e.id}|${e.updated_at ?? ""}`;
  if (!custosGuardados.has(k)) { const cs = Object.values(custosDaFicha(e)); custosGuardados.set(k, cs.length === 1 ? custoCurto(cs[0]) : null); }
  return custosGuardados.get(k)!;
}

/** Preço de loja da arma em destaque; na versão única sem preço, o da versão comum. */
export function precoDoReal(c: CarroReal, item: ItemComparavel | null) {
  return c.tipo === "arma" && item ? precoDaArma(item, MAPA.armas.get(c.id) ?? []) : null;
}
