"use client";
import Link from "next/link";
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "../Icon";
import { EmptyState, SpoilerBadge, StatusBadge } from "../ui";
import { FavButton, RevealButton, SpoilerToggle } from "../client";
import { track } from "@/lib/analytics";
import { abertos, capitulo, history } from "@/lib/store";
import { statusInfo } from "@/lib/labels";
import { buscarCofres, indiceDeCofres, limparTermo, tipoLabel, type ItemDeCofre, type LocalDeCofre, type TipoDeTrava } from "@/lib/cofres";
import type { VerificationStatus } from "@/lib/types";

const TOOL = "cofres";
const sub = (name: string) => (cb: () => void) => {
  window.addEventListener(name, cb); window.addEventListener("storage", cb);
  return () => { window.removeEventListener(name, cb); window.removeEventListener("storage", cb); };
};
const lerLocal = (k: string, vazio: string) => () => { try { return localStorage.getItem(k) ?? vazio; } catch { return vazio; } };

export function useAbertos(): string[] {
  const raw = useSyncExternalStore(sub("gs:cofres"), lerLocal("gs:cofres", "[]"), () => "[]");
  try { return JSON.parse(raw) as string[]; } catch { return []; }
}
function useCapitulo(): number {
  const raw = useSyncExternalStore(sub("gs:capitulo"), lerLocal("gs:capitulo", "0"), () => "0");
  return Number(raw) || 0;
}
const semAssinatura = () => () => {};
/** A busca que veio no endereço (?q= e ?regiao=): é assim que um link leva direto a um resultado. */
function useParametros(): { q: string; regiao: string } {
  const raw = useSyncExternalStore(semAssinatura, () => window.location.search, () => "");
  return useMemo(() => { const p = new URLSearchParams(raw); return { q: (p.get("q") ?? "").slice(0, 80), regiao: p.get("regiao") ?? "" }; }, [raw]);
}

/** O código em letra grande, com botão de copiar. É a resposta: nada fica na frente dela. */
export function CodigoPlaca({ codigo, abre, localId, origem }: { codigo: string; abre: string; localId: string; origem: string }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(codigo); } catch { return; }
    setCopiado(true); setTimeout(() => setCopiado(false), 2200);
    track("safe_code_copied", { tool: TOOL, entry_id: localId, placement: origem });
  };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p className="code-plate" translate="no"><span className="sr-only">Código: </span>{codigo}</p>
      <button type="button" className="btn btn-ghost btn-sm" onClick={copiar} aria-label={`Copiar o código ${codigo} (${abre})`}>
        <Icon name={copiado ? "check" : "copy"} size={16} />{copiado ? "Copiado" : "Copiar"}
      </button>
      <span role="status" aria-live="polite" className="sr-only">{copiado ? "Código copiado. Agora é com você." : ""}</span>
    </div>
  );
}

/** "Já abri": o progresso do jogador, guardado só no aparelho dele. */
export function BotaoAbri({ item, localId, origem, onAbrir }: { item: ItemDeCofre; localId: string; origem: string; onAbrir?: (agora: boolean) => void }) {
  const on = useAbertos().includes(item.id);
  return (
    <button type="button" aria-pressed={on} className="abri-btn chip"
      onClick={() => { const agora = abertos.toggle(item.id); if (agora) track("safe_marked_completed", { tool: TOOL, entry_id: localId, placement: origem, has_code: Boolean(item.codigo) }); onAbrir?.(agora); }}>
      <Icon name="check" size={16} />{on ? "Já abri" : "Marcar como aberto"}
    </button>
  );
}

function Item({ item, local, origem, onAbrir }: { item: ItemDeCofre; local: LocalDeCofre; origem: string; onAbrir: (agora: boolean) => void }) {
  return (
    <li className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5 sm:p-4">
      {item.codigo ? (
        <>
          <CodigoPlaca codigo={item.codigo} abre={item.abre} localId={local.id} origem={origem} />
          <p className="mt-2 text-[0.97rem]"><span className="label text-cyan mr-2">{tipoLabel[item.tipo]}</span>{item.abre}</p>
        </>
      ) : (
        <>
          <p className="badge tone-gray">Sem código</p>
          <p className="mt-2 text-[0.97rem]">{item.abre}</p>
        </>
      )}
      <div className="mt-3"><BotaoAbri item={item} localId={local.id} origem={origem} onAbrir={onAbrir} /></div>
    </li>
  );
}

