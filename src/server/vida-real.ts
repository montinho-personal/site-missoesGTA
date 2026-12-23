import "server-only";
import veiculos from "../../content/vida-real/veiculos.json";
import famosos from "../../content/vida-real/famosos.json";
import type { DadosVR, FamosoVR } from "@/lib/vida-real";

/** As equivalências conferidas (content/vida-real/veiculos.json, docs/27). Só existem para o GTA 6. */
export function getVidaReal(gameSlug = "gta-6"): { dados: DadosVR; coletadoEm: string | null } {
  return gameSlug === "gta-6" ? { dados: { marcas: veiculos.marcas, modelos: veiculos.modelos }, coletadoEm: veiculos.coletado_em } : { dados: { marcas: [], modelos: [] }, coletadoEm: null };
}

/** Carros de filmes, de jogos antigos e de gente famosa (content/vida-real/famosos.json): cada um aponta para a ficha que conta a história. */
export function getFamosos(gameSlug = "gta-6"): FamosoVR[] {
  return gameSlug === "gta-6" ? (famosos.itens as FamosoVR[]) : [];
}
