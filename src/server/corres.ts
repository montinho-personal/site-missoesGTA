import "server-only";
import { cache } from "react";
import { getPublishedEntries } from "./content";
import { montarCorres, type Corre } from "@/lib/corres";

/** As atividades do Corre Fora do Radar, montadas na hora a partir das fichas publicadas. */
export const getCorres = cache(async (gameSlug = "gta-6"): Promise<Corre[]> => montarCorres(await getPublishedEntries(gameSlug)));
