import "server-only";
import { cache } from "react";
import { getPublishedEntries } from "./content";
import { montarArsenal, type Arma } from "@/lib/armas";

/** As armas do Arsenal Escondido, montadas na hora a partir das fichas publicadas. */
export const getArsenal = cache(async (gameSlug = "gta-6"): Promise<Arma[]> => montarArsenal(await getPublishedEntries(gameSlug)));
