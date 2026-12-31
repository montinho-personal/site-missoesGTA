"use client";
import Link from "next/link";
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "../Icon";
import { EmptyState, SpoilerBadge, StatusBadge } from "../ui";
import { RevealButton, SpoilerToggle } from "../client";
import { track } from "@/lib/analytics";
import { capitulo, garagem } from "@/lib/store";
import { limparTermo } from "@/lib/cofres";
import { fmtDinheiro } from "@/lib/dinheiro";
import { linkDoComparador, objetivoDoVeiculo } from "@/lib/veiculos";
import {
  aparicaoNome, buscarVeiculos, linkDaMeta, corNome, estiloNome, filtrar, fmtFaixa, identificar, indiceDeVeiculos, jaAchou, opcoes, planejarCacada, progressoDaColecao,
  RASTREADORES, raridadeInfo, rotuloDoRastreador, situacaoNome, temPista, tipoNome,
  type Filtro, type ObjetivoDaCacada, type Pistas, type Situacao, type Valor, type Veiculo,
} from "@/lib/veiculos";

const TOOL = "veiculos";
const sub = (name: string) => (cb: () => void) => {
  window.addEventListener(name, cb); window.addEventListener("storage", cb);
  return () => { window.removeEventListener(name, cb); window.removeEventListener("storage", cb); };
};
const lerLocal = (k: string, vazio: string) => () => { try { return localStorage.getItem(k) ?? vazio; } catch { return vazio; } };

/** A coleção do jogador: registro manual, guardado só neste aparelho. */
export function useGaragem(): Record<string, Situacao> {
  const raw = useSyncExternalStore(sub("gs:garagem"), lerLocal("gs:garagem", "{}"), () => "{}");
  return useMemo(() => garagem.ler(raw), [raw]);
}
function useCapitulo(): number {
  const raw = useSyncExternalStore(sub("gs:capitulo"), lerLocal("gs:capitulo", "0"), () => "0");
  return Number(raw) || 0;
}
const semAssinatura = () => () => {};
function useParametros() {
  const raw = useSyncExternalStore(semAssinatura, () => window.location.search, () => "");
  return useMemo(() => { const p = new URLSearchParams(raw); return { q: (p.get("q") ?? "").slice(0, 80), regiao: p.get("regiao") ?? "", modo: p.get("modo") ?? "" }; }, [raw]);
}

