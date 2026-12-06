"use client";
import Link from "next/link";
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "../Icon";
import { EmptyState, SpoilerBadge, StatusBadge } from "../ui";
import { RevealButton, SpoilerToggle } from "../client";
import { Chips } from "./veiculos-client";
import { Campo } from "./dinheiro-client";
import { track } from "@/lib/analytics";
import { capitulo, dinheiro, feitos, garimpo as garimpoStore, type EstadoDinheiro } from "@/lib/store";
import { limparTermo } from "@/lib/cofres";
import { fmtDinheiro, fmtPorcento, lerDinheiro } from "@/lib/dinheiro";
import {
  buscarAchados, estadoDe, estadoNome, filtrarAchados, idDoLancamento, impactoNaMeta, indiceDeAchados, jaVisitou, lancamentoDaColeta, opcoesDeAchado, ordenar, planejarCaca,
  progressoPorRegiao, riscoNome, somarGarimpo, tipoInfo,
  type Achado, type Estado, type FiltroDeAchado, type Garimpo, type ObjetivoDaCaca, type Ordem,
} from "@/lib/grana";

const TOOL = "grana";
export const sub = (...nomes: string[]) => (cb: () => void) => {
  for (const n of nomes) window.addEventListener(n, cb); window.addEventListener("storage", cb);
  return () => { for (const n of nomes) window.removeEventListener(n, cb); window.removeEventListener("storage", cb); };
};
export const lerLocal = (k: string, vazio: string) => () => { try { return localStorage.getItem(k) ?? vazio; } catch { return vazio; } };

/** O garimpo do jogador: registro manual, guardado só neste aparelho. */
export function useGarimpo(): Garimpo {
  const raw = useSyncExternalStore(sub("gs:garimpo"), lerLocal("gs:garimpo", "{}"), () => "{}");
  return useMemo(() => garimpoStore.ler(raw), [raw]);
}
/** O que já foi marcado nas outras ferramentas (calculadora de dinheiro e cofres abertos): mesmos ids, para não contar duas vezes. */
function useFeitosFora(): string[] {
  const raw = useSyncExternalStore(sub("gs:feitos", "gs:cofres"), () => feitos.fora().join("|"), () => "");
  return useMemo(() => (raw ? raw.split("|") : []), [raw]);
}
function useDinheiro(): EstadoDinheiro {
  const raw = useSyncExternalStore(sub("gs:dinheiro"), lerLocal("gs:dinheiro", ""), () => "");
  return useMemo(() => dinheiro.ler(raw || null), [raw]);
}
export function useCapitulo(): number {
  return Number(useSyncExternalStore(sub("gs:capitulo"), lerLocal("gs:capitulo", "0"), () => "0")) || 0;
}
const semAssinatura = () => () => {};
function useParametros() {
  const raw = useSyncExternalStore(semAssinatura, () => window.location.search, () => "");
  return useMemo(() => { const p = new URLSearchParams(raw); return { q: (p.get("q") ?? "").slice(0, 80), regiao: p.get("regiao") ?? "", modo: p.get("modo") ?? "" }; }, [raw]);
}

const FRASES = ["Mais um segredo na conta.", "Hoje o garimpo rendeu.", "Leonida escondeu. Você encontrou.", "O mapa perdeu mais um segredo."];
const ajustarSaldo = (atual: EstadoDinheiro, delta: number) => (atual.saldo.trim() === "" ? atual.saldo : String(Math.max(0, (lerDinheiro(atual.saldo) ?? 0) + delta)));

/** Quanto este achado adianta a meta que o jogador já tem na calculadora de dinheiro. Projeção: o saldo não muda. */
export function ImpactoNaMeta({ valor, dependeDeVenda }: { valor: number | null; dependeDeVenda: boolean }) {
  const e = useDinheiro();
  const r = impactoNaMeta(lerDinheiro(e.saldo), lerDinheiro(e.meta), valor);
  if (!r) return null;
  return <p className="text-sm text-cyan"><Icon name="target" size={14} className="inline -mt-0.5 mr-1" />Até {fmtPorcento(Math.round(r.fatiaDoQueFalta * 10) / 10)} do que falta para a sua meta{e.nomeDaMeta ? ` (${e.nomeDaMeta})` : ""}. {dependeDeVenda ? "Parte só conta depois de vender. " : ""}É projeção: o seu saldo só muda quando você registrar.</p>;
}

const tirarLancamentoDe = (id: string) => { const atual = dinheiro.get(); const m = atual.movs.find((x) => x.id === idDoLancamento(id)); if (m) dinheiro.set({ movs: atual.movs.filter((x) => x.id !== m.id), saldo: ajustarSaldo(atual, -m.valor) }); };
/** Desfaz o lançamento de uma recompensa, se houver. Usado também quando uma missão concluída é desmarcada. */
export const desfazerLancamento = tirarLancamentoDe;

