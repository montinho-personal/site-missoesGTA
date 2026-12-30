"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { BotaoGrupo } from "./Grupo";
import { Icon } from "./Icon";
import { buscarCarros, marcaDaBusca, type CarroNaBusca } from "@/lib/carro-real";
import { ancoraDaMarca } from "@/lib/vida-real";
import { loadCarros, loadIndex, runSearch, type SearchHit } from "@/lib/search";
import { history } from "@/lib/store";
import { track } from "@/lib/analytics";
import { statusInfo } from "@/lib/labels";
import { useSpoilersOn } from "./client";

const QUICK = [
  { href: "/gta-6/missoes-secretas/", label: "Missões secretas" },
  { href: "/gta-6/codigos-de-cofres/", label: "Códigos de cofres" },
  { href: "/gta-6/dinheiro/", label: "Dinheiro escondido" },
  { href: "/gta-6/veiculos/", label: "Carros raros" },
  { href: "/gta-6/carros-da-vida-real/", label: "Carros na vida real" },
  { href: "/gta-6/lugares-secretos/", label: "Bunkers" },
  { href: "/gta-6/easter-eggs/", label: "Easter eggs" },
  { href: "/gta-6/dicas/", label: "Dicas" },
];

const subHist = (cb: () => void) => { window.addEventListener("gs:hist", cb); return () => window.removeEventListener("gs:hist", cb); };