const valorTexto = (x: Valor) => `${fmtFaixa(x, fmtDinheiro)}${x.para ? ` (${x.para})` : ""}`;
/** Botões da coleção. Usados no radar e na ficha do veículo: o registro é o mesmo. */
export function BotoesDaColecao({ id, nome, origem }: { id: string; nome: string; origem: string }) {
  const s = useGaragem()[id];
  const marcar = (nova: Situacao | null) => {
    const ficou = garagem.set(id, nova);
    if (ficou === "quero") track("vehicle_added_to_wishlist", { tool: TOOL, vehicle_id: id, placement: origem });
    else if (ficou) track("vehicle_marked_found", { tool: TOOL, vehicle_id: id, placement: origem, status: ficou });
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!jaAchou(s) && <button type="button" className="chip" aria-pressed={s === "quero"} onClick={() => marcar("quero")} aria-label={`Quero encontrar: ${nome}`}><Icon name="star" size={16} />{s === "quero" ? "Na lista de desejos" : "Quero encontrar"}</button>}
      <button type="button" className="abri-btn chip" aria-pressed={jaAchou(s)} onClick={() => marcar(jaAchou(s) ? null : "encontrado")} aria-label={`Marcar como encontrado: ${nome}`}><Icon name="check" size={16} />{jaAchou(s) ? "Já encontrei" : "Encontrei"}</button>
      {jaAchou(s) && (
        <label className="inline-flex items-center gap-2 text-sm text-fg-muted">
          <span>E o que foi feito dele?</span>
          <select className="field !min-h-10 !py-1 !w-auto" value={s} onChange={(e) => marcar(e.target.value as Situacao)}>
            {(["encontrado", "guardado", "vendido", "perdido"] as Situacao[]).map((x) => <option key={x} value={x}>{situacaoNome[x]}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}

/** O que a ficha registra do veículo, linha a linha. O que a ficha não diz aparece como "a ficha não diz". */
export function DadosDoVeiculo({ v, semLembra }: { v: Veiculo; semLembra?: boolean }) {
  const linha = (rotulo: string, valor: React.ReactNode) => <div className="flex gap-2"><dt className="label text-fg-subtle shrink-0 w-24 pt-0.5">{rotulo}</dt><dd className="min-w-0">{valor}</dd></div>;
  const naoDiz = <span className="text-fg-subtle">a ficha não diz</span>;
  return (
    <dl className="flex flex-col gap-1.5 text-[0.95rem]">
      {v.lembra && !semLembra && linha("Lembra", <>{v.lembra} <span className="text-fg-subtle">(comparação da fonte, não é licença oficial)</span></>)}
      {v.marcas.length > 0 && linha("Detalhes", v.marcas.join(", "))}
      {linha("Registro", v.registro ? <><strong className="text-gold">{valorTexto(v.registro)}</strong> <span className="text-fg-subtle">para ficar com ele. Valor relatado.</span></> : naoDiz)}
      {linha("Venda", v.venda ? <><strong className="text-gold">{valorTexto(v.venda)}</strong> <span className="text-fg-subtle">{v.venda.umaFonte ? "segundo uma fonte só. " : ""}Muda com o estado do carro.</span></> : naoDiz)}
      {(v.alarme !== null || v.rastreadores.length > 0) && linha("Segurança", [v.alarme === true ? "tem alarme" : v.alarme === false ? "sem alarme" : null, rotuloDoRastreador(v.rastreadores)].filter(Boolean).join(", "))}
      {v.requisitos && linha("Precisa de", v.requisitos)}
      {v.condicoes && linha("Quando", v.condicoes)}
      {v.perdivel === true && linha("Atenção", <span className="text-orange">dá para perder de vez. Veja a ficha antes de avançar na história.</span>)}
    </dl>
  );
}

// memo: digitar na busca não redesenha os cartões, só troca quem aparece, a ordem e a nota.
const Cartao = memo(function Cartao({ v, game, origem, nota, aviso, somavel, appBase, aoAbrir }: { v: Veiculo; game: string; origem: string; nota: string | null; aviso: string | null; somavel: boolean; appBase: string; aoAbrir: (id: string) => void }) {
  const r = raridadeInfo[v.raridade];
  const meta = linkDaMeta(game, v);
  return (
    <article className="card p-4 sm:p-5 h-full" data-spoiler={v.spoiler} data-veiculo={v.id}>
      <h2 className="text-xl sm:text-2xl font-extrabold leading-snug"><Link href={v.url} className="hover:text-pink" onClick={() => aoAbrir(v.id)}>{v.nome}</Link></h2>
      {/* O veículo primeiro, a missão depois (dono, 30/12/2026): nome do jogo, o carro real que ele lembra e onde encontrar. */}
      {v.lembra && <p className="mt-1.5 text-[0.97rem]" data-lembra><span className="label text-fg-subtle mr-2">Lembra</span><strong className="text-cyan">{v.lembra}</strong></p>}
      <p className="mt-1 text-[0.97rem]" data-onde-encontrar><span className="label text-fg-subtle mr-2">Onde encontrar</span><Link href={v.url} className="link" onClick={() => aoAbrir(v.id)}>{v.fichaTitulo}</Link></p>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-fg-subtle">
        <span className="inline-flex items-center gap-1"><Icon name="car" size={14} />{v.estilo ? estiloNome[v.estilo] : tipoNome[v.tipo]}</span>
        {v.cores.length > 0 && <span>{v.cores.map((c) => corNome[c]).join(" e ")}</span>}
        {v.regiaoNome && <span className="inline-flex items-center gap-1"><Icon name="pin" size={14} />{v.regiaoNome}</span>}
        {v.capitulo > 0 && <span>A partir do capítulo {v.capitulo}</span>}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <span className={`badge tone-${r.tom}`} title={r.porque}>{r.nome}</span>
        <StatusBadge status={v.selo} /><SpoilerBadge level={v.spoiler} />
        <span className="badge tone-gray">{aparicaoNome[v.aparicao]}</span>
        {v.rastreadores.map((id) => { const r = RASTREADORES.find((x) => x.id === id)!; return <span key={id} className={`badge tone-${r.tom}`} data-rastreador={id}>{r.nome}</span>; })}
      </div>
      {nota && <p className="mt-3 text-sm text-cyan">{nota}</p>}
      {aviso && <p className="mt-1.5 text-sm text-orange">{aviso}</p>}

      <div className="relative mt-3.5">
        <div className="spoiler-content flex flex-col gap-3">
          {v.onde && <p className="text-[0.95rem] text-fg-muted"><span className="label text-fg-subtle mr-2">Onde</span>{v.onde}{v.precisao && v.precisao !== "exato" ? <span className="text-fg-subtle"> (lugar {v.precisao === "perto" ? "aproximado" : "só pela região"})</span> : null}</p>}
          <DadosDoVeiculo v={v} semLembra />
        </div>
        <div className="spoiler-veil absolute inset-0 z-10 flex-col items-start justify-center gap-2">
          <p className="font-semibold">Este veículo entrega parte da história</p>
          <RevealButton />
        </div>
      </div>

      <div className="mt-4"><BotoesDaColecao id={v.id} nome={v.nome} origem={origem} /></div>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
        <Link href={v.url} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => aoAbrir(v.id)}>Como pegar, passo a passo e fontes<Icon name="arrow" size={15} /></Link>
        {meta && <Link href={meta} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => track("vehicle_goal_created", { tool: TOOL, vehicle_id: v.id, placement: origem, kind: "registro" })}><Icon name="cash" size={15} />Juntar para o registro</Link>}
        {somavel && <Link href={`/${game}/calculadora-de-dinheiro/?somar=${encodeURIComponent(v.ficha)}`} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => track("vehicle_goal_created", { tool: TOOL, vehicle_id: v.id, placement: origem, kind: "venda" })}><Icon name="cash" size={15} />Simular a venda na minha meta</Link>}
        {v.venda && <Link href={`/${game}/calculadora-de-venda-de-carros/?carro=${encodeURIComponent(v.id)}`} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => track("article_tool_cta_clicked", { tool: "venda", placement: `radar_${origem}`, context: v.id })}><Icon name="cash" size={15} />Quanto sobra se eu vender?</Link>}
        {v.regiao && <Link href={`/${game}/mapa/${v.regiao}/`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg" onClick={() => track("vehicle_related_clicked", { tool: TOOL, vehicle_id: v.id, region: v.regiao ?? "", placement: origem })}>O que mais tem em {v.regiaoNome}</Link>}
        <Link href={`/enviar-descoberta/?tipo=correcao&assunto=veiculo&ref=${v.ficha}`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg" onClick={() => track("vehicle_report_clicked", { tool: TOOL, vehicle_id: v.id, placement: origem })}>Não estava lá? Avise a gente</Link>
        {v.appRef && <a href={`${appBase}/app/s/${encodeURIComponent(v.appRef)}?utm_source=site&utm_medium=ferramenta&utm_campaign=carros_raros`} rel="noopener" className="py-1.5 text-violet underline underline-offset-4 hover:text-fg" onClick={() => track("cta_click", { cta_key: "ferramenta_veiculos_link_direto", placement: origem, context: v.id })}>Abrir no aplicativo</a>}
        {v.refComparador && <a href={linkDoComparador(appBase, [v.refComparador], objetivoDoVeiculo(v), "carros_raros")} rel="noopener" className="py-1.5 text-violet underline underline-offset-4 hover:text-fg" onClick={() => track("cta_click", { cta_key: "comparador_veiculo", placement: origem, context: v.id })}>Comparar com outros no aplicativo</a>}
      </p>
    </article>
  );
});

const indices = new WeakMap<Veiculo[], ReturnType<typeof indiceDeVeiculos>>();
function indiceDe(vs: Veiculo[]) { let i = indices.get(vs); if (!i) { i = indiceDeVeiculos(vs); indices.set(vs, i); } return i; }

type Modo = "procurar" | "identificar" | "cacada" | "colecao";
const MODOS: { id: Modo; nome: string; icone: string }[] = [
  { id: "procurar", nome: "Procurar", icone: "search" }, { id: "identificar", nome: "Que carro é esse?", icone: "eye" },
  { id: "cacada", nome: "Modo Caçada", icone: "target" }, { id: "colecao", nome: "Minha coleção", icone: "star" },
];
const OBJETIVOS: { id: ObjetivoDaCacada; nome: string }[] = [
  { id: "raros", nome: "Os mais raros" }, { id: "vender", nome: "Para vender" }, { id: "colecao", nome: "Completar a coleção" }, { id: "disponiveis", nome: "Os mais garantidos" },
];
type Linha = { id: string; nota: string | null; aviso: string | null };

export function Chips<K extends string>({ legenda, itens, valor, aoEscolher, dica }: { legenda: string; itens: { value: K; label: string; n?: number }[]; valor: K | undefined; aoEscolher: (k: K | undefined) => void; dica?: string }) {
  if (itens.length < 2) return null;
  return (
    <fieldset><legend className="label text-fg-subtle mb-2">{legenda}</legend>
      <div className="flex flex-wrap gap-2">{itens.map((f) => <button key={f.value} type="button" className="chip" aria-pressed={valor === f.value} onClick={() => aoEscolher(valor === f.value ? undefined : f.value)}>{f.label}{f.n !== undefined && <span className="opacity-60 text-xs">{f.n}</span>}</button>)}</div>
      {dica && <p className="field-hint">{dica}</p>}
    </fieldset>
  );
}

/**
 * O radar. Todos os veículos saem no HTML do servidor (bom para quem chega pelo Google e para quem está sem JavaScript);
 * os modos só escondem, reordenam e explicam. Nenhuma combinação de filtro vira endereço para indexar.
 * `fixo` prende um recorte (página de grupo ou de região).
 */
export function RadarDeVeiculos({ veiculos, game, exemplos, appBase, somaveis, fixo }: { veiculos: Veiculo[]; game: string; exemplos: string[]; appBase: string; somaveis: string[]; fixo?: { regiao?: string } }) {
  const param = useParametros();
  const [modoEscolhido, setModo] = useState<Modo | null>(null);
  const modo: Modo = modoEscolhido ?? (MODOS.find((m) => m.id === param.modo)?.id ?? "procurar");
  const [digitado, setDigitado] = useState<string | null>(null);
  const query = digitado ?? param.q;
  const [busca, setBusca] = useState("");
  const [filtroEscolhido, setFiltro] = useState<Filtro | null>(null);
  const filtro: Filtro = useMemo(() => filtroEscolhido ?? (param.regiao && !fixo?.regiao && veiculos.some((v) => v.regiao === param.regiao) ? { regiao: param.regiao } : {}), [filtroEscolhido, param.regiao, fixo?.regiao, veiculos]);
  const [aberto, setAberto] = useState(false);
  const [pistas, setPistas] = useState<Pistas>({});
  const [cacada, setCacada] = useState<{ regiao?: string; objetivo: ObjetivoDaCacada; soNaoAchados: boolean }>({ objetivo: "raros", soNaoAchados: true });
  const [verFora, setVerFora] = useState(false);
  const [situacao, setSituacao] = useState<Situacao | undefined>(undefined);
  const g = useGaragem();
  // Comparador do app: os da lista de desejos primeiro, depois os encontrados e guardados (vendido e perdido ficam fora), até quatro, só os que o app tem.
  const paraComparar = useMemo(() => [...veiculos.filter((v) => g[v.id] === "quero"), ...veiculos.filter((v) => g[v.id] === "encontrado" || g[v.id] === "guardado")].map((v) => v.refComparador).filter((x): x is string => Boolean(x)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 4), [veiculos, g]);
  const cap = useCapitulo();
  const id = useId();
  const medido = useRef("");
  const o = useMemo(() => opcoes(veiculos), [veiculos]);
  const origem = fixo ? "ferramenta_recorte" : "ferramenta";

  const achados = useMemo(() => (busca ? buscarVeiculos(indiceDe(veiculos), busca) : null), [veiculos, busca]);
  useEffect(() => { const t = setTimeout(() => setBusca(query.trim().length >= 2 ? query : ""), 120); return () => clearTimeout(t); }, [query]);

  // Medição: só quando a pessoa parou de digitar, uma vez por termo, e o termo passa pela limpeza (sem e-mail nem número longo).
  useEffect(() => {
    const termo = limparTermo(busca);
    if (termo.length < 3 || medido.current === termo || achados === null) return;
    const t = setTimeout(() => { medido.current = termo; track(achados.length ? "vehicle_search" : "vehicle_search_no_results", { tool: TOOL, search_term: termo, results: achados.length }); }, 900);
    return () => clearTimeout(t);
  }, [busca, achados]);

  const trocarModo = (m: Modo) => {
    setModo(m);
    if (m === "colecao") track("vehicle_collection_viewed", { tool: TOOL, found: Object.values(g).filter(jaAchou).length });
    if (m === "identificar") track("vehicle_identification_started", { tool: TOOL });
    if (m === "cacada") track("vehicle_hunt_started", { tool: TOOL, goal: cacada.objetivo });
    const p = new URLSearchParams(window.location.search); if (m === "procurar") p.delete("modo"); else p.set("modo", m);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${p.size ? `?${p}` : ""}`);
  };
  const filtrarPor = (patch: Filtro, nome: string) => { setFiltro({ ...filtro, ...patch }); track("vehicle_filter_used", { tool: TOOL, filter: nome, value: String(Object.values(patch)[0] ?? "") }); };
  const darPista = (patch: Pistas) => {
    const nova = { ...pistas, ...patch }; setPistas(nova);
    if (temPista(nova)) track("vehicle_identification_completed", { tool: TOOL, clues: Object.values(nova).filter(Boolean).length, results: identificar(veiculos, nova).length });
  };

  // Cada modo devolve as linhas visíveis, na ordem, com a nota que explica por que o veículo está ali.
  const plano = useMemo(() => planejarCacada(veiculos, { regiao: fixo?.regiao ?? cacada.regiao, capitulo: cap, objetivo: cacada.objetivo, soNaoAchados: cacada.soNaoAchados, garagem: g }), [veiculos, fixo?.regiao, cacada, cap, g]);
  const linhas: Linha[] = useMemo(() => {
    if (modo === "identificar") return identificar(veiculos, pistas).map((c) => ({ id: c.veiculo.id, nota: c.bateu.length ? `Bate com: ${c.bateu.join(", ")}.` : null, aviso: c.naoSabe.length ? `A ficha não diz ${c.naoSabe.join(" nem ")}: pode ser ele, confira na ficha.` : null }));
    if (modo === "cacada") return plano.sugestoes.map((s) => ({ id: s.veiculo.id, nota: s.motivo, aviso: s.aviso }));
    if (modo === "colecao") return veiculos.filter((v) => (situacao ? g[v.id] === situacao : g[v.id])).map((v) => ({ id: v.id, nota: situacaoNome[g[v.id]], aviso: null }));
    const base = achados === null ? veiculos.map((v) => ({ id: v.id, casou: [] as string[] })) : achados;
    const passam = new Set(filtrar(veiculos, filtro).filter((v) => cap === 0 || v.capitulo <= cap).map((v) => v.id));
    return base.filter((x) => passam.has(x.id)).map((x) => ({ id: x.id, nota: x.casou.length ? `Casou com: ${x.casou.join(", ")}.` : null, aviso: null }));
  }, [modo, veiculos, pistas, plano, situacao, g, achados, filtro, cap]);
  const mostrar = new Map(linhas.map((l, i) => [l.id, { ...l, i }]));

  const momento = useRef({ busca, mostrar, modo });
  useEffect(() => { momento.current = { busca, mostrar, modo }; });
  const aoAbrir = useCallback((idV: string) => {
    const m = momento.current;
    track("vehicle_card_clicked", { tool: TOOL, vehicle_id: idV, position: (m.mostrar.get(idV)?.i ?? 0) + 1, mode: m.modo, searched: Boolean(m.busca) });
  }, []);

  const prog = progressoDaColecao(veiculos, g);
  const ativos = Object.values(filtro).filter(Boolean).length + (cap > 0 ? 1 : 0);
  const limpar = () => { setFiltro({}); capitulo.set(0); };
  const capitulos = [...new Set(veiculos.map((v) => v.capitulo).filter((c) => c > 0))].sort((a, b) => a - b);
  const regioes = o.regioes.map((r) => ({ value: r.slug, label: r.nome, n: r.total }));
  const chipsDeCapitulo = capitulos.length > 1 && (
    <fieldset><legend className="label text-fg-subtle mb-2">Em que capítulo você está?</legend>
      <div className="flex flex-wrap gap-2">{capitulos.map((c) => <button key={c} type="button" className="chip" aria-pressed={cap === c} onClick={() => { capitulo.set(cap === c ? 0 : c); track("vehicle_filter_used", { tool: TOOL, filter: "capitulo", value: String(c) }); }}>Capítulo {c}</button>)}</div>
      <p className="field-hint">Esconde o que só abre depois. Veículo sem capítulo registrado continua aparecendo.</p>
    </fieldset>
  );

  return (
    <div>
      <div role="tablist" aria-label="O que você quer fazer" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {MODOS.map((m) => <button key={m.id} type="button" role="tab" id={`${id}-aba-${m.id}`} aria-selected={modo === m.id} aria-controls={`${id}-painel`} className="chip shrink-0" onClick={() => trocarModo(m.id)}><Icon name={m.icone} size={16} />{m.nome}{m.id === "colecao" && prog.achados > 0 && <span className="opacity-70 text-xs">{prog.achados}</span>}</button>)}
      </div>

      <div id={`${id}-painel`} role="tabpanel" aria-labelledby={`${id}-aba-${modo}`} className="mt-4">
        {modo === "procurar" && (
          <>
            <form role="search" action={`/${game}/carros-raros/`} onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }} className="relative">
              <label htmlFor={`${id}-q`} className="sr-only">Buscar veículo por nome, fabricante, cor ou descrição</label>
              <Icon name="search" size={22} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none" />
              <input id={`${id}-q`} name="q" type="search" value={query} onChange={(e) => setDigitado(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" aria-controls={`${id}-lista`}
                placeholder="Ex.: infernus, supercarro roxo, parecido com Porsche…" className="field !pl-12 !min-h-14 text-lg" />
            </form>
            {!busca && <div className="mt-3 flex flex-wrap items-center gap-2"><span className="label text-fg-subtle mr-1">Tente</span>{exemplos.map((ex) => <button key={ex} type="button" className="chip" onClick={() => setDigitado(ex)}>{ex}</button>)}</div>}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button type="button" className="chip" aria-expanded={aberto} aria-controls={`${id}-filtros`} onClick={() => setAberto(!aberto)}><Icon name="grid" size={16} />Filtros{ativos > 0 && <span className="rounded-full bg-pink-strong text-white text-xs font-bold px-1.5">{ativos}</span>}</button>
              <SpoilerToggle compact />
            </div>
            <div id={`${id}-filtros`} hidden={!aberto} className="card p-4 sm:p-5 mt-3 flex flex-col gap-4">
              {!fixo?.regiao && <Chips legenda="Em que parte do mapa você está?" itens={regioes} valor={filtro.regiao} aoEscolher={(k) => filtrarPor({ regiao: k }, "regiao")} dica="Você escolhe a região do jogo. O site não pede nem usa a sua localização de verdade." />}
              <Chips legenda="Tipo" itens={o.tipos.map(([k, n]) => ({ value: k, label: tipoNome[k], n }))} valor={filtro.tipo} aoEscolher={(k) => filtrarPor({ tipo: k }, "tipo")} />
              <Chips legenda="Estilo" itens={o.estilos.map(([k, n]) => ({ value: k, label: estiloNome[k], n }))} valor={filtro.estilo} aoEscolher={(k) => filtrarPor({ estilo: k }, "estilo")} dica="Só entra aqui o veículo em que a ficha diz o estilo." />
              <Chips legenda="Cor" itens={o.cores.map(([k, n]) => ({ value: k, label: corNome[k], n }))} valor={filtro.cor} aoEscolher={(k) => filtrarPor({ cor: k }, "cor")} />
              <Chips legenda="Raridade (classificação do site)" itens={o.raridades.map(([k, n]) => ({ value: k, label: raridadeInfo[k].nome, n }))} valor={filtro.raridade} aoEscolher={(k) => filtrarPor({ raridade: k }, "raridade")} />
              <Chips legenda="Fabricante" itens={o.fabricantes.map(([k, n]) => ({ value: k, label: k, n }))} valor={filtro.fabricante} aoEscolher={(k) => filtrarPor({ fabricante: k }, "fabricante")} />
              <Chips legenda="Rastreador" itens={o.rastreadores.map(([k, n]) => ({ value: k, label: RASTREADORES.find((r) => r.id === k)!.nome, n }))} valor={filtro.rastreador} aoEscolher={(k) => filtrarPor({ rastreador: k }, "rastreador")} dica="Só entra o veículo em que a ficha diz. Quando as fontes discordam, ele aparece nos dois tipos." />
              <fieldset><legend className="label text-fg-subtle mb-2">Dinheiro</legend>
                <button type="button" className="chip" aria-pressed={Boolean(filtro.comVenda)} onClick={() => filtrarPor({ comVenda: filtro.comVenda ? undefined : true }, "com_venda")}><Icon name="cash" size={16} />Só com valor de venda relatado</button>
              </fieldset>
              {chipsDeCapitulo}
              {ativos > 0 && <button type="button" className="link self-start py-1" onClick={limpar}>Limpar filtros</button>}
            </div>
          </>
        )}

        {modo === "identificar" && (
          <div className="card p-4 sm:p-5 flex flex-col gap-4">
            <p className="text-fg-muted">Viu uma máquina diferente e não sabe o nome? Marque o que você reparou. A lista vai fechando. Só sai da lista o que a ficha contradiz: onde a ficha não diz nada, o veículo continua como candidato.</p>
            <Chips legenda="O que era?" itens={o.tipos.map(([k]) => ({ value: k, label: tipoNome[k] }))} valor={pistas.tipo} aoEscolher={(k) => darPista({ tipo: k })} />
            <Chips legenda="Que jeito tinha?" itens={o.estilos.map(([k]) => ({ value: k, label: estiloNome[k] }))} valor={pistas.estilo} aoEscolher={(k) => darPista({ estilo: k })} />
            <Chips legenda="Que cor?" itens={o.cores.map(([k]) => ({ value: k, label: corNome[k] }))} valor={pistas.cor} aoEscolher={(k) => darPista({ cor: k })} />
            {!fixo?.regiao && <Chips legenda="Em que parte do mapa você viu?" itens={regioes.map((r) => ({ value: r.value, label: r.label }))} valor={pistas.regiao} aoEscolher={(k) => darPista({ regiao: k })} />}
            {temPista(pistas) && <button type="button" className="link self-start py-1" onClick={() => setPistas({})}>Começar de novo</button>}
            <p className="text-sm text-fg-subtle">Aqui não tem inteligência artificial nem envio de foto: a conta é só com o que você marca e com o que as fichas registram.</p>
          </div>
        )}

        {modo === "cacada" && (
          <div className="card p-4 sm:p-5 flex flex-col gap-4">
            <p className="text-fg-muted">Diga onde você está e o que quer. O radar monta a lista da sessão e explica por que cada veículo entrou. Não traçamos rota nem medimos distância: isso o arquivo não tem.</p>
            {!fixo?.regiao && <Chips legenda="Em que parte do mapa você está?" itens={regioes} valor={cacada.regiao} aoEscolher={(k) => setCacada({ ...cacada, regiao: k })} dica="Região do jogo, escolhida por você. Nada de localização de verdade." />}
            <fieldset><legend className="label text-fg-subtle mb-2">Qual é a ideia de hoje?</legend>
              <div className="flex flex-wrap gap-2">{OBJETIVOS.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={cacada.objetivo === x.id} onClick={() => { setCacada({ ...cacada, objetivo: x.id }); track("vehicle_hunt_started", { tool: TOOL, goal: x.id }); }}>{x.nome}</button>)}</div>
            </fieldset>
            {chipsDeCapitulo}
            <label className="inline-flex items-center gap-2.5"><input type="checkbox" className="size-5 accent-pink" checked={cacada.soNaoAchados} onChange={(e) => setCacada({ ...cacada, soNaoAchados: e.target.checked })} />Só os que eu ainda não encontrei</label>
            {plano.fora.length > 0 && (
              <div>
                <button type="button" className="link py-1" aria-expanded={verFora} onClick={() => setVerFora(!verFora)}>{verFora ? "Esconder" : "Ver"} os {plano.fora.length} que ficaram de fora, e por quê</button>
                {verFora && <ul className="mt-2 flex flex-col gap-1 text-sm text-fg-muted list-disc pl-5">{plano.fora.map((f) => <li key={f.veiculo.id}><strong className="text-fg">{f.veiculo.nome}:</strong> {f.porque}</li>)}</ul>}
              </div>
            )}
          </div>
        )}

        {modo === "colecao" && (
          <div className="card p-4 sm:p-5 flex flex-col gap-4">
            <div>
              <p className="text-[0.97rem]"><strong className="text-ok">Você encontrou {prog.achados} de {prog.total}</strong> veículos do radar{prog.quero > 0 ? `, e tem ${prog.quero} na lista de desejos` : ""}.</p>
              <div className="mt-2 h-2 rounded-full bg-ink-600 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={prog.total} aria-valuenow={prog.achados} aria-label="Veículos encontrados"><div className="h-full rounded-full bg-ok" style={{ width: `${Math.round((prog.achados / Math.max(1, prog.total)) * 100)}%` }} /></div>
            </div>
            {prog.achados > 0 && <p className="text-sm text-fg-muted">Por tipo: {prog.porTipo.map((t) => `${t.nome} ${t.achados}/${t.total}`).join(" · ")}.</p>}
            <Chips legenda="Mostrar" itens={(Object.keys(situacaoNome) as Situacao[]).map((s) => ({ value: s, label: situacaoNome[s], n: Object.values(g).filter((x) => x === s).length }))} valor={situacao} aoEscolher={setSituacao} />
            {paraComparar.length >= 2 && <p className="text-[0.95rem]"><a className="link" rel="noopener" href={linkDoComparador(appBase, paraComparar, "colecionar", "carros_raros_colecao")} onClick={() => track("cta_click", { cta_key: "comparador_colecao", placement: origem, context: String(paraComparar.length) })}>Em dúvida entre eles? Compare {paraComparar.length === 2 ? "os dois" : `${paraComparar.length} deles`} lado a lado no aplicativo</a><span className="block text-sm text-fg-subtle">Entram até quatro da sua lista e da coleção. O aplicativo é pago.</span></p>}
            <p className="text-sm text-fg-subtle">A coleção é marcada à mão e fica só neste aparelho. O site não lê o seu jogo, não pede a sua conta da Rockstar e não mexe no seu save.</p>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-fg-subtle" aria-live="polite">{modo === "identificar" && temPista(pistas) ? `${linhas.filter((l) => !l.aviso).length} batem com tudo o que você marcou. Em outros ${linhas.filter((l) => l.aviso).length}, a ficha não diz algum detalhe: ficam no fim da lista.` : `${linhas.length} de ${veiculos.length} veículos`}</p>

      <ul id={`${id}-lista`} className="mt-3 grid gap-4 lg:grid-cols-2">
        {veiculos.map((v) => { const m = mostrar.get(v.id); return (
          <li key={v.id} hidden={!m} style={{ order: m?.i ?? 9999 }}>
            <Cartao v={v} game={game} origem={origem} nota={m?.nota ?? null} aviso={m?.aviso ?? null} somavel={Boolean(v.venda) && somaveis.includes(v.ficha)} appBase={appBase} aoAbrir={aoAbrir} />
          </li>
        ); })}
      </ul>

      {linhas.length === 0 && (
        <div className="mt-4">
          {modo === "colecao" ? (
            <EmptyState title="Sua garagem ainda está vazia.">
              <p>Toque em <strong>Quero encontrar</strong> ou em <strong>Encontrei</strong> em qualquer veículo e ele aparece aqui.</p>
              <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => trocarModo("procurar")}>Ver os veículos do radar</button></p>
            </EmptyState>
          ) : modo === "procurar" && achados !== null && achados.length === 0 ? (
            <EmptyState title="Essa nave ainda não apareceu no nosso radar.">
              <p>Tente o nome do modelo, a cor ou o jeito do carro. Se você achou uma máquina que não está aqui, <Link className="link" href="/enviar-descoberta/?assunto=veiculo" onClick={() => track("vehicle_report_clicked", { tool: TOOL, placement: "sem_resultado" })}>manda esse achado pra gente</Link>. Inventar carro, a gente não inventa.</p>
              <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setDigitado("")}>Ver todos os veículos</button></p>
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
