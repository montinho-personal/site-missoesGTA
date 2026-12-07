import "server-only";
import { cache } from "react";
import { getPublishedEntries } from "./content";
import { montarAchados, type Achado } from "@/lib/grana";

/** Os achados do Faro de Grana, montados na hora a partir das fichas publicadas. */
export const getAchados = cache(async (gameSlug = "gta-6"): Promise<Achado[]> => montarAchados(await getPublishedEntries(gameSlug)));
