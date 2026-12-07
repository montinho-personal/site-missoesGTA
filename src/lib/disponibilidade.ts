// Motor de disponibilidade: dado um requisito e o progresso que o jogador informou, diz se a atividade está aberta.
// Reutilizável por qualquer ferramenta (missões, e depois o consultor por capítulo, armas, colecionáveis). Docs: docs/24.
// TypeScript puro. Três regras que não se quebram:
//  1. "Desconhecido" não é "atendido": requisito que a ficha não registra nunca vira "disponível".
//  2. "Desconhecido" não é "não atendido": o que o jogador não informou vira "confira", nunca "bloqueada".
//  3. Só vira "bloqueada" o que a ficha afirma e o progresso informado contraria.

export type Personagem = "jason" | "lucia";
export type Condicao =
  /** A ficha diz o capítulo mínimo. */
  | { tipo: "capitulo"; min: number }
  /** A ficha pede um personagem (ou qualquer um da lista). `juntos` = precisa dos dois ao mesmo tempo. */
  | { tipo: "personagem"; quem: Personagem[]; juntos?: boolean }
  /** Outra atividade do catálogo precisa estar concluída (dependência). */
  | { tipo: "atividade"; id: string; nome: string }
  /** A ficha registra a condição, mas a ferramenta não tem como conferir (horário do jogo, missão da história, item). */
  | { tipo: "confira"; texto: string }
  /** A ficha não registra requisito nenhum: não dá para garantir nada. */
  | { tipo: "desconhecido" }
  | { tipo: "todas"; de: Condicao[] }
  | { tipo: "alguma"; de: Condicao[] }
  | { tipo: "nao"; de: Condicao };

/** O que o jogador informou. Tudo é opcional: 0 e null significam "não informou". Um objeto por campanha (save). */
export interface Progresso { capitulo: number; personagem: Personagem | null; feitas: string[] }
export const PROGRESSO_VAZIO: Progresso = { capitulo: 0, personagem: null, feitas: [] };

export type Veredito = "sim" | "nao" | "confira" | "desconhecido";
export interface Avaliacao { r: Veredito; atendidos: string[]; pendentes: string[]; confira: string[] }

const nomeDe = (p: Personagem) => (p === "jason" ? "Jason" : "Lucia");
const folha = (r: Veredito, texto: string): Avaliacao => ({ r, atendidos: r === "sim" ? [texto] : [], pendentes: r === "nao" ? [texto] : [], confira: r === "confira" ? [texto] : [] });
const junta = (r: Veredito, partes: Avaliacao[]): Avaliacao => ({ r, atendidos: partes.flatMap((p) => p.atendidos), pendentes: partes.flatMap((p) => p.pendentes), confira: partes.flatMap((p) => p.confira) });

export function avaliar(c: Condicao, p: Progresso): Avaliacao {
  switch (c.tipo) {
    case "capitulo": { const t = `A partir do capítulo ${c.min}`; return folha(p.capitulo === 0 ? "confira" : p.capitulo >= c.min ? "sim" : "nao", t); }
    case "personagem": {
      if (c.juntos) return folha("confira", `Precisa de ${c.quem.map(nomeDe).join(" e ")} juntos`);
      const t = `Com ${c.quem.map(nomeDe).join(" ou ")}`;
      return folha(p.personagem === null ? "confira" : c.quem.includes(p.personagem) ? "sim" : "nao", t);
    }
    case "atividade": return folha(p.feitas.includes(c.id) ? "sim" : "nao", `Depois de: ${c.nome}`);
    case "confira": return folha("confira", c.texto);
    case "desconhecido": return { r: "desconhecido", atendidos: [], pendentes: [], confira: [] };
    case "todas": {
      const partes = c.de.map((x) => avaliar(x, p)); const rs = partes.map((x) => x.r);
      return junta(rs.includes("nao") ? "nao" : rs.includes("desconhecido") ? "desconhecido" : rs.includes("confira") ? "confira" : "sim", partes);
    }
    case "alguma": {
      const partes = c.de.map((x) => avaliar(x, p)); const rs = partes.map((x) => x.r);
      const r: Veredito = rs.includes("sim") ? "sim" : rs.includes("confira") ? "confira" : rs.includes("desconhecido") ? "desconhecido" : "nao";
      // Alternativa atendida: as outras deixam de ser pendência.
      return r === "sim" ? { r, atendidos: partes.flatMap((x) => x.atendidos), pendentes: [], confira: [] } : { ...junta(r, partes), pendentes: r === "nao" ? [partes.flatMap((x) => x.pendentes).join(" ou ")] : [] };
    }
    case "nao": {
      const a = avaliar(c.de, p); const texto = [...a.atendidos, ...a.pendentes, ...a.confira][0] ?? "";
      return a.r === "sim" ? folha("nao", `Só antes de: ${texto.replace(/^Depois de: /, "")}`) : a.r === "nao" ? folha("sim", `Antes de: ${texto.replace(/^Depois de: /, "")}`) : a;
    }
  }
}

