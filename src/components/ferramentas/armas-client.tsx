"use client";
import Link from "next/link";
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "../Icon";
import { EmptyState, SpoilerBadge, StatusBadge } from "../ui";
import { RevealButton, SpoilerToggle } from "../client";
import { Chips } from "./veiculos-client";
import { lerLocal, sub, useCapitulo } from "./grana-client";
import { track } from "@/lib/analytics";
import { arsenal as arsenalStore, capitulo } from "@/lib/store";
import { limparTermo } from "@/lib/cofres";
import { PROGRESSO_VAZIO, situacaoInfo } from "@/lib/disponibilidade";
import {
  buscarArmas, estadoDaArmaNome, filtrarArsenal, indiceDoArsenal, itemInfo, lerArsenal, opcoesDoArsenal, ordenarArsenal, situacaoDaArma, somarArsenal, tipoDeArmaInfo,
  type Arma, type Arsenal, type EstadoDaArma, type FiltroDeArma,
} from "@/lib/armas";

const TOOL = "armas";

/** O arsenal do jogador: registro manual, guardado só neste aparelho. */
export function useArsenal(): Arsenal {
  const raw = useSyncExternalStore(sub("gs:arsenal"), lerLocal("gs:arsenal", "{}"), () => "{}");
  return useMemo(() => lerArsenal(raw), [raw]);
}

const FRASES = ["Mais uma no arsenal.", "Leonida escondeu. Você achou.", "Arsenal crescendo.", "Essa não escapou."];

/** Os botões do arsenal. Usados na ferramenta e no quadro da ficha: o registro é o mesmo. Nada aqui mexe no dinheiro. */
export function BotoesDaArma({ a, origem, aoMudar }: { a: Pick<Arma, "id" | "titulo">; origem: string; aoMudar?: (id: string) => void }) {
  const s = useArsenal();
  const estado = s[a.id] ?? null;
  const [aviso, setAviso] = useState("");
  const marcar = (novo: EstadoDaArma | null) => {
    if (estado === "peguei" && novo !== "peguei") track("weapon_collection_undone", { tool: TOOL, entry_id: a.id, placement: origem });
    arsenalStore.set(a.id, novo);
    if (novo === "quero") track("weapon_wishlisted", { tool: TOOL, entry_id: a.id, placement: origem });
    if (novo === "peguei") { track("weapon_collected", { tool: TOOL, entry_id: a.id, placement: origem }); setAviso(FRASES[a.id.length % FRASES.length]); } else setAviso("");
    aoMudar?.(a.id);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {estado !== "peguei" && <button type="button" className="chip" aria-pressed={estado === "quero"} onClick={() => marcar(estado === "quero" ? null : "quero")} aria-label={`Quero pegar: ${a.titulo}`}><Icon name="star" size={16} />{estado === "quero" ? "Na minha lista" : "Quero pegar"}</button>}
        <button type="button" className="abri-btn chip" aria-pressed={estado === "peguei"} onClick={() => marcar(estado === "peguei" ? null : "peguei")} aria-label={`${estado === "peguei" ? "Desfazer" : "Peguei esta"}: ${a.titulo}`}><Icon name="check" size={16} />{estado === "peguei" ? "Já peguei" : "Peguei esta"}</button>
      </div>
      <p role="status" aria-live="polite" className={aviso ? "text-sm text-ok font-semibold" : "sr-only"}>{aviso}</p>
    </div>
  );
}