/** Os carros que casam com a busca: nome no jogo, carro real e onde achar. Até 3; o resto está na lista. */
function CarrosNaBusca({ carros, query, onNavigate }: { carros: CarroNaBusca[]; query: string; onNavigate: () => void }) {
  const marca = marcaDaBusca(carros, query), armas = carros[0].tipo === "arma";
  const rota = `/gta-6/${armas ? "armas" : "carros"}-da-vida-real/`;
  const lista = marca ? `${rota}#${ancoraDaMarca(marca)}` : `${rota}?q=${encodeURIComponent(query.slice(0, 60))}`;
  const clicou = (id: string) => { track("real_car_result_clicked", { tool: "vida-real", item_id: id, placement: "busca_global" }); onNavigate(); };
  return (
    <section data-carros-na-busca aria-label="Carros e armas com esse nome, no jogo ou na vida real" className="mb-3">
      <ul className="flex flex-col gap-2">
        {carros.slice(0, 3).map((c) => (
          <li key={c.id}>
            <Link href={c.url ?? `/gta-6/${c.tipo === "arma" ? "armas" : "carros"}-da-vida-real/?q=${encodeURIComponent(c.nome)}`} onClick={() => clicou(c.id)} className="card border-cyan/60 flex gap-3.5 p-3.5 sm:p-4 items-start">
              <span className="text-cyan mt-0.5 shrink-0"><Icon name={c.tipo === "arma" ? "target" : "car"} size={22} /></span>
              <span className="min-w-0 grow">
                <span className="block font-display font-bold text-lg leading-snug">{c.nome}</span>
                <span className="block text-[0.97rem]">{c.real ? <><span className="text-fg-subtle">Na vida real, lembra:</span> <strong className="text-cyan">{c.real}</strong></> : <span className="text-fg-subtle">Ainda sem fonte do carro real.</span>}</span>
                {c.estado !== "conferido" && <span className="block text-sm text-gold">Em verificação</span>}
                <span className="mt-1 block text-sm text-fg-muted">{c.titulo ? `Onde achar: ${c.titulo}${c.mais > 0 ? ` e mais ${c.mais}` : ""}` : (c.tipo === "arma" ? "Ver na lista de armas reais" : "Ver na lista de carros reais")}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href={lista} onClick={() => clicou("lista")} className="link inline-flex items-center gap-1.5 py-2.5 font-semibold">{marca ? `${marca} no GTA 6: ver ${carros.length > 3 ? (armas ? `as ${carros.length} armas` : `os ${carros.length} carros`) : "a lista"}` : armas ? "Todas as armas e o nome real" : "Todos os carros e o nome real"}<Icon name="arrow" size={15} /></Link>
    </section>
  );
}

export function SearchPanel({ initial = "", autoFocus, onNavigate }: { initial?: string; autoFocus?: boolean; onNavigate?: () => void }) {
  const [query, setQuery] = useState(initial);
  const [found, setHits] = useState<SearchHit[] | null>(null);
  const [carrosAchados, setCarros] = useState<CarroNaBusca[]>([]);
  const carros = query.trim().length >= 2 ? carrosAchados : [];
  const hits = query.trim().length >= 2 ? found : null; // menos de 2 letras: volta aos atalhos
  const [failed, setFailed] = useState(false);
  const listId = useId();
  const spoilersOn = useSpoilersOn();
  const histRaw = useSyncExternalStore(subHist, () => JSON.stringify({ on: history.enabled(), items: history.all() }), () => '{"on":false,"items":[]}');
  const hist = JSON.parse(histRaw) as { on: boolean; items: string[] };
  const lastTracked = useRef("");

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    let alive = true;
    const t = setTimeout(async () => {
      try {
        // Se a lista de carros falhar, a busca do site continua normal.
        const [ms, lista] = await Promise.all([loadIndex(), loadCarros().catch(() => [])]);
        if (!alive) return;
        const nomes = buscarCarros(lista, term);
        setCarros(nomes);
        const res = runSearch(ms, term);
        setHits(res); setFailed(false);
        if (lastTracked.current !== term && term.length >= 3) {
          lastTracked.current = term;
          track(res.length || nomes.length ? "search" : "search_no_results", { search_term: term, results: res.length });
        }
      } catch { if (alive) setFailed(true); }
    }, 140);
    return () => { alive = false; clearTimeout(t); };
  }, [query]);

  const go = (hit?: SearchHit) => { history.add(query); if (hit) track("search_result_click", { search_term: query.trim(), url: hit.url }); onNavigate?.(); };

  return (
    <div>
      <form role="search" action="/busca/" onSubmit={() => history.add(query)} className="relative">
        <label htmlFor={`${listId}-in`} className="sr-only">Buscar no site</label>
        <Icon name="search" size={22} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none" />
        <input id={`${listId}-in`} name="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus={autoFocus}
          autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search"
          placeholder="O que você quer descobrir?" aria-controls={listId}
          className="field !pl-12 !min-h-14 text-lg" />
      </form>

      <div id={listId} aria-live="polite" className="mt-4">
        {failed && <p className="text-fg-muted">Não foi possível carregar a busca agora. Tente de novo em instantes.</p>}

        {hits === null && !failed && (
          <div className="flex flex-col gap-5">
            {hist.items.length > 0 && (
              <div>
                <div className="flex items-center justify-between"><p className="label text-fg-subtle">Suas últimas buscas</p>
                  <button type="button" className="link text-sm py-2" onClick={() => history.clear()}>Limpar</button></div>
                <div className="flex flex-wrap gap-2 mt-2">{hist.items.map((h) => <button key={h} type="button" className="chip" onClick={() => setQuery(h)}><Icon name="clock" size={15} />{h}</button>)}</div>
              </div>
            )}
            <div>
              <p className="label text-fg-subtle">Atalhos</p>
              <div className="flex flex-wrap gap-2 mt-2">{QUICK.map((qk) => <Link key={qk.href} href={qk.href} className="chip" onClick={() => onNavigate?.()}>{qk.label}</Link>)}</div>
            </div>
            <label className="flex items-start gap-3 text-sm text-fg-muted cursor-pointer">
              <input type="checkbox" className="mt-1 size-5 accent-[#ff4d9d]" checked={hist.on} onChange={(e) => history.setEnabled(e.target.checked)} />
              <span>Guardar minhas buscas neste aparelho. Fica só no seu navegador e você pode apagar quando quiser.</span>
            </label>
          </div>
        )}

        {/* Nome de carro, do jogo ou da vida real: a tradução vem antes de tudo (pedido do dono, 30/12/2026). */}
        {carros.length > 0 && !failed && <CarrosNaBusca carros={carros} query={query.trim()} onNavigate={() => { history.add(query); onNavigate?.(); }} />}

        {/* Quem busca cofre, senha ou código quer o buscador de códigos: o atalho leva a busca junto. */}
        {query.trim().length >= 2 && /\b(cofres?|senhas?|c[oó]digos?|safe|combina[cç][aã]o)\b/i.test(query) && (
          <Link href={`/gta-6/codigos-de-cofres/?q=${encodeURIComponent(query.trim())}`} onClick={() => { track("article_tool_cta_clicked", { tool: "cofres", placement: "busca_global" }); onNavigate?.(); }}
            className="card border-gold/50 flex gap-3.5 p-3.5 sm:p-4 items-center mb-2">
            <span className="text-gold shrink-0"><Icon name="lock" size={22} /></span>
            <span className="grow"><span className="block font-display font-bold text-lg leading-snug">Buscador de códigos de cofres</span><span className="block text-sm text-fg-muted">Procure pelo lugar ou pela descrição e pegue o código.</span></span>
            <Icon name="arrow" size={18} className="text-fg-subtle shrink-0" />
          </Link>
        )}

        {/* Quem busca por venda ou lucro de carro ganha o atalho da calculadora de venda. */}
        {query.trim().length >= 2 && /\b(vend\w*|revenda|lucro|sell|selling)\b/i.test(query) && (
          <Link href="/gta-6/calculadora-de-venda-de-carros/" onClick={() => { track("article_tool_cta_clicked", { tool: "venda", placement: "busca_global" }); onNavigate?.(); }}
            className="card border-gold/50 flex gap-3.5 p-3.5 sm:p-4 items-center mb-2">
            <span className="text-gold shrink-0"><Icon name="cash" size={22} /></span>
            <span className="grow"><span className="block font-display font-bold text-lg leading-snug">Calculadora de venda de carros</span><span className="block text-sm text-fg-muted">Veja quanto sobra no bolso antes de entregar a nave.</span></span>
            <Icon name="arrow" size={18} className="text-fg-subtle shrink-0" />
          </Link>
        )}

        {/* Quem busca carro, moto ou veículo ganha o atalho do localizador de carros raros, já com a busca. */}
        {query.trim().length >= 2 && /\b(carros?|motos?|ve[ií]culos?|naves?|supercarros?|raros?|cars?|garagem)\b/i.test(query) && (
          <Link href={`/gta-6/carros-raros/?q=${encodeURIComponent(query.trim().slice(0, 80))}`} onClick={() => { track("article_tool_cta_clicked", { tool: "veiculos", placement: "busca_global" }); onNavigate?.(); }}
            className="card border-gold/50 flex gap-3.5 p-3.5 sm:p-4 items-center mb-2">
            <span className="text-gold shrink-0"><Icon name="car" size={22} /></span>
            <span className="grow"><span className="block font-display font-bold text-lg leading-snug">Localizador de carros raros</span><span className="block text-sm text-fg-muted">Procure pelo nome, pela cor ou pela aparência e veja onde fica.</span></span>
            <Icon name="arrow" size={18} className="text-fg-subtle shrink-0" />
          </Link>
        )}

        {/* Quem busca dinheiro, meta ou calculadora ganha o atalho da calculadora de dinheiro. */}
        {query.trim().length >= 2 && /\b(dinheiro|grana|calculadora|meta|money|ricos?|milh[aã]o|milh[oõ]es)\b/i.test(query) && (
          <Link href="/gta-6/calculadora-de-dinheiro/" onClick={() => { track("article_tool_cta_clicked", { tool: "dinheiro", placement: "busca_global" }); onNavigate?.(); }}
            className="card border-gold/50 flex gap-3.5 p-3.5 sm:p-4 items-center mb-2">
            <span className="text-gold shrink-0"><Icon name="cash" size={22} /></span>
            <span className="grow"><span className="block font-display font-bold text-lg leading-snug">Calculadora de dinheiro</span><span className="block text-sm text-fg-muted">Veja quanto falta para a sua meta e o que rende mais.</span></span>
            <Icon name="arrow" size={18} className="text-fg-subtle shrink-0" />
          </Link>
        )}

        {hits && hits.length > 0 && (
          <ul className="flex flex-col gap-2">
            {hits.map((h) => {
              const veiled = spoilersOn && h.spoiler === "historia";
              return (
                <li key={h.id}>
                  <Link href={h.url} onClick={() => go(h)} className="card flex gap-3.5 p-3.5 sm:p-4 items-start">
                    <span className="text-cyan mt-0.5 shrink-0"><Icon name={h.icon} size={22} /></span>
                    <span className="min-w-0 grow">
                      <span className="block font-display font-bold text-lg leading-snug">{veiled ? "Descoberta com spoiler da história" : h.title}</span>
                      <span className="block text-sm text-fg-muted line-clamp-2">{veiled ? "Desligue a proteção contra spoilers ou abra para ver." : h.answer}</span>
                      <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle">
                        <span>{h.catName}</span>{h.regionName && <span>{h.regionName}</span>}
                        <span className={`tone-${statusInfo[h.status].tone} font-semibold`}>{statusInfo[h.status].short}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {hits && hits.length === 0 && carros.length === 0 && (
          <div className="card p-5">
            <p className="font-display text-lg font-bold">Nem o Brian ouviu falar de “{query.trim()}”.</p>
            <p className="text-fg-muted mt-1.5">E olha que ele ouve de tudo. Ainda não temos nada sobre isso, e preferimos dizer a inventar. Achou algo no jogo? Conta para a gente que a Nina investiga.</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link href="/enviar-descoberta/" className="btn btn-primary btn-sm" onClick={() => onNavigate?.()}>Enviar uma descoberta</Link>
              <BotaoGrupo placement="busca_sem_resultado" className="btn-sm">Perguntar no grupo</BotaoGrupo>
              <Link href="/gta-6/segredos/" className="btn btn-ghost btn-sm" onClick={() => onNavigate?.()}>Ver todos os segredos</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Diálogo global de busca. Abre pelo cabeçalho, pelo hero ou com a tecla "/". */
export function SearchDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => { setOpen(true); ref.current?.showModal(); };
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !el.isContentEditable) { e.preventDefault(); show(); }
    };
    window.addEventListener("gs:open-search", show); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("gs:open-search", show); window.removeEventListener("keydown", key); };
  }, []);
  const close = () => ref.current?.close();
  return (
    <dialog ref={ref} aria-label="Busca" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === ref.current) close(); }}
      className="m-0 w-full max-w-none h-dvh max-h-none sm:mx-auto sm:mt-[8vh] sm:h-auto sm:max-h-[80vh] sm:max-w-2xl sm:rounded-2xl bg-ink-900 border-ink-600 sm:border p-0 overflow-y-auto">
      <div className="p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="label text-pink">Buscar em GTA 6</p>
          <button type="button" onClick={close} className="size-11 -mr-2 inline-flex items-center justify-center rounded-full text-fg-muted hover:text-fg" aria-label="Fechar busca"><Icon name="close" size={22} /></button>
        </div>
        {open && <SearchPanel autoFocus onNavigate={close} />}
      </div>
    </dialog>
  );
}

export const openSearch = () => window.dispatchEvent(new Event("gs:open-search"));

export function SearchTrigger({ variant }: { variant: "icon" | "hero" }) {
  if (variant === "icon") {
    return <button type="button" onClick={openSearch} className="size-11 inline-flex items-center justify-center rounded-full text-fg hover:text-pink" aria-label="Abrir busca"><Icon name="search" size={23} /></button>;
  }
  return (
    <button type="button" onClick={openSearch} className="field !min-h-14 flex items-center gap-3 text-left text-fg-subtle text-lg hover:border-cyan cursor-text">
      <Icon name="search" size={22} /><span className="grow">O que você quer descobrir?</span>
      <kbd className="hidden sm:inline-block text-xs border border-ink-500 rounded px-1.5 py-0.5">/</kbd>
    </button>
  );
}
