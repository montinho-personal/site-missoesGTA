import "server-only";
import { cache } from "react";
import { getPublishedEntries } from "./content";
import { montarVeiculos, type Veiculo } from "@/lib/veiculos";

/** Os veículos do radar: o catálogo (src/lib/veiculos-catalogo.ts) cruzado com as fichas publicadas. */
export const getVeiculos = cache(async (gameSlug = "gta-6"): Promise<Veiculo[]> => montarVeiculos(await getPublishedEntries(gameSlug)));
