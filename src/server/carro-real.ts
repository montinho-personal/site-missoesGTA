import "server-only";
import modelos from "../../content/vida-real/modelos.json";
import armas from "../../content/vida-real/armas.json";
import veiculos from "../../content/vida-real/veiculos.json";
import { carrosDoTexto, itensPorModelo, linkDaLista, modeloDoItem, montarArmas, montarCarros, notasDaPagina, realCurto, realDoCartao, type CarroReal, type ModeloBruto, type TextosDaFicha } from "@/lib/carro-real";
import type { ItemComparavel, TipoComparavel } from "@/lib/comparador";
import { limparVR, type ModeloArmaVR, type ModeloVR } from "@/lib/vida-real";
import { getEstatisticas } from "./estatisticas";
import type { Veiculo } from "@/lib/veiculos";

const CARROS = montarCarros(modelos.modelos as ModeloBruto[], veiculos.modelos as ModeloVR[]);
const ARMAS = montarArmas(armas.modelos as ModeloArmaVR[]);
export const getArmasReais = (gameSlug = "gta-6"): CarroReal[] => (gameSlug === "gta-6" ? ARMAS : []);
/** Todos os modelos do jogo com o carro real que as fontes apontam (docs/27, seção 7). Só GTA 6. */
export const getCarrosReais = (gameSlug = "gta-6"): CarroReal[] => (gameSlug === "gta-6" ? CARROS : []);
export const carrosReaisEm: string = modelos.coletado_em;

const guardado = new Map<string, string | null>();
/** A linha "Na vida real" dos cartões. O resultado fica guardado por texto: a mesma ficha aparece em muitas listas. */
export function realDaFicha(e: TextosDaFicha & { id: string; category_slug?: string }): string | null {
  const k = `${e.id}|${e.title}|${e.reward ?? ""}`;
  if (!guardado.has(k)) guardado.set(k, e.category_slug === "armas-e-itens" ? realDoCartao(e, ARMAS) ?? realDoCartao(e, CARROS) : realDoCartao(e, CARROS) ?? realDoCartao(e, ARMAS));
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
export const notasDoReal = (titulo: string, c: CarroReal) => notasDaPagina(titulo, c, getEstatisticas(tipoDe(c)).itens, c.tipo === "arma" ? ARMAS : CARROS, MAPA[tipoDe(c)], tipoDe(c));

export interface LigacaoDoItem { real: string | null; lista: string; ficha: { url: string; titulo: string } | null }
/** Do comparador para fora: o carro real na lista e a ficha de onde achar. A ficha da própria versão ganha da do modelo. */
export function ligacoesDoComparador(tipo: TipoComparavel, game: string, fichas: (TextosDaFicha & { url: string })[]): Record<string, LigacaoDoItem> {
  const modelos = tipo === "armas" ? ARMAS : CARROS, casa = tipo === "armas" ? "/armas-e-itens/" : "/veiculos/";
  const textos = fichas.filter((f) => f.kind !== "guia").map((f) => ({ f, t: ` ${limparVR(`${f.title} . ${f.reward ?? ""}`)} `, titulo: ` ${limparVR(f.title)} ` }));
  const out: Record<string, LigacaoDoItem> = {};
  for (const i of getEstatisticas(tipo, game).itens) {
    const c = modeloDoItem(i, modelos), nome = ` ${limparVR(i.nome)} `;
    // Só nome de duas palavras ou mais: "Baller" e "Riata" sozinhos cairiam na ficha de outra versão.
    const minhas = nome.trim().includes(" ") ? textos.filter((x) => x.t.includes(nome)).sort((a, b) => Number(b.titulo.includes(nome)) - Number(a.titulo.includes(nome)) || Number(b.f.url.includes(casa)) - Number(a.f.url.includes(casa))) : [];
    const ficha = minhas[0] ? { url: minhas[0].f.url, titulo: minhas[0].f.title } : null;
    if (c?.leituras.length || ficha) out[i.id] = { real: c ? realCurto(c) : null, lista: linkDaLista(game, c, tipo === "armas" ? "arma" : "carro"), ficha };
  }
  return out;
}