export type Situacao = "concluida" | "repetivel" | "disponivel" | "sob_condicao" | "bloqueada" | "talvez_perdida" | "desconhecida";
export const situacaoInfo: Record<Situacao, { nome: string; icone: string; tom: string; porque: string }> = {
  disponivel: { nome: "Disponível", icone: "check", tom: "ok", porque: "Tudo o que a ficha exige bate com o que você informou." },
  sob_condicao: { nome: "Disponível sob condição", icone: "clock", tom: "gold", porque: "A ficha registra uma condição que só você consegue conferir no jogo." },
  bloqueada: { nome: "Bloqueada por enquanto", icone: "lock", tom: "gray", porque: "A ficha exige algo que o seu progresso ainda não tem." },
  desconhecida: { nome: "Requisito não registrado", icone: "info", tom: "gray", porque: "A ficha não diz o que precisa. Pode estar aberta, mas não garantimos." },
  talvez_perdida: { nome: "Pode ter fechado", icone: "flag", tom: "orange", porque: "A ficha diz que dá para perder, e você já passou do capítulo dela. Não confirmamos que fechou." },
  concluida: { nome: "Concluída", icone: "check", tom: "violet", porque: "Você marcou como concluída." },
  repetivel: { nome: "Concluída · dá para repetir", icone: "radar", tom: "violet", porque: "Você já fez, e a ficha diz que dá para repetir. Não diz depois de quanto tempo." },
};

export interface Avaliavel { id: string; requisito: Condicao; capitulo: number; repete: boolean | null; perdivel: boolean | null }
export interface Disponibilidade extends Avaliacao { situacao: Situacao }
/** A situação de uma atividade para um progresso. `perdivel` só muda a situação quando o jogador já passou do capítulo da ficha. */
export function disponibilidade(a: Avaliavel, p: Progresso): Disponibilidade {
  const av = avaliar(a.requisito, p);
  if (p.feitas.includes(a.id)) return { ...av, situacao: a.repete === true ? "repetivel" : "concluida" };
  if (a.perdivel === true && a.capitulo > 0 && p.capitulo > a.capitulo) return { ...av, situacao: "talvez_perdida" };
  return { ...av, situacao: av.r === "sim" ? "disponivel" : av.r === "nao" ? "bloqueada" : av.r === "confira" ? "sob_condicao" : "desconhecida" };
}

/** Ids de atividade de que um requisito depende (para o desenho das dependências e para a validação). */
export function dependenciasDe(c: Condicao): string[] {
  return c.tipo === "atividade" ? [c.id] : c.tipo === "todas" || c.tipo === "alguma" ? c.de.flatMap(dependenciasDe) : c.tipo === "nao" ? dependenciasDe(c.de) : [];
}
/** Erros do grafo de dependências: aponta para atividade que não existe, ou fecha um círculo (A exige B que exige A). */
export function validarDependencias(as: Pick<Avaliavel, "id" | "requisito">[]): string[] {
  const ids = new Set(as.map((a) => a.id)); const deps = new Map(as.map((a) => [a.id, dependenciasDe(a.requisito)]));
  const erros: string[] = [];
  for (const [id, ds] of deps) for (const d of ds) if (!ids.has(d)) erros.push(`${id} depende de ${d}, que não existe no catálogo`);
  const estado = new Map<string, 1 | 2>();
  const visita = (id: string, caminho: string[]) => {
    if (estado.get(id) === 2) return;
    if (estado.get(id) === 1) { erros.push(`dependência circular: ${[...caminho.slice(caminho.indexOf(id)), id].join(" → ")}`); return; }
    estado.set(id, 1); for (const d of deps.get(id) ?? []) if (ids.has(d)) visita(d, [...caminho, id]); estado.set(id, 2);
  };
  for (const id of ids) visita(id, []);
  return erros;
}
/** O que cada atividade libera (o inverso das dependências). */
export function oQueLibera(id: string, as: Pick<Avaliavel, "id" | "requisito">[]): string[] {
  return as.filter((a) => dependenciasDe(a.requisito).includes(id)).map((a) => a.id);
}
