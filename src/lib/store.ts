// Preferências guardadas só no aparelho do jogador (localStorage). Nada vai para servidor.
import { lerArsenal, type Arsenal, type EstadoDaArma } from "./arsenal-registro";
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
  all: () => [...new Set([...feitos.fora(), ...Object.entries(garimpo.all()).filter(([, r]) => r.estado === "coletei").map(([id]) => id)])],
  /** O que veio da calculadora, dos cofres e das missões concluídas, sem o garimpo: é o que o Faro de Grana usa para não contar duas vezes. */
  fora: () => [...new Set([...read<string[]>("gs:feitos", []), ...abertos.all().map((x) => x.split(":")[0]), ...Object.entries(dossie.all()).filter(([, r]) => r.estado === "concluida").map(([id]) => id)])],
  /** O que as outras ferramentas sabem, sem o dossiê de missões: é o que o Corre Fora do Radar usa para não contar duas vezes. */
  foraDoDossie: () => [...new Set([...read<string[]>("gs:feitos", []), ...abertos.all().map((x) => x.split(":")[0]), ...Object.entries(garimpo.all()).filter(([, r]) => r.estado === "coletei").map(([id]) => id)])],
  tirar(id: string) { const cur = read<string[]>("gs:feitos", []); if (cur.includes(id)) { write("gs:feitos", cur.filter((x) => x !== id)); emit("gs:feitos"); } },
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

/** Calculadora de venda de carros: a simulação em andamento e os negócios do jogador. Só neste aparelho; nada vai para servidor nem para a medição. */
export type ChaveDeCustoSalva = "aquisicao" | "reparo" | "registro" | "modificacoes" | "outras";
export interface EstadoVenda {
  carro: string | null; venda: string; vendaEditada: boolean; semCustos: boolean; minutos: string;
  custos: Record<ChaveDeCustoSalva, { valor: string; jaPago: boolean }>;
  vendaAtual: string; vendaReparado: string; custoReparo: string; minutosReparo: string;
}
export const VENDA_VAZIA: EstadoVenda = {
  carro: null, venda: "", vendaEditada: false, semCustos: false, minutos: "",
  custos: { aquisicao: { valor: "", jaPago: true }, reparo: { valor: "", jaPago: false }, registro: { valor: "", jaPago: false }, modificacoes: { valor: "", jaPago: false }, outras: { valor: "", jaPago: false } },
  vendaAtual: "", vendaReparado: "", custoReparo: "", minutosReparo: "",
};
export const venda = {
  ler: (raw: string | null): EstadoVenda => { try { const p = raw ? (JSON.parse(raw) as Partial<EstadoVenda>) : {}; return { ...VENDA_VAZIA, ...p, custos: { ...VENDA_VAZIA.custos, ...(p.custos ?? {}) } }; } catch { return VENDA_VAZIA; } },
  get: (): EstadoVenda => { try { return venda.ler(localStorage.getItem("gs:venda")); } catch { return VENDA_VAZIA; } },
  set(patch: Partial<EstadoVenda>) { write("gs:venda", { ...venda.get(), ...patch }); emit("gs:venda"); },
  limpar() { try { localStorage.removeItem("gs:venda"); } catch {} emit("gs:venda"); },
};
export interface NegocioSalvo { id: string; veiculoId: string | null; nome: string; venda: number; custosFuturos: number; custosJaPagos: number; minutos: number | null; situacao: "planejada" | "iniciada" | "concluida" | "cancelada"; recebido: number | null }
export const negocios = {
  ler: (raw: string | null): NegocioSalvo[] => { try { const p = raw ? JSON.parse(raw) : []; return Array.isArray(p) ? (p as NegocioSalvo[]) : []; } catch { return []; } },
  all: (): NegocioSalvo[] => { try { return negocios.ler(localStorage.getItem("gs:negocios")); } catch { return []; } },
  salvar(lista: NegocioSalvo[]) { write("gs:negocios", lista.slice(0, 100)); emit("gs:negocios"); },
};

