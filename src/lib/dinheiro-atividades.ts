// O que dá dinheiro, segundo o arquivo. Como no buscador de cofres, nada é digitado à mão:
// cada atividade é uma ficha publicada que tem valor de recompensa registrado. Corrigir a ficha corrige a calculadora.
// O que as fichas NÃO têm: tempo de execução, deslocamento e espera. Por isso a calculadora nunca inventa "dinheiro por hora":
// esse número só aparece quando o jogador informa o tempo dele.
import { extrairCodigos } from "./cofres";
import type { SpoilerLevel, VerificationStatus } from "./types";

export interface Atividade {
  /** O id da ficha: o mesmo do buscador de cofres e do aplicativo. */
  id: string; url: string; titulo: string;
  /** O maior valor citado na ficha, em dólares do jogo. É teto, não garantia: a ficha traz a faixa e as ressalvas. */
  valor: number;
  recompensa: string | null; tipoDeRecompensa: string | null;
  regiao: string | null; regiaoNome: string | null; capitulo: number;
  /** true = dá para repetir; false = uma vez só; null = a ficha não diz. */
  repetivel: boolean | null;
  selo: VerificationStatus; spoiler: SpoilerLevel; conferidoEm: string | null;
  temCodigo: boolean;
}

export interface FichaComValor {
  id: string; kind: string; title: string; body_md: string; reward: string | null; reward_value: number | null; reward_type: string | null;
  repeatable: string | null; chapter: number; verification_status: VerificationStatus; spoiler_level: SpoilerLevel; last_verified_on: string | null;
  region_slug: string | null; region_name: string | null; game_slug: string; category_slug: string; slug: string;
}

export function lerRepetivel(texto: string | null | undefined): boolean | null {
  const t = (texto ?? "").trim().toLowerCase();
  if (t.startsWith("sim")) return true;
  if (t.startsWith("não") || t.startsWith("nao")) return false;
  return null;
}

export function montarAtividades(fichas: FichaComValor[]): Atividade[] {
  return fichas
    .filter((f) => f.kind !== "guia" && typeof f.reward_value === "number" && f.reward_value > 0 && f.verification_status !== "desmentido")
    .map((f) => ({
      id: f.id, url: `/${f.game_slug}/${f.category_slug}/${f.slug}/`, titulo: f.title, valor: Math.round(Number(f.reward_value)),
      recompensa: f.reward, tipoDeRecompensa: f.reward_type, regiao: f.region_slug, regiaoNome: f.region_name, capitulo: Number(f.chapter) || 0,
      repetivel: lerRepetivel(f.repeatable), selo: f.verification_status, spoiler: f.spoiler_level, conferidoEm: f.last_verified_on,
      temCodigo: extrairCodigos(f.body_md).length > 0,
    }))
    .sort((a, b) => b.valor - a.valor || a.titulo.localeCompare(b.titulo, "pt-BR"));
}

export type Objetivo = "maior_valor" | "nao_feitas" | "repetiveis";
export interface Perfil { capitulo: number; regiao?: string | null; feitos: string[]; objetivo: Objetivo }
export interface Recomendacao { atividade: Atividade; motivo: string }
export interface Descartada { atividade: Atividade; porque: string }

/**
 * Primeiro tira o que não serve para este jogador; depois ordena pelo objetivo.
 * Atividade única já feita não volta. Recompensa sem valor registrado nem entra em `montarAtividades` (não é tratada como zero).
 */
export function recomendar(atividades: Atividade[], p: Perfil): { recomendadas: Recomendacao[]; descartadas: Descartada[] } {
  const descartadas: Descartada[] = [];
  const ok: Atividade[] = [];
  for (const a of atividades) {
    const feita = p.feitos.includes(a.id);
    if (p.capitulo > 0 && a.capitulo > p.capitulo) descartadas.push({ atividade: a, porque: `Só abre a partir do capítulo ${a.capitulo}.` });
    else if (p.regiao && a.regiao !== p.regiao) descartadas.push({ atividade: a, porque: "Fica em outra região." });
    else if (feita && a.repetivel !== true) descartadas.push({ atividade: a, porque: a.repetivel === false ? "Você já fez, e essa é uma vez só." : "Você já fez, e a ficha não diz se dá para repetir." });
    else if (p.objetivo === "repetiveis" && a.repetivel !== true) descartadas.push({ atividade: a, porque: a.repetivel === false ? "É uma vez só." : "A ficha não diz se dá para repetir." });
    else if (p.objetivo === "nao_feitas" && feita) descartadas.push({ atividade: a, porque: "Você já fez." });
    else ok.push(a);
  }
  const peso: Record<VerificationStatus, number> = { testado: 0, confirmado: 1, provavel: 2, nao_verificado: 3, desmentido: 4 };
  ok.sort((a, b) => b.valor - a.valor || peso[a.selo] - peso[b.selo]);
  const onde = p.regiao ? " da região escolhida" : "";
  const recomendadas = ok.map((a, i) => ({
    atividade: a,
    motivo: i === 0
      ? `Maior valor registrado entre as fichas verificadas${onde}${p.capitulo > 0 ? ` que já abrem no capítulo ${p.capitulo}` : ""}${a.repetivel === true ? ", e dá para repetir" : ""}.`
      : a.repetivel === true ? "Dá para repetir." : a.repetivel === false ? "Uma vez só: entra no plano uma única vez." : "A ficha não diz se dá para repetir: conte uma vez só.",
  }));
  return { recomendadas, descartadas };
}

export interface ItemDoPlano { id: string; minutos: number | null }
/**
 * Soma o plano do jogador. Cada ficha entra UMA vez (mesmo as repetíveis: repetir é escolha dele, não suposição nossa)
 * e a única já feita não soma de novo. O tempo só existe se o jogador informou; atividade sem tempo fica de fora da conta de "cabe na sessão".
 */
export function somarPlano(atividades: Atividade[], plano: ItemDoPlano[], feitos: string[], minutosDisponiveis: number | null) {
  const itens = plano.map((p) => ({ plano: p, atividade: atividades.find((a) => a.id === p.id) })).filter((x): x is { plano: ItemDoPlano; atividade: Atividade } => Boolean(x.atividade));
  const jaFeitas = itens.filter((x) => feitos.includes(x.atividade.id) && x.atividade.repetivel !== true);
  const validas = itens.filter((x) => !jaFeitas.includes(x));
  const teto = validas.reduce((s, x) => s + x.atividade.valor, 0);
  const comTempo = validas.filter((x) => x.plano.minutos !== null && x.plano.minutos > 0);
  const minutos = comTempo.length === validas.length && validas.length > 0 ? comTempo.reduce((s, x) => s + (x.plano.minutos ?? 0), 0) : null;
  // Atividade inteira ou nada: quem tem 30 minutos não leva "metade" de uma atividade de 60.
  const naoCabem = minutosDisponiveis !== null ? validas.filter((x) => x.plano.minutos !== null && x.plano.minutos > minutosDisponiveis) : [];
  const cabe = minutos !== null && minutosDisponiveis !== null ? minutos <= minutosDisponiveis : null;
  return { validas, jaFeitas, teto, minutos, semTempo: validas.length - comTempo.length, naoCabem, cabe, sobra: cabe && minutosDisponiveis !== null && minutos !== null ? minutosDisponiveis - minutos : null,
    tetoPorHora: minutos ? Math.round((teto / minutos) * 60) : null };
}
