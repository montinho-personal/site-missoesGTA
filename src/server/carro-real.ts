import "server-only";
import modelos from "../../content/vida-real/modelos.json";
import veiculos from "../../content/vida-real/veiculos.json";
import { carrosDoTexto, montarCarros, realCurto, realDoCartao, type CarroReal, type ModeloBruto, type TextosDaFicha } from "@/lib/carro-real";
import type { ItemComparavel } from "@/lib/comparador";
import type { ModeloVR } from "@/lib/vida-real";
import type { Veiculo } from "@/lib/veiculos";

const CARROS = montarCarros(modelos.modelos as ModeloBruto[], veiculos.modelos as ModeloVR[]);
/** Todos os modelos do jogo com o carro real que as fontes apontam (docs/27, seção 7). Só GTA 6. */
export const getCarrosReais = (gameSlug = "gta-6"): CarroReal[] => (gameSlug === "gta-6" ? CARROS : []);
export const carrosReaisEm: string = modelos.coletado_em;

const guardado = new Map<string, string | null>();
/** A linha "Na vida real" dos cartões. O resultado fica guardado por texto: a mesma ficha aparece em muitas listas. */
export function realDaFicha(e: TextosDaFicha & { id: string }): string | null {
  const k = `${e.id}|${e.title}|${e.reward ?? ""}`;
  if (!guardado.has(k)) guardado.set(k, realDoCartao(e, CARROS));
  return guardado.get(k)!;
}

/** O localizador de carros raros mostra e procura pelo carro real. A comparação da ficha fica quando não há outra. */
export const comCarroReal = (vs: Veiculo[]): Veiculo[] => vs.map((v) => {
  const c = v.tipo === "aeronave" || v.tipo === "militar" ? undefined : carrosDoTexto(`${v.nome} . ${v.versaoDe ?? ""}`, CARROS)[0];
  const real = c ? realCurto(c) : null;
  return real ? { ...v, lembra: real } : v;
});

/** O comparador mostra "Na vida real" e acha pelo nome real. */
export const itensComReal = (itens: ItemComparavel[]): ItemComparavel[] => itens.map((i) => {
  const c = carrosDoTexto(i.nome, CARROS)[0];
  const real = c ? realCurto(c) : null;
  return real ? { ...i, detalhes: [...i.detalhes, { rotulo: "Na vida real, lembra", valor: real }], apelidos: [...(i.apelidos ?? []), real] } : i;
});