/**
 * "Quanto veio de verdade?": o único jeito de uma recompensa entrar no saldo. Aparece depois da coleta (ou da missão concluída),
 * lança uma vez só com o id fixo `achado:<ficha>` e dá para desfazer. O mesmo quadro serve ao Faro de Grana e às missões.
 */
export function LancarRecebido({ a, origem }: { a: Pick<Achado, "id" | "valor" | "repete">; origem: string }) {
  const e = useDinheiro();
  const [recebido, setRecebido] = useState("");
  const [aviso, setAviso] = useState("");
  const lancado = e.movs.find((m) => m.id === idDoLancamento(a.id)) ?? null;
  const lancar = () => {
    const v = lerDinheiro(recebido); const atual = dinheiro.get();
    const mov = lancamentoDaColeta(a.id, v, atual.movs);
    if (!mov) return;
    dinheiro.set({ movs: [mov, ...atual.movs].slice(0, 200), saldo: ajustarSaldo(atual, mov.valor) });
    garimpoStore.set(a.id, "coletei", mov.valor); setRecebido(""); setAviso("Lançado no seu controle, uma vez só.");
    track("hidden_reward_income_registered", { tool: TOOL, entry_id: a.id, placement: origem });
  };
  return (
    <div className="rounded-xl border border-ink-600 bg-ink-900/60 p-3">
      {lancado ? (
        <p className="text-sm text-fg-muted">Você lançou <strong className="text-ok">{fmtDinheiro(lancado.valor)}</strong> no seu controle da <Link className="link" href="/gta-6/calculadora-de-dinheiro/?aba=controle">calculadora de dinheiro</Link>. <button type="button" className="underline underline-offset-4 hover:text-fg" onClick={() => { tirarLancamentoDe(a.id); garimpoStore.set(a.id, "coletei"); setAviso("Lançamento desfeito."); }}>Desfazer o lançamento</button></p>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <div className="grow min-w-[11rem]"><Campo label="Quanto veio de verdade? (opcional)" dica={a.valor ? `A ficha fala em até ${fmtDinheiro(a.valor)}.` : "Nenhuma fonte dá o valor: o seu número ajuda."} valor={recebido} onChange={setRecebido} placeholder="Ex.: 2.300" placement={origem} aoComecar={() => {}} /></div>
          <button type="button" className="btn btn-ghost btn-sm mb-6" disabled={!(lerDinheiro(recebido) ?? 0)} onClick={lancar}>Lançar no meu controle</button>
        </div>
      )}
      <p className="mt-1 text-xs text-fg-subtle">Marcar não mexe no seu saldo. Só entra na conta o valor que você lançar aqui, e uma vez só.{a.repete === true ? " A ficha diz que esta recompensa volta, mas não diz quando: desmarque quando ela voltar no seu jogo." : ""}</p>
      <p aria-live="polite" className={aviso ? "mt-1 text-sm text-ok font-semibold" : "sr-only"}>{aviso}</p>
    </div>
  );
}

/**
 * Os botões do garimpo. Usados na ferramenta e no quadro da ficha: o registro é o mesmo.
 * Achar o lugar e pegar a recompensa são coisas diferentes, e nenhuma delas mexe no saldo: só o "lançar" explícito, uma vez, com desfazer.
 */
export function BotoesDoAchado({ a, origem, aoMudar }: { a: Pick<Achado, "id" | "titulo" | "valor" | "repete">; origem: string; aoMudar?: (id: string, coletou: boolean) => void }) {
  const g = useGarimpo(), fora = useFeitosFora();
  const estado = estadoDe(a.id, g, fora);
  const [aviso, setAviso] = useState("");
  const marcar = (novo: Estado | null) => {
    if (estado === "coletei" && novo !== "coletei") { tirarLancamentoDe(a.id); feitos.tirar(a.id); track("hidden_reward_collection_undone", { tool: TOOL, entry_id: a.id, placement: origem }); }
    // Sem registro, uma coleta marcada nas outras ferramentas voltaria a valer: quem desfaz fica como "achei o lugar".
    garimpoStore.set(a.id, novo === null && estado === "coletei" ? "achei" : novo);
    if (novo === "quero") track("hidden_reward_favorited", { tool: TOOL, entry_id: a.id, placement: origem });
    else if (novo === "achei") track("hidden_reward_marked_found", { tool: TOOL, entry_id: a.id, placement: origem });
    else if (novo === "coletei") { track("hidden_reward_collected", { tool: TOOL, entry_id: a.id, placement: origem }); setAviso(FRASES[a.id.length % FRASES.length]); }
    if (novo !== "coletei") setAviso("");
    aoMudar?.(a.id, novo === "coletei");
  };
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {!jaVisitou(estado) && <button type="button" className="chip" aria-pressed={estado === "quero"} onClick={() => marcar(estado === "quero" ? null : "quero")} aria-label={`Quero visitar: ${a.titulo}`}><Icon name="star" size={16} />{estado === "quero" ? "Na minha lista" : "Quero visitar"}</button>}
        {estado !== "coletei" && <button type="button" className="chip" aria-pressed={estado === "achei"} onClick={() => marcar(estado === "achei" ? null : "achei")} aria-label={`Achei o lugar: ${a.titulo}`}><Icon name="pin" size={16} />{estado === "achei" ? "Lugar encontrado" : "Achei o lugar"}</button>}
        <button type="button" className="abri-btn chip" aria-pressed={estado === "coletei"} onClick={() => marcar(estado === "coletei" ? null : "coletei")} aria-label={`${estado === "coletei" ? "Desfazer a coleta" : "Peguei a recompensa"}: ${a.titulo}`}><Icon name="check" size={16} />{estado === "coletei" ? "Recompensa coletada" : "Peguei a recompensa"}</button>
        {!jaVisitou(estado) && <button type="button" className="chip" aria-pressed={estado === "travado"} onClick={() => marcar(estado === "travado" ? null : "travado")} aria-label={`Não consegui entrar: ${a.titulo}`}>{estado === "travado" ? "Marcado: não consegui entrar" : "Não consegui entrar"}</button>}
      </div>
      {estado === "coletei" && <LancarRecebido a={a} origem={origem} />}
      <p role="status" aria-live="polite" className={aviso ? "text-sm text-ok font-semibold" : "sr-only"}>{aviso}</p>
    </div>
  );
}