/** O que a ficha registra da arma, linha a linha. O que ela não diz aparece como "a ficha não diz". */
export function DadosDaArma({ a }: { a: Arma }) {
  const linha = (rotulo: string, valor: React.ReactNode) => <div className="flex gap-2"><dt className="label text-fg-subtle shrink-0 w-24 pt-0.5">{rotulo}</dt><dd className="min-w-0">{valor}</dd></div>;
  return (
    <dl className="flex flex-col gap-1.5 text-[0.95rem]">
      {linha("Tem lá", a.recompensa)}
      {a.onde && linha("Onde", <>{a.onde}{a.precisao && a.precisao !== "exato" ? <span className="text-fg-subtle"> (lugar {a.precisao === "perto" ? "aproximado" : "só pela região"})</span> : null}</>)}
      {(a.capitulo > 0 || a.requisitos) && linha("Precisa de", [a.capitulo > 0 ? (a.progresso ?? `A partir do capítulo ${a.capitulo}`) : null, a.requisitos].filter(Boolean).join(". "))}
      {a.personagem && linha("Com quem", a.personagem)}
      {a.condicoes && linha("Quando", a.condicoes)}
      {linha("Dá para perder?", a.perdivel === true ? <span className="text-orange">{a.perdivelTexto ?? "Sim, segundo a ficha."}</span> : a.perdivel === false ? "Não, segundo a ficha." : <span className="text-fg-subtle">a ficha não diz</span>)}
    </dl>
  );
}

const Cartao = memo(function Cartao({ a, game, origem, nota, cap, pegas, appBase, aoAbrir, aoMudar }: { a: Arma; game: string; origem: string; nota: string | null; cap: number; pegas: string[]; appBase: string; aoAbrir: (id: string) => void; aoMudar: (id: string) => void }) {
  const d = situacaoDaArma(a, { ...PROGRESSO_VAZIO, capitulo: cap }, pegas);
  const sit = situacaoInfo[d.situacao];
  return (
    <article className="card p-4 sm:p-5 h-full" data-spoiler={a.spoiler} data-arma={a.id}>
      <h2 className="text-xl sm:text-2xl font-extrabold leading-snug"><Link href={a.url} className="hover:text-pink" onClick={() => aoAbrir(a.id)}>{a.titulo}</Link></h2>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-fg-subtle">
        {a.regiaoNome && <span className="inline-flex items-center gap-1"><Icon name="pin" size={14} />{a.regiaoNome}</span>}
        <span>{a.capitulo > 0 ? `A partir do capítulo ${a.capitulo}` : "Capítulo não registrado"}</span>
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {a.tipos.map((t) => <span key={t} className="badge tone-cyan" title={tipoDeArmaInfo[t].porque}><Icon name="target" size={12} />{tipoDeArmaInfo[t].nome}</span>)}
        {a.unica && <span className="badge tone-gold" title="A ficha escreve que a arma é única.">Única</span>}
        {a.silenciada && <span className="badge tone-violet" title="A ficha fala em silenciador.">Com silenciador</span>}
        {a.dourada && <span className="badge tone-gold" title="A ficha fala em arma dourada.">Dourada</span>}
        {a.perdivel === true && <span className="badge tone-orange">Dá para perder</span>}
        <StatusBadge status={a.selo} /><SpoilerBadge level={a.spoiler} />
      </div>
      {cap > 0 && <p className={`mt-2.5 text-sm ${d.situacao === "bloqueada" || d.situacao === "talvez_perdida" ? "text-orange" : "text-fg-muted"}`}><Icon name={sit.icone} size={14} className="inline -mt-0.5 mr-1" /><strong>{sit.nome}</strong> no capítulo {cap}. {sit.porque}</p>}
      {nota && <p className="mt-2 text-sm text-cyan">{nota}</p>}
      {a.parteIncerta && <p className="mt-1.5 text-sm text-orange">Parte do que a ficha lista vem de uma fonte só. Pode não estar lá.</p>}
      {a.selo === "nao_verificado" && <p className="mt-1.5 text-sm text-orange">Tem relato, mas ainda não confirmamos.</p>}

      <div className="relative mt-3.5">
        <div className="spoiler-content flex flex-col gap-3">
          <DadosDaArma a={a} />
          {a.itens.length > 0 && <p className="text-sm text-fg-subtle">Vem junto, segundo a ficha: {a.itens.map((i) => itemInfo[i].toLowerCase()).join(", ")}.</p>}
        </div>
        <div className="spoiler-veil absolute inset-0 z-10 flex-col items-start justify-center gap-2">
          <p className="font-semibold">Esta ficha entrega parte da história</p>
          <RevealButton />
        </div>
      </div>

      <div className="mt-3"><BotoesDaArma a={a} origem={origem} aoMudar={aoMudar} /></div>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
        <Link href={a.url} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => aoAbrir(a.id)}>Como chegar, passo a passo e fontes<Icon name="arrow" size={15} /></Link>
        {a.temCodigo && <Link href={`${a.url}#codigos`} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => track("safe_tool_clicked", { tool: TOOL, entry_id: a.id, placement: origem })}><Icon name="lock" size={15} />Tem cofre: pegue o código</Link>}
        {a.temDinheiro && <Link href={`${a.url}#achado`} className="link inline-flex items-center gap-1.5 py-1.5"><Icon name="cash" size={15} />Tem dinheiro também</Link>}
        {a.veiculos.length > 0 && <Link href={`/${game}/carros-raros/?q=${encodeURIComponent(a.titulo)}`} className="link inline-flex items-center gap-1.5 py-1.5"><Icon name="car" size={15} />Tem veículo também</Link>}
        <Link href={`/enviar-descoberta/?tipo=correcao&assunto=armas&ref=${a.id}`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg" onClick={() => track("weapon_report_clicked", { tool: TOOL, entry_id: a.id, placement: origem })}>Não estava lá? Avise a gente</Link>
        {a.appRef && <a href={`${appBase}/app/s/${encodeURIComponent(a.appRef)}?utm_source=site&utm_medium=ferramenta&utm_campaign=armas_secretas`} rel="noopener" className="py-1.5 text-violet underline underline-offset-4 hover:text-fg" onClick={() => track("cta_click", { cta_key: "ferramenta_armas_link_direto", placement: origem, context: a.id })}>Abrir no aplicativo</a>}
      </p>
    </article>
  );
});

