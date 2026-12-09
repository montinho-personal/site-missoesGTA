import "server-only";
import veiculos from "../../content/estatisticas/veiculos.json";
import armas from "../../content/estatisticas/armas.json";
import type { ItemComparavel, TipoComparavel } from "@/lib/comparador";

export interface Estatisticas { itens: ItemComparavel[]; coletadoEm: string | null }
const DADOS: Record<TipoComparavel, Estatisticas> = {
  veiculos: { itens: veiculos.itens as ItemComparavel[], coletadoEm: veiculos.coletado_em },
  armas: { itens: armas.itens as ItemComparavel[], coletadoEm: armas.coletado_em },
};

/** As notas coletadas (content/estatisticas/, gerado por scripts/estatisticas/). Só existem para o GTA 6. */
export function getEstatisticas(tipo: TipoComparavel, gameSlug = "gta-6"): Estatisticas {
  return gameSlug === "gta-6" ? DADOS[tipo] : { itens: [], coletadoEm: null };
}