/** O que a ficha registra do achado, linha a linha. O que a ficha não diz aparece como "a ficha não diz". */
export function DadosDoAchado({ a }: { a: Achado }) {
  const linha = (rotulo: string, valor: React.ReactNode) => <div className="flex gap-2"><dt className="label text-fg-subtle shrink-0 w-24 pt-0.5">{rotulo}</dt><dd className="min-w-0">{valor}</dd></div>;
  return (
    <dl className="flex flex-col gap-1.5 text-[0.95rem]">
      {a.recompensa && linha("Tem lá", a.recompensa)}
      {a.onde && linha("Onde", <>{a.onde}{a.precisao && a.precisao !== "exato" ? <span className="text-fg-subtle"> (lugar {a.precisao === "perto" ? "aproximado" : "só pela região"})</span> : null}</>)}
      {(a.capitulo > 0 || a.requisitos) && linha("Precisa de", [a.capitulo > 0 ? (a.progresso ?? `A partir do capítulo ${a.capitulo}`) : null, a.requisitos].filter(Boolean).join(". "))}
      {a.personagem && linha("Com quem", a.personagem)}
      {a.condicoes && linha("Quando", a.condicoes)}
      {linha("Volta?", a.repete === true ? <>Sim, segundo a ficha. <span className="text-fg-subtle">Nenhuma fonte dá o prazo.</span></> : a.repete === false ? "Não: é uma vez só." : a.repeteTexto ?? <span className="text-fg-subtle">a ficha não diz</span>)}
      {a.perdivel === true && linha("Atenção", <span className="text-orange">dá para perder de vez. Veja a ficha antes de avançar na história.</span>)}
    </dl>
  );
}