/** Faro de Grana (dinheiro escondido): o que o jogador marcou em cada achado. Registro manual, só neste aparelho; nada é lido do jogo. */
export type EstadoDoAchado = "quero" | "achei" | "coletei" | "travado" | "revisar";
export interface RegistroDoAchado { estado: EstadoDoAchado; recebido?: number | null }
export const garimpo = {
  ler: (raw: string | null): Record<string, RegistroDoAchado> => { try { const p = raw ? JSON.parse(raw) : {}; return p && typeof p === "object" && !Array.isArray(p) ? (p as Record<string, RegistroDoAchado>) : {}; } catch { return {}; } },
  all: (): Record<string, RegistroDoAchado> => { try { return garimpo.ler(localStorage.getItem("gs:garimpo")); } catch { return {}; } },
  /** Marca o estado; null apaga o registro. `recebido` só faz sentido em "coletei". */
  set(id: string, estado: EstadoDoAchado | null, recebido?: number | null) {
    const cur = { ...garimpo.all() };
    if (estado === null) delete cur[id]; else cur[id] = { estado, ...(estado === "coletei" && typeof recebido === "number" ? { recebido } : {}) };
    write("gs:garimpo", cur); emit("gs:garimpo"); emit("gs:feitos");
    return cur[id] ?? null;
  },
};

/** Corre Fora do Radar (missões e eventos): o que o jogador marcou em cada atividade e em que passo do guia parou. Só neste aparelho. */
export type EstadoDoCorreSalvo = "quero" | "andamento" | "concluida" | "falhei";
export interface RegistroDoCorreSalvo { estado: EstadoDoCorreSalvo; passo?: number }
export const dossie = {
  ler: (raw: string | null): Record<string, RegistroDoCorreSalvo> => { try { const p = raw ? JSON.parse(raw) : {}; return p && typeof p === "object" && !Array.isArray(p) ? (p as Record<string, RegistroDoCorreSalvo>) : {}; } catch { return {}; } },
  all: (): Record<string, RegistroDoCorreSalvo> => { try { return dossie.ler(localStorage.getItem("gs:dossie")); } catch { return {}; } },
  /** Marca o estado; null apaga o registro. O passo do guia é guardado junto e sobrevive à troca de estado. */
  set(id: string, estado: EstadoDoCorreSalvo | null, passo?: number) {
    const cur = { ...dossie.all() };
    if (estado === null) delete cur[id]; else cur[id] = { estado, ...(typeof (passo ?? cur[id]?.passo) === "number" ? { passo: passo ?? cur[id]?.passo } : {}) };
    write("gs:dossie", cur); emit("gs:dossie"); emit("gs:feitos"); emit("gs:garimpo");
    return cur[id] ?? null;
  },
  /** Apaga só o progresso das missões (campanha nova). Cofres, dinheiro e garimpo não são tocados. */
  limpar() { try { localStorage.removeItem("gs:dossie"); } catch {} emit("gs:dossie"); emit("gs:feitos"); emit("gs:garimpo"); },
};
/** Personagem que o jogador está usando ("" = não informou). */
export const personagem = {
  get: () => read<string>("gs:personagem", ""),
  set(p: "jason" | "lucia" | "") { write("gs:personagem", p); emit("gs:personagem"); },
};

/** Arsenal Escondido (armas): o que o jogador marcou em cada ficha com arma. Registro manual, só neste aparelho; nada é lido do jogo. */
export const arsenal = {
  all: (): Arsenal => { try { return lerArsenal(localStorage.getItem("gs:arsenal")); } catch { return {}; } },
  /** null apaga o registro. */
  set(id: string, estado: EstadoDaArma | null) {
    const cur = { ...arsenal.all() };
    if (estado === null) delete cur[id]; else cur[id] = estado;
    write("gs:arsenal", cur); emit("gs:arsenal");
  },
};
