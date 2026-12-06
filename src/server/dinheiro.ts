import "server-only";
import { cache } from "react";
import { getPublishedEntries } from "./content";
import { montarAtividades, type Atividade } from "@/lib/dinheiro-atividades";

/** As atividades da calculadora de dinheiro, montadas na hora a partir das fichas publicadas que têm valor. */
export const getAtividades = cache(async (gameSlug = "gta-6"): Promise<Atividade[]> => montarAtividades(await getPublishedEntries(gameSlug)));