// memo: digitar na busca não redesenha os cartões, só troca quem aparece, a ordem e a nota.
const Cartao = memo(function Cartao({ a, game, origem, nota, aviso, somavel, appBase, aoAbrir, aoMudar }: { a: Achado; game: string; origem: string; nota: string | null; aviso: string | null; somavel: boolean; appBase: string; aoAbrir: (id: string) => void; aoMudar: (id: string, coletou: boolean) => void }) {
  return (
    <article className="card p-4 sm:p-5 h-full" data-spoiler={a.spoiler} data-achado={a.id}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-extrabold leading-snug"><Link href={a.url} className="hover:text-pink" onClick={() => aoAbrir(a.id)}>{a.titulo}</Link></h2>
        <p className="shrink-0 text-right">
          {a.valor !== null ? <><span className="label text-fg-subtle block">até</span><span className="font-display font-black text-xl sm:text-2xl text-gold whitespace-nowrap">{fmtDinheiro(a.valor)}</span></> : <span className="label text-fg-subtle block max-w-[7.5rem]">valor não informado</span>}
        </p>
      </div>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-fg-subtle">
        {a.regiaoNome && <span className="inline-flex items-center gap-1"><Icon name="pin" size={14} />{a.regiaoNome}</span>}
        {a.capitulo > 0 && <span>A partir do capítulo {a.capitulo}</span>}
        <span>{a.lugarLivre ? "Lugar para explorar" : "Encontro ou missão secundária"}</span>
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {a.tipos.map((t) => <span key={t} className={`badge tone-${tipoInfo[t].tom}`} title={tipoInfo[t].porque}><Icon name={tipoInfo[t].icone} size={12} />{tipoInfo[t].nome}</span>)}
        <StatusBadge status={a.selo} /><SpoilerBadge level={a.spoiler} />
        {a.risco && <span className={`badge ${a.risco === "alto" ? "tone-red" : a.risco === "medio" ? "tone-orange" : "tone-gray"}`}>{riscoNome[a.risco]}</span>}
      </div>
      {nota && <p className="mt-3 text-sm text-cyan">{nota}</p>}
      {aviso && <p className="mt-1.5 text-sm text-orange">{aviso}</p>}

      <div className="relative mt-3.5">
        <div className="spoiler-content flex flex-col gap-3">
          <DadosDoAchado a={a} />
          {a.valor !== null && <p className="text-sm text-fg-subtle">{a.dependeDeVenda ? "O valor é o teto relatado, e parte dele só vira dinheiro depois de vender." : "O valor é o teto relatado nas fontes da ficha, não uma garantia."}</p>}
        </div>
        <div className="spoiler-veil absolute inset-0 z-10 flex-col items-start justify-center gap-2">
          <p className="font-semibold">Este achado entrega parte da história</p>
          <RevealButton />
        </div>
      </div>

      <div className="mt-3"><ImpactoNaMeta valor={a.valor} dependeDeVenda={a.dependeDeVenda} /></div>
      <div className="mt-3"><BotoesDoAchado a={a} origem={origem} aoMudar={aoMudar} /></div>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
        <Link href={a.url} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => aoAbrir(a.id)}>Como chegar, passo a passo e fontes<Icon name="arrow" size={15} /></Link>
        {a.temCodigo && <Link href={`${a.url}#codigos`} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => track("safe_tool_clicked", { tool: TOOL, entry_id: a.id, placement: origem })}><Icon name="lock" size={15} />Achou o cofre? Pegue o código</Link>}
        {somavel && <Link href={`/${game}/calculadora-de-dinheiro/?somar=${encodeURIComponent(a.id)}`} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => track("hidden_reward_goal_linked", { tool: TOOL, entry_id: a.id, placement: origem })}><Icon name="cash" size={15} />Pôr no plano da minha meta</Link>}
        {a.regiao && <Link href={`/${game}/mapa/${a.regiao}/`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg">O que mais tem em {a.regiaoNome}</Link>}
        <Link href={`/enviar-descoberta/?tipo=correcao&assunto=dinheiro&ref=${a.id}`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg" onClick={() => track("hidden_reward_report_clicked", { tool: TOOL, entry_id: a.id, placement: origem })}>Não estava lá? Avise a gente</Link>
        {a.appRef && <a href={`${appBase}/app/s/${encodeURIComponent(a.appRef)}?utm_source=site&utm_medium=ferramenta&utm_campaign=dinheiro_escondido`} rel="noopener" className="py-1.5 text-violet underline underline-offset-4 hover:text-fg" onClick={() => track("cta_click", { cta_key: "ferramenta_grana_link_direto", placement: origem, context: a.id })}>Abrir no aplicativo</a>}
      </p>
    </article>
  );
});

const indices = new WeakMap<Achado[], ReturnType<typeof indiceDeAchados>>();
function indiceDe(as: Achado[]) { let i = indices.get(as); if (!i) { i = indiceDeAchados(as); indices.set(as, i); } return i; }

type Modo = "procurar" | "caca" | "garimpo";
const MODOS: { id: Modo; nome: string; icone: string }[] = [
  { id: "procurar", nome: "Procurar", icone: "search" }, { id: "caca", nome: "Caça ao tesouro", icone: "target" }, { id: "garimpo", nome: "Meu garimpo", icone: "check" },
];
const OBJETIVOS: { id: ObjetivoDaCaca; nome: string }[] = [
  { id: "maior_valor", nome: "O que paga mais" }, { id: "na_mao", nome: "Dinheiro na mão" }, { id: "seguro", nome: "Sem risco ou risco baixo" }, { id: "faltam", nome: "Os mais confirmados" },
];
const ORDENS: { id: Ordem; nome: string }[] = [{ id: "valor", nome: "Maior valor" }, { id: "selo", nome: "Mais confirmados" }, { id: "risco", nome: "Menor risco" }];
type Linha = { id: string; nota: string | null; aviso: string | null };

/**
 * O Faro de Grana. Todos os achados saem no HTML do servidor (bom para quem chega pelo Google e para quem está sem JavaScript);
 * os modos só escondem, reordenam e explicam. Nenhuma combinação de filtro vira endereço para indexar.
 * `fixo` prende um recorte (página de região ou de capítulo).
 */
