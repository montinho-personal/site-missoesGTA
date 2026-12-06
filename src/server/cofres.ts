import "server-only";
import { cache } from "react";
import { getPublishedEntries } from "./content";
import { montarLocais, type LocalDeCofre } from "@/lib/cofres";

/** Os lugares do buscador de códigos, montados na hora a partir das fichas publicadas. */
export const getCofres = cache(async (gameSlug = "gta-6"): Promise<LocalDeCofre[]> => montarLocais(await getPublishedEntries(gameSlug)));
