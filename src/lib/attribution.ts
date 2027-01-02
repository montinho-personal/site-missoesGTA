// De onde a pessoa veio (guardado no navegador só com consentimento; as exceções, sem gravar nada no aparelho, são a origem
// da compra feita na mesma visita e a contagem anônima de chegadas). Fica neste navegador e segue com o pedido,
// para o painel mostrar a origem de cada compra sem depender do Google Analytics.
// Primeiro toque: a primeira origem conhecida (90 dias). Último toque: a visita que trouxe a pessoa agora.
import { origemDoFunil, type EtapaContada } from "./funil-app";
import { chaveDaVisita, visitaDoEndereco } from "./visitas";
import { origemDoAcesso, type Origem } from "./acessos";

const FIRST = "gs:origem-primeira";
const LAST = "gs:origem";
const DAYS90 = 90 * 864e5;
const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"] as const;

export type Origin = Partial<Record<(typeof KEYS)[number] | "ref" | "landing" | "at", string>>;

const clip = (s: string) => s.slice(0, 120);

/** Lê a visita atual (UTM, clique de anúncio ou site que mandou para cá). Sem nada disso, é visita direta e não grava. */
export function captureOrigin(now: number) {
  try {
    const url = new URL(window.location.href);
    const o: Origin = {};
    for (const k of KEYS) { const v = url.searchParams.get(k); if (v) o[k] = clip(v); }
    let ref = "";
    try { const r = document.referrer ? new URL(document.referrer) : null; if (r && r.hostname !== url.hostname && !r.hostname.endsWith(".missoessecretasgta.com.br")) ref = r.hostname; } catch {}
    if (ref) o.ref = clip(ref);
    if (Object.keys(o).length === 0) return;
    o.landing = clip(url.pathname);
    o.at = new Date(now).toISOString().slice(0, 10);
    localStorage.setItem(LAST, JSON.stringify(o));
    const first = JSON.parse(localStorage.getItem(FIRST) ?? "null") as (Origin & { exp?: number }) | null;
    if (!first || (first.exp ?? 0) < now) localStorage.setItem(FIRST, JSON.stringify({ ...o, exp: now + DAYS90 }));
  } catch {}
}

/**
 * Origem de campanha tirada só do endereço (UTM ou clique de anúncio). Sem nada disso, null.
 * Função pura: é o que vale para a compra de quem não aceitou a medição (decisão do dono em 24/12/2026).
 */
const CAMPANHA = ["utm_source", "utm_medium", "utm_campaign", "gclid", "fbclid"] as const;
export function origemDoEndereco(p: URLSearchParams, pathname: string, dia: string): Origin | null {
  const o: Origin = {};
  for (const k of CAMPANHA) { const v = (p.get(k) ?? "").trim(); if (v) o[k] = clip(v); }
  if (Object.keys(o).length === 0) return null;
  o.landing = clip(pathname);
  o.at = dia.slice(0, 10);
  return o;
}

/**
 * Origem desta visita, guardada só na memória da página: sem cookie e sem gravar nada no aparelho.
 * Some ao fechar ou recarregar. Serve para a compra feita na mesma visita por quem chegou por link de campanha.
 */
let daVisita: Origin | null = null;
export function lembrarOrigemDaVisita(now: number) {
  if (daVisita) return;
  try { const url = new URL(window.location.href); daVisita = origemDoEndereco(url.searchParams, url.pathname, new Date(now).toISOString()); } catch {}
}

/** O que vai junto com o pedido: último e primeiro toque. Sem nada guardado, vai a origem desta visita, se houver. */
export function readOrigin(): string {
  try {
    let last: Origin | null = null; let first: (Origin & { exp?: number }) | null = null;
    try {
      last = JSON.parse(localStorage.getItem(LAST) ?? "null") as Origin | null;
      first = JSON.parse(localStorage.getItem(FIRST) ?? "null") as (Origin & { exp?: number }) | null;
    } catch {}
    if (!last && !first) return daVisita ? JSON.stringify({ ultimo: daVisita }) : "";
    if (first) delete first.exp;
    return JSON.stringify({ ultimo: last ?? undefined, primeiro: first ?? undefined });
  } catch { return ""; }
}