// memo: digitar na busca não redesenha os 50 cartões, só troca quem aparece e a ordem.
const Cartao = memo(function Cartao({ l, game, origem, aoAbrirFicha, appBase }: { l: LocalDeCofre; game: string; origem: string; aoAbrirFicha: (id: string) => void; appBase: string }) {
  const [acabouDeAbrir, setAcabou] = useState(false);
  const onAbrirFicha = () => aoAbrirFicha(l.id);
  return (
    <article className="card p-4 sm:p-5" data-spoiler={l.spoiler} data-local={l.id}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-extrabold leading-snug"><Link href={`${l.url}#codigos`} className="hover:text-pink" onClick={onAbrirFicha}>{l.titulo}</Link></h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-fg-subtle">
            {l.regiaoNome && <span className="inline-flex items-center gap-1"><Icon name="pin" size={14} />{l.regiaoNome}</span>}
            {l.capitulo > 0 && <span>A partir do capítulo {l.capitulo}</span>}
            {l.personagem && <span>{l.personagem}</span>}
          </p>
        </div>
        <FavButton id={l.id} title={l.titulo} />
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2"><StatusBadge status={l.selo} /><SpoilerBadge level={l.spoiler} /></div>

      <div className="relative mt-3.5">
        <div className="spoiler-content">
          <ul className="flex flex-col gap-2.5">{l.itens.map((i) => <Item key={i.id} item={i} local={l} origem={origem} onAbrir={setAcabou} />)}</ul>
          {l.onde && <p className="mt-3 text-[0.95rem] text-fg-muted"><span className="label text-fg-subtle mr-2">Onde</span>{l.onde}</p>}
        </div>
        <div className="spoiler-veil absolute inset-0 z-10 flex-col items-start justify-center gap-2">
          <p className="font-semibold">Este lugar entrega parte da história</p>
          <RevealButton />
        </div>
      </div>

      {acabouDeAbrir && (
        <p role="status" className="mt-3 rounded-lg border border-ok/40 bg-ok/5 px-3.5 py-2.5 text-[0.95rem]">
          <strong className="text-ok">Mais um segredo descoberto.</strong>{" "}
          {l.regiao && <>Já que você está por aí, <Link className="link" href={`/${game}/mapa/${l.regiao}/`} onClick={() => track("safe_related_clicked", { tool: TOOL, entry_id: l.id, region: l.regiao ?? "", placement: "apos_abrir" })}>olha o que mais tem escondido em {l.regiaoNome}</Link>.</>}
        </p>
      )}

      <p className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
        <Link href={`${l.url}#codigos`} className="link inline-flex items-center gap-1.5 py-1.5" onClick={onAbrirFicha}>Como chegar, passo a passo e fontes<Icon name="arrow" size={15} /></Link>
        <Link href={`/enviar-descoberta/?tipo=correcao&assunto=codigo&ref=${l.id}`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg" onClick={() => track("safe_report_clicked", { tool: TOOL, entry_id: l.id, placement: origem })}>Não funcionou? Avise a gente</Link>
        {l.valor && <Link href={`/${game}/calculadora-de-dinheiro/?somar=${encodeURIComponent(l.id)}`} className="link inline-flex items-center gap-1.5 py-1.5" title="Quer saber quanto essa recompensa aproxima você da sua meta? Calcule aqui." onClick={() => track("money_safe_integration_clicked", { tool: "dinheiro", placement: origem, entry_id: l.id })}><Icon name="cash" size={15} />Somar à minha meta</Link>}
        {l.appRef && <a href={`${appBase}/app/s/${encodeURIComponent(l.appRef)}?utm_source=site&utm_medium=ferramenta&utm_campaign=codigos_de_cofres`} rel="noopener" className="py-1.5 text-violet underline underline-offset-4 hover:text-fg" onClick={() => track("cta_click", { cta_key: "ferramenta_cofres_link_direto", placement: origem, context: l.id })}>Abrir no aplicativo</a>}
      </p>
    </article>
  );
});

const indices = new WeakMap<LocalDeCofre[], ReturnType<typeof indiceDeCofres>>();
function indiceDe(locais: LocalDeCofre[]) {
  let i = indices.get(locais);
  if (!i) { i = indiceDeCofres(locais); indices.set(locais, i); }
  return i;
}

type Sel = { regiao?: string; tipo?: TipoDeTrava; selo?: VerificationStatus };

/**
 * O buscador. Todos os lugares saem no HTML do servidor (bom para quem chega pelo Google e para quem está sem JavaScript);
 * a busca e os filtros só escondem e reordenam. Nenhuma combinação de filtro vira endereço para indexar.
 */
export function CofreFinder({ locais, game, regiaoFixa, exemplos, appBase }: { locais: LocalDeCofre[]; game: string; regiaoFixa?: string; exemplos: string[]; appBase: string }) {
  const param = useParametros();
  const [digitado, setDigitado] = useState<string | null>(null);
  const query = digitado ?? param.q;
  const [busca, setBusca] = useState(""); // a busca já "assentada" (com atraso), a que filtra a lista
  const [selEscolhida, setSel] = useState<Sel | null>(null);
  const sel: Sel = selEscolhida ?? (param.regiao && !regiaoFixa && locais.some((l) => l.regiao === param.regiao) ? { regiao: param.regiao } : {});
  const [soCodigo, setSoCodigo] = useState(false);
  const [semAbertos, setSemAbertos] = useState(false);
  const [aberto, setAberto] = useState(false);
  const feitos = useAbertos();
  const cap = useCapitulo();
  const id = useId();
  const medido = useRef("");
  const histRaw = useSyncExternalStore(sub("gs:hist"), () => JSON.stringify(history.all()), () => "[]");
  const hist = JSON.parse(histRaw) as string[];

  // O índice só é montado na primeira busca: quem só veio ler a lista não paga por ele.
  const ordem = useMemo(() => (busca ? buscarCofres(indiceDe(locais), busca) : null), [locais, busca]);

  useEffect(() => {
    const t = setTimeout(() => setBusca(query.trim().length >= 2 ? query : ""), 120);
    return () => clearTimeout(t);
  }, [query]);

  // Medição: só quando a pessoa parou de digitar, uma vez por termo, e sem texto que identifique alguém.
  useEffect(() => {
    const termo = limparTermo(busca);
    if (termo.length < 3 || medido.current === termo || ordem === null) return;
    const t = setTimeout(() => {
      medido.current = termo;
      track(ordem.length ? "safe_search" : "safe_search_no_results", { tool: TOOL, search_term: termo, results: ordem.length, region: regiaoFixa ?? sel.regiao ?? "" });
    }, 900);
    return () => clearTimeout(t);
  }, [busca, ordem, regiaoFixa, sel.regiao]);

  // O endereço acompanha a busca: voltar da ficha traz o jogador para onde ele estava.
  const mexeu = digitado !== null || selEscolhida !== null;
  useEffect(() => {
    if (!mexeu) return; // quem chegou por um link com a busca pronta fica com o endereço que recebeu
    const p = new URLSearchParams();
    if (busca.trim()) p.set("q", busca.trim());
    if (sel.regiao && !regiaoFixa) p.set("regiao", sel.regiao);
    const novo = `${window.location.pathname}${p.size ? `?${p}` : ""}`;
    if (novo !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, "", novo);
  }, [mexeu, busca, sel.regiao, regiaoFixa]);

  const facetas = useMemo(() => {
    const conta = <K extends string>(pega: (l: LocalDeCofre) => K[] | K | null, rotulo: (k: K, l: LocalDeCofre) => string) => {
      const m = new Map<K, { label: string; n: number }>();
      for (const l of locais) for (const k of [pega(l)].flat().filter(Boolean) as K[]) m.set(k, { label: rotulo(k, l), n: (m.get(k)?.n ?? 0) + 1 });
      return [...m].map(([value, v]) => ({ value, ...v })).sort((a, b) => b.n - a.n);
    };
    return {
      regiao: conta((l) => l.regiao, (_k, l) => l.regiaoNome ?? ""),
      tipo: conta<TipoDeTrava>((l) => [...new Set(l.itens.map((i) => i.tipo))], (k) => tipoLabel[k]),
      selo: conta<VerificationStatus>((l) => l.selo, (k) => statusInfo[k].label),
      capitulos: [...new Set(locais.map((l) => l.capitulo).filter((c) => c > 0))].sort((a, b) => a - b),
    };
  }, [locais]);

  const passa = (l: LocalDeCofre) => {
    if (sel.regiao && l.regiao !== sel.regiao) return false;
    if (sel.tipo && !l.itens.some((i) => i.tipo === sel.tipo)) return false;
    if (sel.selo && l.selo !== sel.selo) return false;
    if (soCodigo && !l.itens.some((i) => i.codigo)) return false;
    if (cap > 0 && l.capitulo > cap) return false;
    if (semAbertos && l.itens.every((i) => feitos.includes(i.id))) return false;
    return true;
  };
  const base = ordem === null ? locais : ordem.map((x) => locais.find((l) => l.id === x)).filter((l): l is LocalDeCofre => Boolean(l));
  const visiveis = base.filter(passa);
  const mostrar = new Map(visiveis.map((l, i) => [l.id, i]));

  // O cartão avisa "abriram a ficha"; a posição e a busca do momento ficam guardadas aqui, sem redesenhar os cartões.
  const momento = useRef({ query, busca, mostrar });
  useEffect(() => { momento.current = { query, busca, mostrar }; });
  const aoAbrirFicha = useCallback((idLocal: string) => {
    const m = momento.current;
    history.add(m.query);
    track("safe_result_opened", { tool: TOOL, entry_id: idLocal, position: (m.mostrar.get(idLocal) ?? 0) + 1, searched: Boolean(m.busca) });
  }, []);

  const ativos = Object.values(sel).filter(Boolean).length + (soCodigo ? 1 : 0) + (semAbertos ? 1 : 0) + (cap > 0 ? 1 : 0);
  const limpar = () => { setSel({}); setSoCodigo(false); setSemAbertos(false); capitulo.set(0); };
  const escolher = <K extends keyof Sel>(k: K, v: Sel[K]) => {
    setSel({ ...sel, [k]: sel[k] === v ? undefined : v });
    track("safe_filter_used", { tool: TOOL, filter: k, value: String(v) });
  };

  // Progresso: conta só o recorte em que o jogador está (a região escolhida, ou tudo).
  const recorte = locais.filter((l) => !sel.regiao || l.regiao === sel.regiao);
  const totalItens = recorte.reduce((n, l) => n + l.itens.length, 0);
  const feitosAqui = recorte.reduce((n, l) => n + l.itens.filter((i) => feitos.includes(i.id)).length, 0);
  const nomeRecorte = sel.regiao ? facetas.regiao.find((r) => r.value === sel.regiao)?.label : regiaoFixa ? locais[0]?.regiaoNome : null;
  const origem = regiaoFixa ? "ferramenta_regiao" : "ferramenta";
  const temFiltro = !regiaoFixa && facetas.regiao.length > 1 || facetas.tipo.length > 1 || facetas.selo.length > 1 || facetas.capitulos.length > 1;

  return (
    <div>
      <form role="search" action={`/${game}/codigos-de-cofres/`} onSubmit={(e) => { e.preventDefault(); history.add(query); (document.activeElement as HTMLElement | null)?.blur(); }} className="relative">
        <label htmlFor={`${id}-q`} className="sr-only">Buscar código por lugar, região ou descrição</label>
        <Icon name="search" size={22} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none" />
        <input id={`${id}-q`} name="q" type="search" value={query} onChange={(e) => setDigitado(e.target.value)}
          autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" aria-controls={`${id}-lista`}
          placeholder="Ex.: cabana do lago, motel, bunker…" className="field !pl-12 !min-h-14 text-lg" />
      </form>

      {!busca && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="label text-fg-subtle mr-1">{hist.length ? "Suas últimas buscas" : "Tente"}</span>
          {(hist.length ? hist.slice(0, 4) : exemplos).map((ex) => <button key={ex} type="button" className="chip" onClick={() => setDigitado(ex)}>{hist.length > 0 && <Icon name="clock" size={15} />}{ex}</button>)}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {temFiltro && (
          <button type="button" className="chip" aria-expanded={aberto} aria-controls={`${id}-filtros`} onClick={() => setAberto(!aberto)}>
            <Icon name="grid" size={16} />Filtros{ativos > 0 && <span className="rounded-full bg-pink-strong text-white text-xs font-bold px-1.5">{ativos}</span>}
          </button>
        )}
        <button type="button" className="chip" aria-pressed={soCodigo} onClick={() => { setSoCodigo(!soCodigo); track("safe_filter_used", { tool: TOOL, filter: "so_com_codigo", value: String(!soCodigo) }); }}>
          <Icon name="lock" size={16} />Só com código
        </button>
        {feitos.length > 0 && (
          <button type="button" className="chip" aria-pressed={semAbertos} onClick={() => { setSemAbertos(!semAbertos); track("safe_filter_used", { tool: TOOL, filter: "esconder_abertos", value: String(!semAbertos) }); }}>
            <Icon name="check" size={16} />Esconder os que já abri
          </button>
        )}
        <SpoilerToggle compact />
        <p className="ml-auto text-sm text-fg-subtle" aria-live="polite">{visiveis.length} de {locais.length} lugares</p>
      </div>

      {temFiltro && (
        <div id={`${id}-filtros`} hidden={!aberto} className="card p-4 sm:p-5 mt-3 flex flex-col gap-4">
          {!regiaoFixa && facetas.regiao.length > 1 && (
            <fieldset><legend className="label text-fg-subtle mb-2">Região</legend>
              <div className="flex flex-wrap gap-2">{facetas.regiao.map((f) => <button key={f.value} type="button" className="chip" aria-pressed={sel.regiao === f.value} onClick={() => escolher("regiao", f.value)}>{f.label}<span className="opacity-60 text-xs">{f.n}</span></button>)}</div>
            </fieldset>
          )}
          {facetas.tipo.length > 1 && (
            <fieldset><legend className="label text-fg-subtle mb-2">O que você quer abrir</legend>
              <div className="flex flex-wrap gap-2">{facetas.tipo.map((f) => <button key={f.value} type="button" className="chip" aria-pressed={sel.tipo === f.value} onClick={() => escolher("tipo", f.value)}>{f.label}<span className="opacity-60 text-xs">{f.n}</span></button>)}</div>
            </fieldset>
          )}
          {facetas.capitulos.length > 1 && (
            <fieldset><legend className="label text-fg-subtle mb-2">Em que capítulo você está?</legend>
              <div className="flex flex-wrap gap-2">{facetas.capitulos.map((c) => <button key={c} type="button" className="chip" aria-pressed={cap === c} onClick={() => { capitulo.set(cap === c ? 0 : c); track("safe_filter_used", { tool: TOOL, filter: "capitulo", value: String(c) }); }}>Capítulo {c}</button>)}</div>
              <p className="field-hint">Esconde o que só abre depois. Lugar sem capítulo registrado continua aparecendo.</p>
            </fieldset>
          )}
          {facetas.selo.length > 1 && (
            <fieldset><legend className="label text-fg-subtle mb-2">Selo de verificação</legend>
              <div className="flex flex-wrap gap-2">{facetas.selo.map((f) => <button key={f.value} type="button" className="chip" aria-pressed={sel.selo === f.value} onClick={() => escolher("selo", f.value)}>{f.label}<span className="opacity-60 text-xs">{f.n}</span></button>)}</div>
            </fieldset>
          )}
          {ativos > 0 && <button type="button" className="link self-start py-1" onClick={limpar}>Limpar filtros</button>}
        </div>
      )}

      {feitosAqui > 0 && (
        <div className="mt-4 card p-4" role="status">
          <p className="text-[0.97rem]"><strong className="text-ok">Você abriu {feitosAqui} de {totalItens}</strong> {nomeRecorte ? `em ${nomeRecorte}` : "no arquivo"}.{feitosAqui === totalItens ? " Não sobrou nada trancado por aqui." : ""}</p>
          <div className="mt-2 h-2 rounded-full bg-ink-600 overflow-hidden" aria-hidden="true"><div className="h-full rounded-full bg-ok" style={{ width: `${Math.round((feitosAqui / totalItens) * 100)}%` }} /></div>
        </div>
      )}

      {busca && visiveis.length > 0 && <p className="mt-5 label text-pink">Código na mão. Agora é com você.</p>}

      <ul id={`${id}-lista`} className="mt-4 grid gap-4 lg:grid-cols-2">
        {locais.map((l) => (
          <li key={l.id} hidden={!mostrar.has(l.id)} style={{ order: mostrar.get(l.id) ?? 9999 }}>
            <Cartao l={l} game={game} origem={origem} aoAbrirFicha={aoAbrirFicha} appBase={appBase} />
          </li>
        ))}
      </ul>

      {visiveis.length === 0 && (
        <div className="mt-4">
          {ordem !== null && ordem.length === 0 ? (
            <EmptyState title="Esse segredo ainda não apareceu por aqui.">
              <p>Tente outra descrição: o nome da região, o que tem em volta, o tipo de lugar. Se você achou um cofre que não está no arquivo, <Link className="link" href="/enviar-descoberta/">conta para a gente</Link> que a Nina investiga. Inventar código, a gente não inventa.</p>
              <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setDigitado("")}>Ver todos os códigos</button></p>
            </EmptyState>
          ) : (
            <EmptyState title="Nada com essa combinação de filtros">
              <p>Tire um filtro ou <button type="button" className="link" onClick={limpar}>limpe todos</button>.</p>
            </EmptyState>
          )}
        </div>
      )}
    </div>
  );
}