const indices = new WeakMap<Arma[], ReturnType<typeof indiceDoArsenal>>();
function indiceDe(as: Arma[], tags: Record<string, string[]>) { let i = indices.get(as); if (!i) { i = indiceDoArsenal(as, new Map(Object.entries(tags))); indices.set(as, i); } return i; }

type Modo = "procurar" | "arsenal";
const semAssinatura = () => () => {};
function useParametros() {
  const raw = useSyncExternalStore(semAssinatura, () => window.location.search, () => "");
  return useMemo(() => { const p = new URLSearchParams(raw); return { q: (p.get("q") ?? "").slice(0, 80), modo: p.get("modo") ?? "" }; }, [raw]);
}

/**
 * O Arsenal Escondido. Todas as armas saem no HTML do servidor (bom para quem chega pelo Google e para quem está sem JavaScript);
 * os modos só escondem, reordenam e explicam. Nenhuma combinação de filtro vira endereço para indexar.
 * `fixo` prende um recorte (região, tipo ou capítulo).
 */
export function ArsenalEscondido({ armas, tags, game, exemplos, appBase, fixo }: { armas: Arma[]; tags: Record<string, string[]>; game: string; exemplos: string[]; appBase: string; fixo?: { regiao?: string; tipo?: string; capitulo?: number } }) {
  const param = useParametros();
  const [modoEscolhido, setModo] = useState<Modo | null>(null);
  const modo: Modo = modoEscolhido ?? (param.modo === "arsenal" ? "arsenal" : "procurar");
  const [digitado, setDigitado] = useState<string | null>(null);
  const query = digitado ?? param.q;
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroDeArma>({});
  const [aberto, setAberto] = useState(false);
  // O que foi marcado agora fica na tela até trocar de aba: a pessoa ainda está mexendo nele (diretriz 21).
  const [mexidos, setMexidos] = useState<string[]>([]);
  const aoMudar = useCallback((idA: string) => setMexidos((p) => (p.includes(idA) ? p : [...p, idA])), []);
  const [estadoVisto, setEstadoVisto] = useState<EstadoDaArma | undefined>(undefined);
  const s = useArsenal();
  const pegas = useMemo(() => Object.entries(s).filter(([, e]) => e === "peguei").map(([k]) => k), [s]);
  const capSalvo = useCapitulo();
  const cap = fixo?.capitulo ? 0 : capSalvo;
  const id = useId();
  const medido = useRef("");
  const o = useMemo(() => opcoesDoArsenal(armas), [armas]);
  const origem = fixo ? "ferramenta_recorte" : "ferramenta";

  const daBusca = useMemo(() => (busca ? buscarArmas(indiceDe(armas, tags), busca) : null), [armas, tags, busca]);
  useEffect(() => { const t = setTimeout(() => setBusca(query.trim().length >= 2 ? query : ""), 120); return () => clearTimeout(t); }, [query]);
  useEffect(() => {
    const termo = limparTermo(busca);
    if (termo.length < 3 || medido.current === termo || daBusca === null) return;
    const t = setTimeout(() => { medido.current = termo; track(daBusca.length ? "weapon_search" : "weapon_search_no_results", { tool: TOOL, search_term: termo, results: daBusca.length }); }, 900);
    return () => clearTimeout(t);
  }, [busca, daBusca]);

  const trocarModo = (m: Modo) => {
    setModo(m); setMexidos([]);
    if (m === "arsenal") track("weapon_arsenal_viewed", { tool: TOOL, collected: pegas.length });
    const p = new URLSearchParams(window.location.search); if (m === "procurar") p.delete("modo"); else p.set("modo", m);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${p.size ? `?${p}` : ""}`);
  };
  const filtrarPor = (patch: FiltroDeArma, nome: string) => { setFiltro({ ...filtro, ...patch }); track("weapon_filter_used", { tool: TOOL, filter: nome, value: String(Object.values(patch)[0] ?? "") }); };

  const linhas = useMemo(() => {
    if (modo === "arsenal") return armas.filter((a) => (estadoVisto ? s[a.id] === estadoVisto : Boolean(s[a.id])) || mexidos.includes(a.id)).map((a) => ({ id: a.id, nota: s[a.id] ? estadoDaArmaNome[s[a.id]] : "Desmarcada agora. Sai da lista quando você trocar de aba." }));
    const passam = new Set(filtrarArsenal(armas, { ...filtro, capitulo: cap || undefined }).map((a) => a.id));
    if (daBusca !== null) return daBusca.filter((x) => passam.has(x.id)).map((x) => ({ id: x.id, nota: x.casou.length ? `Casou com: ${x.casou.join(", ")}.` : null }));
    return ordenarArsenal(armas.filter((a) => passam.has(a.id))).map((a) => ({ id: a.id, nota: null }));
  }, [modo, armas, s, estadoVisto, mexidos, daBusca, filtro, cap]);
  const mostrar = new Map(linhas.map((l, i) => [l.id, { ...l, i }]));

  const momento = useRef({ busca, mostrar, modo });
  useEffect(() => { momento.current = { busca, mostrar, modo }; });
  const aoAbrir = useCallback((idA: string) => {
    const m = momento.current;
    track("weapon_card_clicked", { tool: TOOL, entry_id: idA, position: (m.mostrar.get(idA)?.i ?? 0) + 1, mode: m.modo, searched: Boolean(m.busca) });
  }, []);

  const soma = somarArsenal(armas, s, cap);
  const ativos = Object.values(filtro).filter(Boolean).length + (cap > 0 ? 1 : 0);
  const capitulos = [...new Set(armas.map((a) => a.capitulo).filter((c) => c > 0))].sort((a, b) => a - b);

  return (
    <div>
      <div role="tablist" aria-label="O que você quer fazer" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {([["procurar", "Procurar", "search"], ["arsenal", "Meu arsenal", "check"]] as const).map(([m, nome, icone]) => <button key={m} type="button" role="tab" id={`${id}-aba-${m}`} aria-selected={modo === m} aria-controls={`${id}-painel`} className="chip shrink-0" onClick={() => trocarModo(m)}><Icon name={icone} size={16} />{nome}{m === "arsenal" && soma.pegas > 0 && <span className="opacity-70 text-xs">{soma.pegas}</span>}</button>)}
      </div>

      <div id={`${id}-painel`} role="tabpanel" aria-labelledby={`${id}-aba-${modo}`} className="mt-4">
        {modo === "procurar" && (
          <>
            <form role="search" action={`/${game}/armas-secretas/`} onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }} className="relative">
              <label htmlFor={`${id}-q`} className="sr-only">Buscar por arma, tipo, lugar ou região</label>
              <Icon name="search" size={22} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none" />
              <input id={`${id}-q`} name="q" type="search" value={query} onChange={(e) => setDigitado(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" aria-controls={`${id}-lista`}
                placeholder="Pistola, escopeta, silenciador, bunker…" className="field !pl-12 !min-h-14 text-lg" />
            </form>
            {!busca && <div className="mt-3 flex flex-wrap items-center gap-2"><span className="label text-fg-subtle mr-1">Tente</span>{exemplos.map((ex) => <button key={ex} type="button" className="chip" onClick={() => setDigitado(ex)}>{ex}</button>)}</div>}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button type="button" className="chip" aria-expanded={aberto} aria-controls={`${id}-filtros`} onClick={() => setAberto(!aberto)}><Icon name="grid" size={16} />Filtros{ativos > 0 && <span className="rounded-full bg-pink-strong text-white text-xs font-bold px-1.5">{ativos}</span>}</button>
              <SpoilerToggle compact />
            </div>
            <div id={`${id}-filtros`} hidden={!aberto} className="card p-4 sm:p-5 mt-3 flex flex-col gap-4">
              {!fixo?.regiao && <Chips legenda="Em que parte do mapa você está?" itens={o.regioes.map((r) => ({ value: r.slug, label: r.nome, n: r.total }))} valor={filtro.regiao} aoEscolher={(k) => filtrarPor({ regiao: k }, "regiao")} dica="Você escolhe a região do jogo. O site não pede nem usa a sua localização de verdade." />}
              {!fixo?.tipo && <Chips legenda="Tipo de arma (classificação do site)" itens={o.tipos.map(([k, n]) => ({ value: k, label: tipoDeArmaInfo[k].nome, n }))} valor={filtro.tipo} aoEscolher={(k) => filtrarPor({ tipo: k }, "tipo")} />}
              <fieldset><legend className="label text-fg-subtle mb-2">Só as que…</legend>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="chip" aria-pressed={Boolean(filtro.unica)} onClick={() => filtrarPor({ unica: filtro.unica ? undefined : true }, "unica")}>A ficha chama de única<span className="opacity-60 text-xs">{o.unicas}</span></button>
                  <button type="button" className="chip" aria-pressed={Boolean(filtro.silenciada)} onClick={() => filtrarPor({ silenciada: filtro.silenciada ? undefined : true }, "silenciada")}>Com silenciador<span className="opacity-60 text-xs">{o.silenciadas}</span></button>
                  {o.perdiveis > 0 && <button type="button" className="chip" aria-pressed={Boolean(filtro.perdivel)} onClick={() => filtrarPor({ perdivel: filtro.perdivel ? undefined : true }, "perdivel")}><Icon name="flag" size={16} />Dá para perder<span className="opacity-60 text-xs">{o.perdiveis}</span></button>}
                </div>
                <p className="field-hint">Onde a ficha não diz, a arma não entra no filtro: isso não quer dizer que ela não seja única ou que não tenha silenciador.</p>
              </fieldset>
              {!fixo?.capitulo && capitulos.length > 1 && (
                <fieldset><legend className="label text-fg-subtle mb-2">Em que capítulo você está?</legend>
                  <div className="flex flex-wrap gap-2">{capitulos.map((c) => <button key={c} type="button" className="chip" aria-pressed={cap === c} onClick={() => { capitulo.set(cap === c ? 0 : c); track("weapon_filter_used", { tool: TOOL, filter: "capitulo", value: String(c) }); }}>Capítulo {c}</button>)}</div>
                  <p className="field-hint">Esconde o que só abre depois. Arma sem capítulo registrado continua aparecendo, com aviso: a ficha não diz se há requisito.</p>
                </fieldset>
              )}
              {ativos > 0 && <button type="button" className="link self-start py-1" onClick={() => { setFiltro({}); capitulo.set(0); }}>Limpar filtros</button>}
            </div>
          </>
        )}

        {modo === "arsenal" && (
          <div className="card p-4 sm:p-5 flex flex-col gap-4">
            <div>
              <p className="text-[0.97rem]"><strong className="text-ok">Você pegou {soma.pegas} de {soma.total}</strong> lugares com arma do arquivo{fixo?.regiao ? " nesta região" : ""}{soma.quero > 0 ? `. Tem ${soma.quero} na lista para pegar` : ""}.</p>
              <div className="mt-2 h-2 rounded-full bg-ink-600 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={soma.total} aria-valuenow={soma.pegas} aria-label="Armas pegas"><div className="h-full rounded-full bg-ok" style={{ width: `${Math.round((soma.pegas / Math.max(1, soma.total)) * 100)}%` }} /></div>
              {soma.perdiveisFaltando > 0 && <p className="mt-2 text-orange">Faltam {soma.perdiveisFaltando} que dá para perder. Pegue antes de avançar na história.</p>}
              {soma.abremDepois > 0 && <p className="mt-1 text-sm text-fg-muted">{soma.abremDepois} {soma.abremDepois === 1 ? "abre" : "abrem"} só depois do seu capítulo.</p>}
            </div>
            <p className="text-sm text-fg-muted">Por tipo: {soma.porTipo.map((t) => `${tipoDeArmaInfo[t.tipo].plural} ${t.pegas}/${t.total}`).join(" · ")}.</p>
            <Chips legenda="Mostrar" itens={(Object.keys(estadoDaArmaNome) as EstadoDaArma[]).map((e) => ({ value: e, label: estadoDaArmaNome[e], n: armas.filter((a) => s[a.id] === e).length }))} valor={estadoVisto} aoEscolher={setEstadoVisto} />
            <p className="text-sm text-fg-subtle">Tudo aqui é marcado à mão e fica só neste aparelho. O site não lê o seu jogo nem o seu save. Cada lugar conta uma vez, mesmo quando tem mais de uma arma.</p>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-fg-subtle" aria-live="polite">{linhas.length} de {armas.length} lugares com arma</p>

      <ul id={`${id}-lista`} className="mt-3 grid gap-4 lg:grid-cols-2">
        {armas.map((a) => { const m = mostrar.get(a.id); return (
          <li key={a.id} hidden={!m} style={{ order: m ? m.i : 99999 }}>
            <Cartao a={a} game={game} origem={origem} nota={m?.nota ?? null} cap={cap} pegas={pegas} appBase={appBase} aoAbrir={aoAbrir} aoMudar={aoMudar} />
          </li>
        ); })}
      </ul>

      {linhas.length === 0 && (
        <div className="mt-4">
          {modo === "arsenal" ? (
            <EmptyState title="Seu arsenal ainda está vazio.">
              <p>Toque em <strong>Quero pegar</strong> ou <strong>Peguei esta</strong> em qualquer arma e ela aparece aqui.</p>
              <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => trocarModo("procurar")}>Ver as armas</button></p>
            </EmptyState>
          ) : daBusca !== null && daBusca.length === 0 ? (
            <EmptyState title="Essa arma ainda não cruzou nosso radar.">
              <p>Tente o tipo (pistola, escopeta), o lugar ou a região. Achou uma arma que não está aqui? <Link className="link" href="/enviar-descoberta/?assunto=armas" onClick={() => track("weapon_report_clicked", { tool: TOOL, placement: "sem_resultado" })}>Manda pra gente</Link>. Arma inventada, a gente não publica.</p>
              <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setDigitado("")}>Ver todas</button></p>
            </EmptyState>
          ) : (
            <EmptyState title="Nada com essa combinação">
              <p>Tire uma escolha e a lista volta. O que não está aqui é porque nenhuma ficha registra, não porque não existe no jogo.</p>
            </EmptyState>
          )}
        </div>
      )}
    </div>
  );
}