export function FaroDeGrana({ achados, game, exemplos, appBase, somaveis, fixo }: { achados: Achado[]; game: string; exemplos: string[]; appBase: string; somaveis: string[]; fixo?: { regiao?: string; capitulo?: number } }) {
  const param = useParametros();
  const [modoEscolhido, setModo] = useState<Modo | null>(null);
  const modo: Modo = modoEscolhido ?? (MODOS.find((m) => m.id === param.modo)?.id ?? "procurar");
  const [digitado, setDigitado] = useState<string | null>(null);
  const query = digitado ?? param.q;
  const [busca, setBusca] = useState("");
  const [filtroEscolhido, setFiltro] = useState<FiltroDeAchado | null>(null);
  const filtro: FiltroDeAchado = useMemo(() => filtroEscolhido ?? (param.regiao && !fixo?.regiao && achados.some((a) => a.regiao === param.regiao) ? { regiao: param.regiao } : {}), [filtroEscolhido, param.regiao, fixo?.regiao, achados]);
  const [ordem, setOrdem] = useState<Ordem>("valor");
  const [aberto, setAberto] = useState(false);
  const [caca, setCaca] = useState<{ regiao?: string; objetivo: ObjetivoDaCaca; soLugar: boolean }>({ objetivo: "maior_valor", soLugar: false });
  const [verFora, setVerFora] = useState(false);
  // O que foi coletado agora, nesta aba: o cartão fica na tela para a pessoa dizer quanto veio, em vez de sumir na hora.
  const [pegosAgora, setPegosAgora] = useState<string[]>([]);
  const aoMudar = useCallback((idA: string, coletou: boolean) => setPegosAgora((p) => (coletou ? [...p.filter((x) => x !== idA), idA] : p.filter((x) => x !== idA))), []);
  const [estadoVisto, setEstadoVisto] = useState<Estado | undefined>(undefined);
  const g = useGarimpo(), fora = useFeitosFora();
  const capSalvo = useCapitulo();
  const cap = fixo?.capitulo ? 0 : capSalvo; // página de capítulo já é o recorte: o filtro salvo não esconde nada ali
  const id = useId();
  const medido = useRef("");
  const o = useMemo(() => opcoesDeAchado(achados), [achados]);
  const origem = fixo ? "ferramenta_recorte" : "ferramenta";

  const achadosDaBusca = useMemo(() => (busca ? buscarAchados(indiceDe(achados), busca) : null), [achados, busca]);
  useEffect(() => { const t = setTimeout(() => setBusca(query.trim().length >= 2 ? query : ""), 120); return () => clearTimeout(t); }, [query]);

  // Medição: só quando a pessoa parou de digitar, uma vez por termo, e o termo passa pela limpeza (sem e-mail nem número longo).
  useEffect(() => {
    const termo = limparTermo(busca);
    if (termo.length < 3 || medido.current === termo || achadosDaBusca === null) return;
    const t = setTimeout(() => { medido.current = termo; track(achadosDaBusca.length ? "hidden_money_search" : "hidden_money_search_no_results", { tool: TOOL, search_term: termo, results: achadosDaBusca.length }); }, 900);
    return () => clearTimeout(t);
  }, [busca, achadosDaBusca]);

  const trocarModo = (m: Modo) => {
    setModo(m); setPegosAgora([]);
    if (m === "caca") track("treasure_hunt_started", { tool: TOOL, goal: caca.objetivo });
    if (m === "garimpo") track("hidden_money_checklist_viewed", { tool: TOOL, collected: Object.values(g).filter((r) => r.estado === "coletei").length });
    const p = new URLSearchParams(window.location.search); if (m === "procurar") p.delete("modo"); else p.set("modo", m);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${p.size ? `?${p}` : ""}`);
  };
  const filtrarPor = (patch: FiltroDeAchado, nome: string) => {
    setFiltro({ ...filtro, ...patch });
    track(nome === "regiao" ? "hidden_money_region_selected" : "hidden_money_filter_used", { tool: TOOL, filter: nome, value: String(Object.values(patch)[0] ?? "") });
  };

  const plano = useMemo(() => planejarCaca(achados, { regiao: fixo?.regiao ?? caca.regiao, capitulo: cap, objetivo: caca.objetivo, soLugar: caca.soLugar, garimpo: g, feitosFora: fora }), [achados, fixo?.regiao, caca, cap, g, fora]);
  const linhas: Linha[] = useMemo(() => {
    if (modo === "caca") return [...plano.sugestoes.map((s) => ({ id: s.achado.id, nota: s.motivo, aviso: s.aviso })), ...pegosAgora.filter((x) => !plano.sugestoes.some((s) => s.achado.id === x) && achados.some((a) => a.id === x)).map((x) => ({ id: x, nota: "Coletado agora. Sai da caça quando você trocar de aba.", aviso: null }))];
    if (modo === "garimpo") return achados.filter((a) => { const e = estadoDe(a.id, g, fora); return estadoVisto ? e === estadoVisto : e !== null; }).map((a) => ({ id: a.id, nota: estadoNome[estadoDe(a.id, g, fora)!], aviso: null }));
    const passam = new Set(filtrarAchados(achados, filtro).filter((a) => cap === 0 || a.capitulo <= cap).map((a) => a.id));
    if (achadosDaBusca !== null) return achadosDaBusca.filter((x) => passam.has(x.id)).map((x) => ({ id: x.id, nota: x.casou.length ? `Casou com: ${x.casou.join(", ")}.` : null, aviso: null }));
    return ordenar(achados.filter((a) => passam.has(a.id)), ordem).map((a) => ({ id: a.id, nota: null, aviso: null }));
  }, [modo, achados, plano, pegosAgora, estadoVisto, g, fora, achadosDaBusca, filtro, cap, ordem]);
  const mostrar = new Map(linhas.map((l, i) => [l.id, { ...l, i }]));
  const porId = useMemo(() => new Map(achados.map((a) => [a.id, a])), [achados]);
  // No ranking por valor, quem não tem valor informado fica num bloco à parte, com título próprio: desconhecido não é zero.
  const primeiroSemValor = modo !== "garimpo" && (modo === "caca" ? caca.objetivo === "maior_valor" || caca.objetivo === "na_mao" : achadosDaBusca === null && ordem === "valor") ? linhas.findIndex((l) => porId.get(l.id)?.valor === null && !pegosAgora.includes(l.id)) : -1;
  const semValorVisiveis = primeiroSemValor >= 0 ? linhas.length - primeiroSemValor : 0;

  const momento = useRef({ busca, mostrar, modo });
  useEffect(() => { momento.current = { busca, mostrar, modo }; });
  const aoAbrir = useCallback((idA: string) => {
    const m = momento.current;
    track("hidden_reward_viewed", { tool: TOOL, entry_id: idA, position: (m.mostrar.get(idA)?.i ?? 0) + 1, mode: m.modo, searched: Boolean(m.busca) });
  }, []);

  const soma = somarGarimpo(achados, g, fora, cap);
  const regioesDoProgresso = progressoPorRegiao(achados, g, fora);
  const ativos = Object.values(filtro).filter(Boolean).length + (cap > 0 ? 1 : 0);
  const limpar = () => { setFiltro({}); capitulo.set(0); };
  const regioes = o.regioes.map((r) => ({ value: r.slug, label: r.nome, n: r.total }));
  const chipsDeCapitulo = !fixo?.capitulo && o.capitulos.length > 1 && (
    <fieldset><legend className="label text-fg-subtle mb-2">Em que capítulo você está?</legend>
      <div className="flex flex-wrap gap-2">{o.capitulos.map((c) => <button key={c} type="button" className="chip" aria-pressed={cap === c} onClick={() => { capitulo.set(cap === c ? 0 : c); track("hidden_money_filter_used", { tool: TOOL, filter: "capitulo", value: String(c) }); }}>Capítulo {c}</button>)}</div>
      <p className="field-hint">Esconde o que só abre depois e evita spoiler. Achado sem capítulo registrado continua aparecendo: a ficha não diz se há requisito.</p>
    </fieldset>
  );
  const quantoFalta = (
    <p className="text-[0.97rem]">
      {soma.pendente > 0 ? <>Ainda dá para achar <strong className="text-gold">até {fmtDinheiro(soma.pendente)}</strong> em {soma.pendentes - soma.pendentesSemValor} achados com valor catalogado{fixo?.regiao ? " nesta região" : ""}</> : <>Nenhum achado pendente com valor catalogado{fixo?.regiao ? " nesta região" : ""}</>}
      {soma.pendentesSemValor > 0 ? <>, além de <strong>{soma.pendentesSemValor}</strong> {soma.pendentesSemValor === 1 ? "achado com valor que ninguém informou" : "achados com valor que ninguém informou"}</> : null}.
      {soma.abremDepois > 0 ? ` ${soma.abremDepois} ${soma.abremDepois === 1 ? "abre" : "abrem"} só depois do seu capítulo e ${soma.abremDepois === 1 ? "ficou" : "ficaram"} fora da conta.` : ""}
      <span className="block mt-1 text-sm text-fg-subtle">É a soma dos tetos relatados nas fichas do arquivo, não todo o dinheiro escondido do jogo{soma.pendenteNaMao < soma.pendente ? `. Só ${fmtDinheiro(soma.pendenteNaMao)} disso é dinheiro direto: o resto depende de vender` : ""}.</span>
    </p>
  );

  return (
    <div>
      <div role="tablist" aria-label="O que você quer fazer" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {MODOS.map((m) => <button key={m.id} type="button" role="tab" id={`${id}-aba-${m.id}`} aria-selected={modo === m.id} aria-controls={`${id}-painel`} className="chip shrink-0" onClick={() => trocarModo(m.id)}><Icon name={m.icone} size={16} />{m.nome}{m.id === "garimpo" && soma.coletados > 0 && <span className="opacity-70 text-xs">{soma.coletados}</span>}</button>)}
      </div>

      <div id={`${id}-painel`} role="tabpanel" aria-labelledby={`${id}-aba-${modo}`} className="mt-4">
        {modo === "procurar" && (
          <>
            <form role="search" action={`/${game}/dinheiro-escondido/`} onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }} className="relative">
              <label htmlFor={`${id}-q`} className="sr-only">Buscar por lugar, região, esconderijo ou tipo de recompensa</label>
              <Icon name="search" size={22} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none" />
              <input id={`${id}-q`} name="q" type="search" value={query} onChange={(e) => setDigitado(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" aria-controls={`${id}-lista`}
                placeholder="Região, esconderijo, cabana, relógio…" className="field !pl-12 !min-h-14 text-lg" />
            </form>
            {!busca && <div className="mt-3 flex flex-wrap items-center gap-2"><span className="label text-fg-subtle mr-1">Tente</span>{exemplos.map((ex) => <button key={ex} type="button" className="chip" onClick={() => setDigitado(ex)}>{ex}</button>)}</div>}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button type="button" className="chip" aria-expanded={aberto} aria-controls={`${id}-filtros`} onClick={() => setAberto(!aberto)}><Icon name="grid" size={16} />Filtros{ativos > 0 && <span className="rounded-full bg-pink-strong text-white text-xs font-bold px-1.5">{ativos}</span>}</button>
              <SpoilerToggle compact />
              {achadosDaBusca === null && <label className="inline-flex items-center gap-2 text-sm text-fg-muted"><span>Ordenar</span>
                <select className="field !min-h-10 !py-1 !w-auto" value={ordem} onChange={(e) => { setOrdem(e.target.value as Ordem); track("hidden_money_filter_used", { tool: TOOL, filter: "ordem", value: e.target.value }); }}>{ORDENS.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
              </label>}
            </div>
            <div id={`${id}-filtros`} hidden={!aberto} className="card p-4 sm:p-5 mt-3 flex flex-col gap-4">
              {!fixo?.regiao && <Chips legenda="Em que parte do mapa você está?" itens={regioes} valor={filtro.regiao} aoEscolher={(k) => filtrarPor({ regiao: k }, "regiao")} dica="Você escolhe a região do jogo. O site não pede nem usa a sua localização de verdade." />}
              <Chips legenda="O que você quer achar? (classificação do site)" itens={o.tipos.map(([k, n]) => ({ value: k, label: tipoInfo[k].nome, n }))} valor={filtro.tipo} aoEscolher={(k) => filtrarPor({ tipo: k }, "tipo")} />
              <Chips legenda="Volta a aparecer?" itens={[{ value: "sim" as const, label: "Volta, segundo a ficha", n: o.repetem }, { value: "nao" as const, label: "Uma vez só", n: o.unicos }]} valor={filtro.repete} aoEscolher={(k) => filtrarPor({ repete: k }, "repete")} dica="Onde a ficha não diz, o achado não entra em nenhum dos dois." />
              <fieldset><legend className="label text-fg-subtle mb-2">Do seu jeito</legend>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="chip" aria-pressed={Boolean(filtro.soLugar)} onClick={() => filtrarPor({ soLugar: filtro.soLugar ? undefined : true }, "so_lugar")}><Icon name="compass" size={16} />Só lugares para explorar<span className="opacity-60 text-xs">{o.lugares}</span></button>
                  <button type="button" className="chip" aria-pressed={Boolean(filtro.comValor)} onClick={() => filtrarPor({ comValor: filtro.comValor ? undefined : true }, "com_valor")}><Icon name="cash" size={16} />Só com valor informado</button>
                </div>
                <p className="field-hint">&quot;Lugar para explorar&quot; é o que você vai lá e pega. O resto é encontro, evento ou missão secundária.</p>
              </fieldset>
              {chipsDeCapitulo}
              {ativos > 0 && <button type="button" className="link self-start py-1" onClick={limpar}>Limpar filtros</button>}
            </div>
          </>
        )}

        {modo === "caca" && (
          <div className="card p-4 sm:p-5 flex flex-col gap-4">
            <p className="text-fg-muted">Tá rodando por Leonida sem rumo? Diga onde você está e o que quer. A lista da sessão sai na hora, com o porquê de cada lugar. Não medimos distância nem tempo: isso o arquivo não tem.</p>
            {!fixo?.regiao && <Chips legenda="Em que parte do mapa você está?" itens={regioes} valor={caca.regiao} aoEscolher={(k) => { setCaca({ ...caca, regiao: k }); if (k) track("hidden_money_region_selected", { tool: TOOL, filter: "regiao", value: k }); }} dica="Região do jogo, escolhida por você. Nada de localização de verdade." />}
            <fieldset><legend className="label text-fg-subtle mb-2">Qual é a ideia de hoje?</legend>
              <div className="flex flex-wrap gap-2">{OBJETIVOS.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={caca.objetivo === x.id} onClick={() => { setCaca({ ...caca, objetivo: x.id }); track("treasure_hunt_started", { tool: TOOL, goal: x.id }); }}>{x.nome}</button>)}</div>
            </fieldset>
            {chipsDeCapitulo}
            <label className="inline-flex items-center gap-2.5"><input type="checkbox" className="size-5 accent-pink" checked={caca.soLugar} onChange={(e) => setCaca({ ...caca, soLugar: e.target.checked })} />Só lugares para explorar, sem encontro nem missão</label>
            {quantoFalta}
            {plano.fora.length > 0 && (
              <div>
                <button type="button" className="link py-1" aria-expanded={verFora} onClick={() => setVerFora(!verFora)}>{verFora ? "Esconder" : "Ver"} os {plano.fora.length} que ficaram de fora, e por quê</button>
                {verFora && <ul className="mt-2 flex flex-col gap-1 text-sm text-fg-muted list-disc pl-5">{plano.fora.map((f) => <li key={f.achado.id}><strong className="text-fg">{f.achado.titulo}:</strong> {f.porque}</li>)}</ul>}
              </div>
            )}
          </div>
        )}

        {modo === "garimpo" && (
          <div className="card p-4 sm:p-5 flex flex-col gap-4">
            <div>
              <p className="text-[0.97rem]"><strong className="text-ok">Você coletou {soma.coletados} de {soma.total}</strong> recompensas catalogadas{fixo?.regiao ? " nesta região" : ""}{soma.visitados > soma.coletados ? `, e achou o lugar de mais ${soma.visitados - soma.coletados}` : ""}{soma.quero > 0 ? `. Tem ${soma.quero} na lista para visitar` : ""}.</p>
              <div className="mt-2 h-2 rounded-full bg-ink-600 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={soma.total} aria-valuenow={soma.coletados} aria-label="Recompensas coletadas"><div className="h-full rounded-full bg-ok" style={{ width: `${Math.round((soma.coletados / Math.max(1, soma.total)) * 100)}%` }} /></div>
              {soma.coletados === soma.total && soma.total > 0 && <p className="mt-2 text-ok font-semibold">Você encontrou todas as recompensas catalogadas{fixo?.regiao ? " nessa região" : ""}.</p>}
            </div>
            {quantoFalta}
            {soma.recebidoInformado !== null && <p className="text-sm text-fg-muted">Pelo que você lançou, os achados já renderam <strong className="text-ok">{fmtDinheiro(soma.recebidoInformado)}</strong>.</p>}
            {!fixo?.regiao && soma.coletados > 0 && <p className="text-sm text-fg-muted">Por região: {regioesDoProgresso.map((r) => `${r.nome} ${r.coletados}/${r.total}`).join(" · ")}.</p>}
            <Chips legenda="Mostrar" itens={(Object.keys(estadoNome) as Estado[]).filter((s) => s !== "revisar").map((s) => ({ value: s, label: estadoNome[s], n: achados.filter((a) => estadoDe(a.id, g, fora) === s).length }))} valor={estadoVisto} aoEscolher={setEstadoVisto} />
            <p className="text-sm text-fg-subtle">Tudo aqui é marcado à mão e fica só neste aparelho. O site não lê o seu jogo, não pede a sua conta da Rockstar e não mexe no seu save. Cofre marcado como aberto no buscador de cofres e ficha marcada como feita na calculadora já contam aqui: é a mesma recompensa.</p>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-fg-subtle" aria-live="polite">{linhas.length} de {achados.length} achados{semValorVisiveis > 0 ? `. ${semValorVisiveis} sem valor informado ficam num bloco à parte, no fim` : ""}</p>

      <ul id={`${id}-lista`} className="mt-3 grid gap-4 lg:grid-cols-2">
        {achados.map((a) => { const m = mostrar.get(a.id); return (
          <li key={a.id} hidden={!m} style={{ order: m ? m.i * 2 + 1 : 99999 }}>
            <Cartao a={a} game={game} origem={origem} nota={m?.nota ?? null} aviso={m?.aviso ?? null} somavel={somaveis.includes(a.id)} appBase={appBase} aoAbrir={aoAbrir} aoMudar={aoMudar} />
          </li>
        ); })}
        {primeiroSemValor >= 0 && (
          <li className="lg:col-span-2 pt-4" style={{ order: primeiroSemValor * 2 }}>
            <h2 className="text-xl font-extrabold">Recompensa registrada, valor que ninguém informou</h2>
            <p className="mt-1 text-sm text-fg-muted">Estes não valem zero: as fontes dizem o que tem lá, mas não quanto. Por isso ficam fora do ranking de valor, em ordem de confiança.</p>
          </li>
        )}
      </ul>

      {linhas.length === 0 && (
        <div className="mt-4">
          {modo === "garimpo" ? (
            <EmptyState title="Seu garimpo ainda está vazio.">
              <p>Toque em <strong>Quero visitar</strong>, <strong>Achei o lugar</strong> ou <strong>Peguei a recompensa</strong> em qualquer achado e ele aparece aqui.</p>
              <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => trocarModo("procurar")}>Ver o que tem escondido</button></p>
            </EmptyState>
          ) : modo === "procurar" && achadosDaBusca !== null && achadosDaBusca.length === 0 ? (
            <EmptyState title="Esse segredo ainda não cruzou nosso radar.">
              <p>Tente o nome do lugar, a região ou o tipo de recompensa. Achou uma parada que não está aqui? <Link className="link" href="/enviar-descoberta/?assunto=dinheiro" onClick={() => track("hidden_reward_report_clicked", { tool: TOOL, placement: "sem_resultado" })}>Manda esse achado pra gente</Link>. Esconderijo inventado, a gente não publica.</p>
              <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setDigitado("")}>Ver todos os achados</button></p>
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