/** Texto curto para o painel: "instagram / stories / lancamento" ou "google.com" ou "direto". */
export function originLabel(o: Origin | null | undefined): string {
  if (!o) return "direto ou sem consentimento";
  if (o.utm_source) return [o.utm_source, o.utm_medium, o.utm_campaign].filter(Boolean).join(" / ");
  if (o.gclid) return "Google Ads";
  if (o.fbclid) return "Facebook/Instagram (link)";
  return o.ref ?? "direto";
}

/**
 * Contador próprio de chegadas por link rastreável (pedido do dono em 23/12/2026): soma 1 para a campanha, sem esperar o "Aceitar".
 * Não usa cookie, não grava nada neste aparelho e não manda nada que identifique a pessoa: só origem, campanha e página.
 * A memória da página evita somar duas vezes na mesma visita; recarregar soma de novo, e o servidor limita o exagero.
 */
const contadas = new Set<string>();
export function contarChegada() {
  try {
    const url = new URL(window.location.href);
    const v = visitaDoEndereco(url.searchParams, url.pathname);
    if (!v) return;
    const k = chaveDaVisita(v);
    if (contadas.has(k)) return;
    contadas.add(k);
    navigator.sendBeacon("/api/visita/", new Blob([JSON.stringify(v)], { type: "application/json" }));
  } catch {}
}

const DONO = "gs:aparelho-do-dono";
/** Chamado no painel: as visitas deste aparelho à página do app não entram na conversão. */
export function marcarAparelhoDoDono() { try { localStorage.setItem(DONO, "1"); } catch {} }

/**
 * Conversão da página do app (pedido do dono em 30/12/2026): soma 1 à etapa, sem esperar o "Aceitar".
 * Não usa cookie, não grava nada no aparelho e só manda a etapa e a origem. Cada etapa conta uma vez por visita.
 */
const etapas = new Set<EtapaContada>();
export function avisarFunil(etapa: EtapaContada) {
  try {
    if (etapas.has(etapa)) return;
    etapas.add(etapa);
    try { if (localStorage.getItem(DONO)) return; } catch {}
    // Recarregou ou voltou do pagamento: é a mesma visita.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (etapa === "visita" && nav && nav.type !== "navigate" && new URL(nav.name).pathname === window.location.pathname) return;
    const guardada = JSON.parse(readOrigin() || "null") as { ultimo?: Origin; primeiro?: Origin } | null;
    const o = origemDoFunil(daVisita ? { ...guardada, ultimo: daVisita } : guardada);
    navigator.sendBeacon("/api/funil/", new Blob([JSON.stringify({ etapa, ...o })], { type: "application/json" }));
  } catch {}
}

/**
 * Contador de acessos do site (pedido do dono em 02/01/2027): soma 1 página vista e, na primeira página, 1 visita.
 * Não usa cookie, não grava nada no aparelho e só manda a página e a origem. Recarregar não conta, nem o aparelho do dono.
 */
let origemDaSessao: Origem | null = null;
let ultimaPagina = "";
export function avisarAcesso(caminho: string) {
  try {
    if (caminho === ultimaPagina) return;
    ultimaPagina = caminho;
    const primeira = origemDaSessao === null;
    // Página carregada inteira a partir de outra página nossa é a mesma visita: conta a página, não uma visita nova.
    let continua = false;
    if (primeira) {
      let host = "";
      try { host = document.referrer ? new URL(document.referrer).hostname : ""; } catch {}
      continua = host === window.location.hostname;
      origemDaSessao = origemDoAcesso(new URL(window.location.href).searchParams, host);
    }
    try { if (localStorage.getItem(DONO)) return; } catch {}
    if (primeira) {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (nav && nav.type !== "navigate") return;
    }
    navigator.sendBeacon("/api/pagina-vista/", new Blob([JSON.stringify({ pagina: caminho, visita: primeira && !continua, ...origemDaSessao })], { type: "application/json" }));
  } catch {}
}
