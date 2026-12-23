import "server-only";
import veiculos from "../../content/vida-real/veiculos.json";
import armas from "../../content/vida-real/armas.json";
import famosos from "../../content/vida-real/famosos.json";
import type { DadosArmasVR, DadosVR, FamosoVR } from "@/lib/vida-real";

/** As equivalências conferidas (content/vida-real/veiculos.json, docs/27). Só existem para o GTA 6. */
export function getVidaReal(gameSlug = "gta-6"): { dados: DadosVR; coletadoEm: string | null } {
  return gameSlug === "gta-6" ? { dados: { marcas: veiculos.marcas, modelos: veiculos.modelos }, coletadoEm: veiculos.coletado_em } : { dados: { marcas: [], modelos: [] }, coletadoEm: null };
}

/** Carros de filmes, de jogos antigos e de gente famosa (content/vida-real/famosos.json): cada um aponta para a ficha que conta a história. */
export function getFamosos(gameSlug = "gta-6"): FamosoVR[] {
  return gameSlug === "gta-6" ? (famosos.itens as FamosoVR[]) : [];
}

/** Armas: a arma de verdade que cada modelo do jogo lembra (content/vida-real/armas.json, docs/28). */
export function getArmasVidaReal(gameSlug = "gta-6"): { dados: DadosArmasVR; coletadoEm: string | null; brasil: { texto: string; fontes: { nome: string; url: string }[] } | null } {
  return gameSlug === "gta-6" ? { dados: { marcas: armas.marcas, modelos: armas.modelos } as DadosArmasVR, coletadoEm: armas.coletado_em, brasil: armas.brasil } : { dados: { marcas: [], modelos: [] }, coletadoEm: null, brasil: null };
}
