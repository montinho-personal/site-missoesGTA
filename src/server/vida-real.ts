import "server-only";
import veiculos from "../../content/vida-real/veiculos.json";
import type { DadosVR } from "@/lib/vida-real";

/** As equivalências conferidas (content/vida-real/veiculos.json, docs/27). Só existem para o GTA 6. */
export function getVidaReal(gameSlug = "gta-6"): { dados: DadosVR; coletadoEm: string | null } {
  return gameSlug === "gta-6" ? { dados: { marcas: veiculos.marcas, modelos: veiculos.modelos }, coletadoEm: veiculos.coletado_em } : { dados: { marcas: [], modelos: [] }, coletadoEm: null };
}
