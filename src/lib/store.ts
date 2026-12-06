// Preferências guardadas só no aparelho do jogador (localStorage). Nada vai para servidor.
const read = <T,>(k: string, fallback: T): T => {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
};
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const emit = (name: string) => window.dispatchEvent(new Event(name));

export const favs = {
  all: () => read<string[]>("gs:favs", []),
  has: (id: string) => favs.all().includes(id),
  toggle(id: string) {
    const cur = favs.all();
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    write("gs:favs", next); emit("gs:favs");
    return next.includes(id);
  },
};

export const history = {
  enabled: () => read<boolean>("gs:hist-on", false),
  setEnabled(v: boolean) { write("gs:hist-on", v); if (!v) write("gs:hist", []); emit("gs:hist"); },
  all: () => (history.enabled() ? read<string[]>("gs:hist", []) : []),
  add(term: string) {
    if (!history.enabled()) return;
    const t = term.trim(); if (t.length < 2) return;
    write("gs:hist", [t, ...read<string[]>("gs:hist", []).filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6));
  },
  clear() { write("gs:hist", []); emit("gs:hist"); },
};

export const spoilers = {
  isOn: () => document.documentElement.dataset.spoilers !== "off",
  set(on: boolean) {
    document.documentElement.dataset.spoilers = on ? "on" : "off";
    try { localStorage.setItem("gs:spoilers", on ? "on" : "off"); } catch {}
    emit("gs:spoilers");
  },
};

/** Cofres e portas que o jogador já abriu (buscador de códigos). Fica só neste aparelho. */
export const abertos = {
  all: () => read<string[]>("gs:cofres", []),
  toggle(id: string) {
    const cur = abertos.all();
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    write("gs:cofres", next); emit("gs:cofres");
    return next.includes(id);
  },
};

/** Capítulo em que o jogador está (0 = não informou). Esconde o que ainda não abriu para ele. */
export const capitulo = {
  get: () => read<number>("gs:capitulo", 0),
  set(n: number) { write("gs:capitulo", n); emit("gs:capitulo"); },
};

/** Fichas que o jogador marcou como feitas (calculadora de dinheiro). Cofre marcado como aberto no buscador também conta: os ids são os mesmos. */
export const feitos = {
  all: () => [...new Set([...read<string[]>("gs:feitos", []), ...abertos.all().map((x) => x.split(":")[0])])],
  toggle(id: string) {
    const cur = read<string[]>("gs:feitos", []);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    write("gs:feitos", next); emit("gs:feitos");
    return next.includes(id);
  },
};

/** O que o jogador digitou na calculadora de dinheiro. Fica só neste aparelho; nada disso vai para servidor nem para a medição. */
export interface MetaSalva { id: string; nome: string; valor: number; situacao: "ativa" | "concluida" | "arquivada" }
export interface MovimentoSalvo { id: string; tipo: "receita" | "despesa"; valor: number; categoria: string; minutos?: number; quando: string }
export interface EstadoDinheiro {
  saldo: string; meta: string; nomeDaMeta: string; metaId: string | null; ganho: string; minutos: string;
  conservador: string; otimista: string; plano: { id: string; minutos: number | null }[]; movs: MovimentoSalvo[]; metas: MetaSalva[];
}
export const DINHEIRO_VAZIO: EstadoDinheiro = { saldo: "", meta: "", nomeDaMeta: "", metaId: null, ganho: "", minutos: "", conservador: "", otimista: "", plano: [], movs: [], metas: [] };
export const dinheiro = {
  ler: (raw: string | null): EstadoDinheiro => { try { return { ...DINHEIRO_VAZIO, ...(raw ? (JSON.parse(raw) as Partial<EstadoDinheiro>) : {}) }; } catch { return DINHEIRO_VAZIO; } },
  get: (): EstadoDinheiro => { try { return dinheiro.ler(localStorage.getItem("gs:dinheiro")); } catch { return DINHEIRO_VAZIO; } },
  set(patch: Partial<EstadoDinheiro>) { write("gs:dinheiro", { ...dinheiro.get(), ...patch }); emit("gs:dinheiro"); },
  limpar() { try { localStorage.removeItem("gs:dinheiro"); } catch {} emit("gs:dinheiro"); },
};

/** Coleção de veículos do radar de carros raros: registro manual do jogador, só neste aparelho. Nada é lido do jogo. */
export type SituacaoDoVeiculo = "quero" | "encontrado" | "guardado" | "vendido" | "perdido";
export const garagem = {
  ler: (raw: string | null): Record<string, SituacaoDoVeiculo> => { try { return raw ? (JSON.parse(raw) as Record<string, SituacaoDoVeiculo>) : {}; } catch { return {}; } },
  all: () => read<Record<string, SituacaoDoVeiculo>>("gs:garagem", {}),
  /** Marca a situação; passar a mesma de novo (ou null) apaga o registro. */
  set(id: string, s: SituacaoDoVeiculo | null) {
    const cur = { ...garagem.all() };
    if (s === null || cur[id] === s) delete cur[id]; else cur[id] = s;
    write("gs:garagem", cur); emit("gs:garagem");
    return cur[id] ?? null;
  },
};
