"use client";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "../Icon";
import { StatusBadge } from "../ui";
import { track } from "@/lib/analytics";
import { capitulo as capituloStore, dinheiro, feitos as feitosStore, type EstadoDinheiro, type MetaSalva } from "@/lib/store";
import { calcularLucro, calcularMeta, compararCenarios, degraus, fmtDinheiro, fmtPorcento, fmtTempo, ganhoRealPorHora, lerDinheiro, lerMinutos, resumoDoControle } from "@/lib/dinheiro";
import { recomendar, somarPlano, type Atividade, type Objetivo } from "@/lib/dinheiro-atividades";

const TOOL = "dinheiro";
const sub = (...nomes: string[]) => (cb: () => void) => {
  for (const n of [...nomes, "storage"]) window.addEventListener(n, cb);
  return () => { for (const n of [...nomes, "storage"]) window.removeEventListener(n, cb); };
};
const lerLocal = (k: string, vazio: string) => () => { try { return localStorage.getItem(k) ?? vazio; } catch { return vazio; } };

export function useEstado(): EstadoDinheiro {
  const raw = useSyncExternalStore(sub("gs:dinheiro"), lerLocal("gs:dinheiro", ""), () => "");
  return useMemo(() => dinheiro.ler(raw), [raw]);
}
function useFeitos(): string[] {
  const raw = useSyncExternalStore(sub("gs:feitos", "gs:cofres"), () => feitosStore.all().join("|"), () => "");
  return useMemo(() => (raw ? raw.split("|") : []), [raw]);
}
function useCapitulo(): number {
  return Number(useSyncExternalStore(sub("gs:capitulo"), lerLocal("gs:capitulo", "0"), () => "0")) || 0;
}
function useParametros() {
  const raw = useSyncExternalStore(sub("popstate"), () => window.location.search, () => "");
  return useMemo(() => { const p = new URLSearchParams(raw); return { somar: p.get("somar") ?? "", aba: p.get("aba") ?? "", meta: /^\d{1,9}$/.test(p.get("meta") ?? "") ? Number(p.get("meta")) : 0, nome: (p.get("nome") ?? "").slice(0, 40) }; }, [raw]);
}

// Um aviso de "começou a usar" por visita, sem nenhum valor digitado.
let comecou = false;
const marcarInicio = (placement: string) => { if (!comecou) { comecou = true; track("money_calculator_started", { tool: TOOL, placement }); } };
let comparouCenario = false;
const marcarCenario = () => { if (!comparouCenario) { comparouCenario = true; track("money_scenario_compared", { tool: TOOL }); } };
const novoId = () => Math.random().toString(36).slice(2, 10);

/** Campo de dinheiro ou de tempo, usado por todas as calculadoras. `aoComecar` troca o aviso de "começou a usar" pelo da ferramenta que o chama. */
export function Campo({ label, dica, valor, onChange, placeholder, tipo = "dinheiro", placement, aoComecar }: { label: string; dica?: string; valor: string; onChange: (v: string) => void; placeholder?: string; tipo?: "dinheiro" | "tempo" | "texto"; placement: string; aoComecar?: () => void }) {
  const id = useId();
  const lido = tipo === "dinheiro" ? lerDinheiro(valor) : tipo === "tempo" ? lerMinutos(valor) : 0;
  const invalido = valor.trim() !== "" && lido === null;
  return (
    <div>
      <label className="field-label" htmlFor={id}>{label}</label>
      <input id={id} className="field w-full" type="text" inputMode={tipo === "texto" ? "text" : "decimal"} autoComplete="off" maxLength={tipo === "texto" ? 40 : 18} placeholder={placeholder} value={valor}
        aria-invalid={invalido || undefined} aria-describedby={`${id}-d`} onChange={(e) => { if (aoComecar) aoComecar(); else marcarInicio(placement); onChange(e.target.value); }} />
      <span id={`${id}-d`} className="field-hint">
        {invalido ? <span className="text-red">{tipo === "tempo" ? "Escreva em minutos, como 45, ou em horas, como 1h30." : "Escreva só o número, como 15.000 ou 1,5 mi."}</span>
          : tipo === "dinheiro" && lido !== null && valor.trim() !== "" ? <>Entendi {fmtDinheiro(lido)}.{dica ? ` ${dica}` : ""}</>
          : tipo === "tempo" && lido ? <>Entendi {fmtTempo(lido / 60)}.</> : dica}
      </span>
    </div>
  );
}

const Numero = ({ rotulo, valor, tom = "text-fg" }: { rotulo: string; valor: string; tom?: string }) => (
  <div className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5"><dt className="label text-fg-subtle">{rotulo}</dt><dd className={`mt-1 font-display text-2xl font-black leading-tight ${tom}`}>{valor}</dd></div>
);

function Barra({ pct }: { pct: number }) {
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Quanto da meta você já tem" className="h-3 rounded-full bg-ink-700 overflow-hidden">
      <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
    </div>
  );
}

const ESTIMATIVA = "É conta de padaria, não promessa: o jogo não garante esse ritmo. Mude os números e o plano muda junto.";

/** O resultado da meta. Usado na calculadora inteira e na versão compacta dos artigos: a conta é a mesma (src/lib/dinheiro.ts). */
function ResultadoDaMeta({ e, nome }: { e: EstadoDinheiro; nome?: string }) {
  const r = calcularMeta({ saldo: lerDinheiro(e.saldo), meta: lerDinheiro(e.meta), ganhoPorHora: lerDinheiro(e.ganho), minutosPorSessao: lerMinutos(e.minutos) });
  if (r.situacao === "sem_meta") return <p className="text-fg-muted">Diga quanto você quer juntar e a conta aparece aqui, na hora.</p>;
  const alvo = nome ? ` para ${nome}` : "";
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="font-display text-2xl sm:text-3xl font-black leading-tight">
          {r.situacao === "atingida" ? <span className="text-ok">Meta batida{alvo}. O corre rendeu.</span> : <>Faltam <span className="text-gold">{fmtDinheiro(r.restante ?? 0)}</span>{alvo}.</>}
        </p>
        <div className="mt-3"><Barra pct={r.progressoVisual} /></div>
        <p className="mt-1.5 text-sm text-fg-muted">Você já tem {fmtPorcento(Math.min(100, Math.floor(r.progresso ?? 0)))} da meta{r.excedente > 0 ? <>, e ainda sobram <strong className="text-fg">{fmtDinheiro(r.excedente)}</strong></> : ""}.</p>
      </div>
      {r.situacao === "falta_ganho" && <p className="text-fg-muted">Diga quanto você costuma tirar por hora e eu estimo o tempo. Não sabe? Anote um corre na aba <strong className="text-fg">Controle</strong> e o site calcula o seu ritmo de verdade.</p>}
      {r.situacao === "ganho_nao_fecha" && <p role="alert" className="rounded-lg border border-orange/50 bg-orange/5 px-3.5 py-2.5">Com ganho zero ou negativo por hora, a meta não chega nunca: não existe prazo para mostrar. Aumente o ganho por hora ou corte gasto.</p>}
      {r.situacao === "ok" && (
        <>
          <dl className="grid gap-2.5 grid-cols-2 lg:grid-cols-4">
            <Numero rotulo="Tempo de jogo" valor={fmtTempo(r.horas ?? 0)} tom="text-cyan" />
            {r.sessoes !== null && <Numero rotulo={r.sessoes === 1 ? "Sessão" : "Sessões"} valor={String(r.sessoes)} />}
            {r.ganhoPorSessao !== null && <Numero rotulo="Por sessão" valor={fmtDinheiro(r.ganhoPorSessao)} tom="text-gold" />}
            {r.saldoAposSessao !== null && <Numero rotulo="Saldo depois da próxima" valor={fmtDinheiro(r.saldoAposSessao)} />}
          </dl>
          {degraus(r.saldo, lerDinheiro(e.meta) ?? 0).length > 1 && (
            <p className="text-sm text-fg-muted">Em degraus: {degraus(r.saldo, lerDinheiro(e.meta) ?? 0).map((d) => `${Math.round(d.fracao * 100)}% faltam ${fmtDinheiro(d.falta)}`).join(" · ")}.</p>
          )}
          <p className="text-sm text-fg-subtle">{ESTIMATIVA}</p>
        </>
      )}
    </div>
  );
}

const ABAS = [
  { id: "meta", nome: "Minha meta", icone: "target" }, { id: "sessao", nome: "Sessão de hoje", icone: "clock" },
  { id: "rende", nome: "O que rende mais", icone: "cash" }, { id: "controle", nome: "Controle", icone: "file" },
] as const;
type Aba = (typeof ABAS)[number]["id"];
const ATALHOS = [["15", "15 min"], ["30", "30 min"], ["60", "1 h"], ["120", "2 h"]] as const;
const OBJETIVOS: { id: Objetivo; nome: string }[] = [{ id: "maior_valor", nome: "Maior valor" }, { id: "nao_feitas", nome: "Só o que ainda não fiz" }, { id: "repetiveis", nome: "Só o que dá para repetir" }];
const CATEGORIAS_DE_GASTO = ["Armas e munição", "Veículos e garagens", "Roupas e visual", "Preparo de corre", "Outros"];

export function CalculadoraDeDinheiro({ atividades, game, regioes }: { atividades: Atividade[]; game: string; regioes: { slug: string; nome: string }[] }) {
  const e = useEstado();
  const feitos = useFeitos();
  const cap = useCapitulo();
  const par = useParametros();
  const [abaEscolhida, setAba] = useState<Aba | null>(null);
  const aba: Aba = abaEscolhida ?? (par.somar ? "sessao" : (ABAS.find((a) => a.id === par.aba)?.id ?? "meta"));
  const [avancado, setAvancado] = useState(false);
  const [regiao, setRegiao] = useState("");
  const [objetivo, setObjetivo] = useState<Objetivo>("maior_valor");
  const [verDescartadas, setVerDescartadas] = useState(false);
  const P = "calculadora";
  const set = (patch: Partial<EstadoDinheiro>) => dinheiro.set(patch);

  // ?somar=<id da ficha>: é assim que uma ficha ou um cofre manda a recompensa para o plano.
  useEffect(() => {
    if (!par.somar || !atividades.some((a) => a.id === par.somar)) return;
    const atual = dinheiro.get();
    if (!atual.plano.some((p) => p.id === par.somar)) { dinheiro.set({ plano: [...atual.plano, { id: par.somar, minutos: null }] }); track("money_session_planned", { tool: TOOL, placement: "link", entry_id: par.somar }); }
    window.history.replaceState(null, "", `${window.location.pathname}?aba=sessao`); // tira o ?somar= para não somar de novo ao recarregar
  }, [par.somar, atividades]);

  // ?meta=<valor>&nome=<para quê>: é assim que o radar de carros raros manda o custo do registro para cá. Só preenche; salvar é com o jogador.
  useEffect(() => {
    if (!par.meta) return;
    dinheiro.set({ meta: String(par.meta), nomeDaMeta: par.nome, metaId: null });
    window.history.replaceState(null, "", window.location.pathname);
  }, [par.meta, par.nome]);

  const saldo = lerDinheiro(e.saldo), meta = lerDinheiro(e.meta), minutos = lerMinutos(e.minutos), ganho = lerDinheiro(e.ganho);
  const r = calcularMeta({ saldo, meta, ganhoPorHora: ganho, minutosPorSessao: minutos });

  // "Terminou uma conta": uma vez por visita, só com a situação (nunca os valores).
  const avisou = useRef(false);
  useEffect(() => {
    if (avisou.current || (r.situacao !== "ok" && r.situacao !== "atingida")) return;
    const t = setTimeout(() => { avisou.current = true; track("money_calculation_completed", { tool: TOOL, placement: P, result: r.situacao, has_session: minutos !== null }); }, 1500);
    return () => clearTimeout(t);
  }, [r.situacao, minutos]);

  const rec = useMemo(() => recomendar(atividades, { capitulo: cap, regiao: regiao || null, feitos, objetivo }), [atividades, cap, regiao, feitos, objetivo]);
  const plano = somarPlano(atividades, e.plano, feitos, minutos);
  const noPlano = (id: string) => e.plano.some((p) => p.id === id);
  const alternarPlano = (a: Atividade) => {
    if (noPlano(a.id)) set({ plano: e.plano.filter((p) => p.id !== a.id) });
    else { set({ plano: [...e.plano, { id: a.id, minutos: null }] }); track("money_session_planned", { tool: TOOL, placement: "recomendacao", entry_id: a.id }); }
  };
  // O que o arquivo ainda tem para este jogador: fichas com valor, do capítulo dele, que ele não fez.
  const aindaDa = useMemo(() => recomendar(atividades, { capitulo: cap, feitos, objetivo: "nao_feitas" }).recomendadas.map((x) => x.atividade), [atividades, cap, feitos]);
  const tetoDoArquivo = aindaDa.reduce((s, a) => s + a.valor, 0);
  const cofresAbertos = aindaDa.filter((a) => a.temCodigo).length;

  const cenarios = compararCenarios({ saldo, meta, minutosPorSessao: minutos }, [
    { id: "conservador", nome: "Dia ruim", ganhoPorHora: lerDinheiro(e.conservador) }, { id: "provavel", nome: "Dia normal", ganhoPorHora: ganho }, { id: "otimista", nome: "Dia bom", ganhoPorHora: lerDinheiro(e.otimista) },
  ]);

  const salvarMeta = () => {
    if (!meta || meta <= 0) return;
    const nome = e.nomeDaMeta.trim().slice(0, 40) || "Minha meta";
    if (e.metaId && e.metas.some((m) => m.id === e.metaId)) { set({ metas: e.metas.map((m) => (m.id === e.metaId ? { ...m, nome, valor: meta } : m)) }); track("money_goal_updated", { tool: TOOL }); }
    else { const id = novoId(); set({ metaId: id, metas: [...e.metas, { id, nome, valor: meta, situacao: "ativa" }] }); track("money_goal_created", { tool: TOOL, goals: Math.min(e.metas.length + 1, 5) }); }
  };
  const mudarMeta = (m: MetaSalva, situacao: MetaSalva["situacao"]) => { set({ metas: e.metas.map((x) => (x.id === m.id ? { ...x, situacao } : x)) }); if (situacao === "concluida") track("money_goal_completed", { tool: TOOL }); };
  const metaSalva = e.metaId ? e.metas.find((m) => m.id === e.metaId) : undefined;
  const metaMudou = metaSalva ? metaSalva.valor !== meta || metaSalva.nome !== (e.nomeDaMeta.trim() || "Minha meta") : true;

  return (
    <div>
      <div role="tablist" aria-label="Modos da calculadora" className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {ABAS.map((a) => (
          <button key={a.id} type="button" role="tab" id={`aba-${a.id}`} aria-selected={aba === a.id} aria-controls={`painel-${a.id}`} className="chip shrink-0"
            onClick={() => { setAba(a.id); if (a.id === "controle") track("money_history_viewed", { tool: TOOL }); }}>
            <Icon name={a.icone} size={16} />{a.nome}
          </button>
        ))}
      </div>

      {/* ---------- Minha meta ---------- */}
      <section role="tabpanel" id="painel-meta" aria-labelledby="aba-meta" hidden={aba !== "meta"} className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="card p-5 flex flex-col gap-4">
          <Campo label="Quanto tem no bolso?" placeholder="Ex.: 15.000" valor={e.saldo} onChange={(v) => set({ saldo: v })} placement={P} dica="Some o que está em mãos e no banco." />
          <Campo label="Qual é a meta do corre?" placeholder="Ex.: 100.000" valor={e.meta} onChange={(v) => set({ meta: v })} placement={P} />
          <Campo label="Quanto costuma tirar por hora?" placeholder="Ex.: 25.000" valor={e.ganho} onChange={(v) => set({ ganho: v })} placement={P} dica="Já descontado o que você gasta." />
          <div>
            <Campo label="Quanto tempo você tem para jogar?" tipo="tempo" placeholder="Ex.: 60 ou 1h30" valor={e.minutos} onChange={(v) => set({ minutos: v })} placement={P} />
            <div className="mt-2 flex flex-wrap gap-2">{ATALHOS.map(([v, n]) => <button key={v} type="button" className="chip" aria-pressed={e.minutos === v} onClick={() => { marcarInicio(P); set({ minutos: v }); }}>{n}</button>)}</div>
          </div>
          <button type="button" className="link self-start py-1" aria-expanded={avancado} onClick={() => setAvancado(!avancado)}>{avancado ? "Esconder o modo avançado" : "Modo avançado: dar nome à meta e comparar cenários"}</button>
          {avancado && (
            <div className="flex flex-col gap-4 border-t border-ink-600 pt-4">
              <Campo label="Está juntando para quê?" tipo="texto" placeholder="Ex.: garagem, carro, arma" valor={e.nomeDaMeta} onChange={(v) => set({ nomeDaMeta: v })} placement={P} dica="Só para você se achar. Não sai deste aparelho." />
              <p className="text-sm text-fg-muted">Cenários: diga você quanto tira por hora num dia ruim e num dia bom. O site não inventa porcentagem.</p>
              <Campo label="Num dia ruim, por hora" valor={e.conservador} onChange={(v) => { set({ conservador: v }); marcarCenario(); }} placement={P} />
              <Campo label="Num dia bom, por hora" valor={e.otimista} onChange={(v) => { set({ otimista: v }); marcarCenario(); }} placement={P} />
            </div>
          )}
          <div className="flex flex-wrap gap-2 border-t border-ink-600 pt-4">
            <button type="button" className="btn btn-primary btn-sm" disabled={!meta || meta <= 0 || !metaMudou} onClick={salvarMeta}>{metaSalva ? (metaMudou ? "Atualizar meta salva" : "Meta salva") : "Salvar esta meta"}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { if (window.confirm("Apagar tudo o que você digitou na calculadora? Metas e anotações também somem deste aparelho.")) dinheiro.limpar(); }}>Limpar tudo</button>
          </div>
          <p className="text-sm text-fg-subtle">Sem cadastro. Tudo o que você digita fica só neste aparelho.</p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="card border-gold/40 p-5" aria-live="polite"><p className="label text-gold mb-3">Seu plano</p><ResultadoDaMeta e={e} nome={e.nomeDaMeta.trim()} /></div>
          {avancado && cenarios.some((c) => c.id !== "provavel" && c.ganhoPorHora !== null) && meta && (
            <div className="card p-5">
              <p className="label text-cyan mb-3">Três jeitos de o dia sair</p>
              <table className="w-full text-[0.95rem]"><thead><tr className="text-left text-fg-subtle"><th className="font-medium pb-1.5">Cenário</th><th className="font-medium pb-1.5">Por hora</th><th className="font-medium pb-1.5">Tempo</th><th className="font-medium pb-1.5">Sessões</th></tr></thead>
                <tbody>{cenarios.map((c) => <tr key={c.id} className="border-t border-ink-600"><th scope="row" className="py-2 text-left font-semibold">{c.nome}</th><td>{c.ganhoPorHora === null ? "Você não informou" : fmtDinheiro(c.ganhoPorHora)}</td><td>{c.resultado.horas === null ? "Sem prazo" : fmtTempo(c.resultado.horas)}</td><td>{c.resultado.sessoes ?? "n/a"}</td></tr>)}</tbody></table>
            </div>
          )}
          {r.restante !== null && r.restante > 0 && aindaDa.length > 0 && (
            <div className="card p-5">
              <p className="label text-cyan mb-2">O que o arquivo tem para você</p>
              <p>As <strong>{aindaDa.length} atividades verificadas</strong> que você ainda não fez{cap > 0 ? ` e que já abrem no capítulo ${cap}` : ""} somam <strong className="text-gold">até {fmtDinheiro(tetoDoArquivo)}</strong>{tetoDoArquivo >= r.restante ? ": no papel, dá para fechar a meta só com elas." : `, ou ${fmtPorcento(Math.floor((tetoDoArquivo / r.restante) * 100))} do que falta.`}</p>
              <p className="mt-1.5 text-sm text-fg-subtle">É o maior valor relatado em cada ficha, não um valor garantido.</p>
              <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => { setAba("rende"); track("money_activity_compared", { tool: TOOL, placement: "meta" }); }}>Ver o que rende mais<Icon name="arrow" size={15} /></button>
            </div>
          )}
          {cofresAbertos > 0 && (
            <p className="rounded-xl border border-gold/40 bg-gold/5 px-4 py-3"><strong>Tem dinheiro escondido por aí.</strong>{" "}
              <Link className="link" href={`/${game}/codigos-de-cofres/`} onClick={() => track("money_safe_integration_clicked", { tool: TOOL, placement: "meta" })}>Confira os cofres disponíveis no seu progresso atual</Link>.</p>
          )}
        </div>
      </section>

      {/* ---------- Sessão de hoje ---------- */}
      <section role="tabpanel" id="painel-sessao" aria-labelledby="aba-sessao" hidden={aba !== "sessao"} className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="card p-5 flex flex-col gap-4">
          <div>
            <Campo label="Quanto tempo você tem para jogar?" tipo="tempo" placeholder="Ex.: 60 ou 1h30" valor={e.minutos} onChange={(v) => set({ minutos: v })} placement={P} />
            <div className="mt-2 flex flex-wrap gap-2">{ATALHOS.map(([v, n]) => <button key={v} type="button" className="chip" aria-pressed={e.minutos === v} onClick={() => { marcarInicio(P); set({ minutos: v }); }}>{n}</button>)}</div>
          </div>
          <Campo label="Quanto costuma tirar por hora?" placeholder="Ex.: 25.000" valor={e.ganho} onChange={(v) => set({ ganho: v })} placement={P} />
          <div aria-live="polite">
            {minutos && ganho !== null && ganho > 0 ? <p>No seu ritmo, {fmtTempo(minutos / 60)} rendem cerca de <strong className="text-gold">{fmtDinheiro(r.ganhoPorSessao ?? 0)}</strong>.{r.saldoAposSessao !== null && saldo !== null && <> Você sairia com {fmtDinheiro(r.saldoAposSessao)}.</>}</p>
              : <p className="text-fg-muted">Diga o tempo e o seu ganho por hora para ver quanto a sessão deve render.</p>}
            <p className="mt-1.5 text-sm text-fg-subtle">Projeção proporcional: se o ritmo cair, o valor cai junto.</p>
          </div>
        </div>
        <div className="card p-5">
          <p className="label text-gold mb-2">Plano da sessão</p>
          {plano.validas.length === 0 && plano.jaFeitas.length === 0 ? (
            <><p className="text-fg-muted">Seu plano está vazio. Escolha o que fazer em <strong className="text-fg">O que rende mais</strong> e as recompensas se somam aqui.</p>
              <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => setAba("rende")}>Escolher atividades<Icon name="arrow" size={15} /></button></>
          ) : (
            <>
              <ul className="flex flex-col gap-2.5">
                {plano.validas.map(({ atividade: a, plano: p }) => (
                  <li key={a.id} className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-semibold leading-snug"><Link href={a.url} className="hover:text-pink">{a.titulo}</Link></p>
                      <p className="shrink-0 font-display font-black text-gold">até {fmtDinheiro(a.valor)}</p>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                      <label className="text-fg-muted" htmlFor={`min-${a.id}`}>Quanto tempo você leva (min)</label>
                      <input id={`min-${a.id}`} className="field w-24 !min-h-10 !py-1" inputMode="numeric" maxLength={5} defaultValue={p.minutos ?? ""} onChange={(ev) => set({ plano: e.plano.map((x) => (x.id === a.id ? { ...x, minutos: lerMinutos(ev.target.value) } : x)) })} />
                      <button type="button" className="text-fg-subtle underline underline-offset-4 hover:text-fg py-1.5" onClick={() => alternarPlano(a)}>Tirar</button>
                    </div>
                    {minutos !== null && p.minutos !== null && p.minutos > minutos && <p className="mt-2 text-sm text-orange">Não cabe em {fmtTempo(minutos / 60)}: atividade pela metade não paga pela metade.</p>}
                  </li>
                ))}
              </ul>
              {plano.jaFeitas.length > 0 && <p className="mt-3 text-sm text-fg-muted">{plano.jaFeitas.length === 1 ? "1 atividade ficou" : `${plano.jaFeitas.length} atividades ficaram`} fora da soma porque você já fez e é uma vez só: {plano.jaFeitas.map((x) => x.atividade.titulo).join("; ")}.</p>}
              <dl className="mt-4 grid grid-cols-2 gap-2.5" aria-live="polite">
                <Numero rotulo="O plano soma até" valor={fmtDinheiro(plano.teto)} tom="text-gold" />
                <Numero rotulo="Tempo do plano" valor={plano.minutos !== null ? fmtTempo(plano.minutos / 60) : "Falta o tempo"} tom="text-cyan" />
              </dl>
              <p className="mt-3" aria-live="polite">
                {plano.cabe === true && <span className="text-ok">Cabe na sessão{plano.sobra ? `, e sobram ${fmtTempo(plano.sobra / 60)}` : ""}.</span>}
                {plano.cabe === false && <span className="text-orange">Não cabe no tempo que você tem. Tire uma atividade ou jogue mais um pouco.</span>}
                {plano.cabe === null && plano.semTempo > 0 && <span className="text-fg-muted">As fichas não trazem tempo de execução. Diga quanto você leva em cada uma para saber se cabe.</span>}
                {plano.tetoPorHora !== null && <> No seu tempo, isso dá até {fmtDinheiro(plano.tetoPorHora)} por hora.</>}
              </p>
              {r.restante !== null && r.restante > 0 && plano.teto > 0 && <p className="mt-2">Isso cobre {fmtPorcento(Math.min(100, Math.floor((plano.teto / r.restante) * 100)))} do que falta para a sua meta.</p>}
              <p className="mt-2 text-sm text-fg-subtle">A soma usa o maior valor relatado em cada ficha e conta cada lugar uma vez. Não é rota: a ordem e o caminho são com você.</p>
            </>
          )}
        </div>
      </section>

      {/* ---------- O que rende mais ---------- */}
      <section role="tabpanel" id="painel-rende" aria-labelledby="aba-rende" hidden={aba !== "rende"} className="mt-4">
        <div className="card p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div><label className="field-label" htmlFor="rende-cap">Em que capítulo você está?</label>
              <select id="rende-cap" className="field" value={cap} onChange={(ev) => { capituloStore.set(Number(ev.target.value)); track("money_activity_compared", { tool: TOOL, filter: "capitulo" }); }}>
                <option value={0}>Não quero dizer</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Capítulo {n}</option>)}
              </select></div>
            {regioes.length > 0 && <div><label className="field-label" htmlFor="rende-reg">Onde você está?</label>
              <select id="rende-reg" className="field" value={regiao} onChange={(ev) => { setRegiao(ev.target.value); track("money_activity_compared", { tool: TOOL, filter: "regiao", region: ev.target.value }); }}>
                <option value="">Qualquer região</option>{regioes.map((x) => <option key={x.slug} value={x.slug}>{x.nome}</option>)}
              </select></div>}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="O que você quer ver">{OBJETIVOS.map((o) => <button key={o.id} type="button" className="chip" aria-pressed={objetivo === o.id} onClick={() => { setObjetivo(o.id); track("money_activity_compared", { tool: TOOL, filter: o.id }); }}>{o.nome}</button>)}</div>
          <p className="text-sm text-fg-subtle">A ordem é pelo maior valor em dinheiro relatado em cada ficha. As fichas não trazem tempo de execução, então aqui não existe dinheiro por hora inventado.</p>
        </div>
        <p className="mt-4 text-fg-muted" aria-live="polite">{rec.recomendadas.length === 0 ? "Nada do arquivo combina com esses filtros." : `${rec.recomendadas.length} ${rec.recomendadas.length === 1 ? "atividade verificada combina" : "atividades verificadas combinam"} com você.`}</p>
        <ol className="mt-3 grid gap-3 lg:grid-cols-2">
          {rec.recomendadas.map(({ atividade: a, motivo }, i) => (
            <li key={a.id} className={`card p-4 ${i === 0 ? "border-gold/60 lg:col-span-2" : ""}`} data-atividade={a.id}>
              {i === 0 && <p className="label text-gold mb-1.5">Melhor entre as atividades verificadas</p>}
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-extrabold leading-snug"><Link href={a.url} className="hover:text-pink" onClick={() => track("money_recommendation_clicked", { tool: TOOL, entry_id: a.id, position: i + 1 })}>{a.titulo}</Link></h3>
                <p className="shrink-0 font-display text-xl font-black text-gold">até {fmtDinheiro(a.valor)}</p>
              </div>
              <p className="mt-1 text-sm text-fg-subtle flex flex-wrap gap-x-3 gap-y-1">{a.regiaoNome && <span className="inline-flex items-center gap-1"><Icon name="pin" size={14} />{a.regiaoNome}</span>}{a.capitulo > 0 && <span>A partir do capítulo {a.capitulo}</span>}<span>{a.repetivel === true ? "Dá para repetir" : a.repetivel === false ? "Uma vez só" : "Repetição não informada"}</span></p>
              <p className="mt-2 text-[0.95rem]">{motivo}</p>
              {a.recompensa && <p className="mt-1 text-sm text-fg-muted">{a.recompensa}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={a.selo} />
                <button type="button" className="chip" aria-pressed={noPlano(a.id)} onClick={() => alternarPlano(a)}><Icon name={noPlano(a.id) ? "check" : "target"} size={15} />{noPlano(a.id) ? "No plano" : "Pôr no plano"}</button>
                <button type="button" className="abri-btn chip" aria-pressed={feitos.includes(a.id)} onClick={() => feitosStore.toggle(a.id)}><Icon name="check" size={15} />{feitos.includes(a.id) ? "Já fiz" : "Marcar como feito"}</button>
                {a.temCodigo && <Link className="link text-sm py-1.5" href={`${a.url}#codigos`} onClick={() => track("money_safe_integration_clicked", { tool: TOOL, placement: "recomendacao", entry_id: a.id })}>Tem código: ver</Link>}
              </div>
            </li>
          ))}
        </ol>
        {rec.descartadas.length > 0 && (
          <div className="mt-4">
            <button type="button" className="link py-1" aria-expanded={verDescartadas} onClick={() => setVerDescartadas(!verDescartadas)}>{verDescartadas ? "Esconder" : "Ver"} o que ficou de fora ({rec.descartadas.length}) e por quê</button>
            {verDescartadas && <ul className="mt-2 flex flex-col gap-1.5 text-[0.95rem] text-fg-muted">{rec.descartadas.map(({ atividade: a, porque }) => (
              <li key={a.id}><Link href={a.url} className="text-fg hover:text-pink">{a.titulo}</Link>: {porque}{feitos.includes(a.id) && <> <button type="button" className="underline underline-offset-4" onClick={() => feitosStore.toggle(a.id)}>Desmarcar</button></>}</li>
            ))}</ul>}
          </div>
        )}
      </section>

      {/* ---------- Controle ---------- */}
      <section role="tabpanel" id="painel-controle" aria-labelledby="aba-controle" hidden={aba !== "controle"} className="mt-4 grid gap-5 lg:grid-cols-2">
        <Controle e={e} />
        <div className="card p-5">
          <p className="label text-gold mb-3">Minhas metas</p>
          {e.metas.length === 0 ? <p className="text-fg-muted">Nenhuma meta salva. Monte uma na aba <strong className="text-fg">Minha meta</strong> e toque em Salvar esta meta.</p> : (
            <ul className="flex flex-col gap-2.5">
              {e.metas.map((m) => (
                <li key={m.id} className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5">
                  <p className="font-semibold">{m.nome} <span className="text-gold">{fmtDinheiro(m.valor)}</span>{" "}
                    <span className={`badge ${m.situacao === "concluida" ? "tone-ok" : m.situacao === "arquivada" ? "tone-gray" : "tone-cyan"}`}>{m.situacao === "concluida" ? "Concluída" : m.situacao === "arquivada" ? "Arquivada" : e.metaId === m.id ? "Em uso" : "Ativa"}</span></p>
                  <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {m.situacao === "ativa" && <button type="button" className="link py-1" onClick={() => { set({ metaId: m.id, meta: String(m.valor), nomeDaMeta: m.nome }); setAba("meta"); }}>Usar e editar</button>}
                    {m.situacao === "ativa" && <button type="button" className="link py-1" onClick={() => mudarMeta(m, "concluida")}>Concluir</button>}
                    {m.situacao !== "arquivada" ? <button type="button" className="link py-1" onClick={() => mudarMeta(m, "arquivada")}>Arquivar</button> : <button type="button" className="link py-1" onClick={() => mudarMeta(m, "ativa")}>Reativar</button>}
                    <button type="button" className="py-1 text-fg-subtle underline underline-offset-4 hover:text-fg" onClick={() => { if (window.confirm(`Excluir a meta "${m.nome}"?`)) set({ metas: e.metas.filter((x) => x.id !== m.id), metaId: e.metaId === m.id ? null : e.metaId }); }}>Excluir</button>
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-sm text-fg-subtle">O saldo é um só para todas as metas: o mesmo dinheiro não é contado duas vezes.</p>
        </div>
      </section>
    </div>
  );
}

/** Registro manual: o que entrou, o que saiu e quanto tempo levou. É daqui que sai o ganho real por hora. */
function Controle({ e }: { e: EstadoDinheiro }) {
  const [tipo, setTipo] = useState<"receita" | "despesa">("receita");
  const [valor, setValor] = useState(""); const [tempo, setTempo] = useState(""); const [cat, setCat] = useState(CATEGORIAS_DE_GASTO[0]);
  const resumo = resumoDoControle(e.movs);
  const real = ganhoRealPorHora(e.movs);
  const v = lerDinheiro(valor);
  const ajustarSaldo = (delta: number) => String(Math.max(0, (lerDinheiro(e.saldo) ?? 0) + delta));
  const registrar = () => {
    if (!v || v <= 0) return;
    const min = tipo === "receita" ? lerMinutos(tempo) : null;
    dinheiro.set({ movs: [{ id: novoId(), tipo, valor: v, categoria: tipo === "receita" ? "Corre" : cat, ...(min ? { minutos: min } : {}), quando: "" }, ...e.movs].slice(0, 200), saldo: ajustarSaldo(tipo === "receita" ? v : -v) });
    track("money_session_registered", { tool: TOOL, kind: tipo, has_time: Boolean(min) });
    setValor(""); setTempo("");
  };
  const apagar = (id: string) => { const m = e.movs.find((x) => x.id === id); if (!m) return; dinheiro.set({ movs: e.movs.filter((x) => x.id !== id), saldo: ajustarSaldo(m.tipo === "receita" ? -m.valor : m.valor) }); };
  const lucroDoCorre = calcularLucro({ receita: resumo.receitas, despesas: resumo.despesas, minutosExecucao: null });
  return (
    <div className="card p-5 flex flex-col gap-4">
      <p className="label text-cyan">Anotar um corre ou um gasto</p>
      <div className="flex gap-2" role="group" aria-label="Tipo de anotação">
        <button type="button" className="chip" aria-pressed={tipo === "receita"} onClick={() => setTipo("receita")}>Ganhei</button>
        <button type="button" className="chip" aria-pressed={tipo === "despesa"} onClick={() => setTipo("despesa")}>Gastei</button>
      </div>
      <Campo label={tipo === "receita" ? "Quanto entrou?" : "Quanto saiu?"} placeholder="Ex.: 12.000" valor={valor} onChange={setValor} placement="controle" />
      {tipo === "receita" ? <Campo label="Quanto tempo levou? (opcional)" tipo="tempo" placeholder="Ex.: 30" valor={tempo} onChange={setTempo} placement="controle" dica="Com o tempo, o site calcula o seu ganho real por hora." />
        : <div><label className="field-label" htmlFor="ctl-cat">Foi com o quê?</label><select id="ctl-cat" className="field w-full" value={cat} onChange={(ev) => setCat(ev.target.value)}>{CATEGORIAS_DE_GASTO.map((c) => <option key={c}>{c}</option>)}</select></div>}
      <button type="button" className="btn btn-primary btn-sm self-start" disabled={!v || v <= 0} onClick={registrar}>Anotar e atualizar meu saldo</button>
      <p className="text-sm text-fg-subtle">Cada anotação já soma ou desconta do que você tem no bolso. Não digite o mesmo valor lá de novo.</p>

      {e.movs.length > 0 && (
        <div className="border-t border-ink-600 pt-4" aria-live="polite">
          <dl className="grid grid-cols-3 gap-2.5">
            <Numero rotulo="Entrou" valor={fmtDinheiro(resumo.receitas)} tom="text-ok" />
            <Numero rotulo="Saiu" valor={fmtDinheiro(resumo.despesas)} />
            <Numero rotulo={lucroDoCorre.prejuizo ? "Prejuízo" : "Lucro"} valor={fmtDinheiro(resumo.lucro)} tom={lucroDoCorre.prejuizo ? "text-red" : "text-gold"} />
          </dl>
          {lucroDoCorre.prejuizo && <p className="mt-3 text-orange">Você gastou mais do que ganhou. Nesse ritmo a meta se afasta.</p>}
          {real !== null && (
            <p className="mt-3">Seu ganho real: <strong className={real > 0 ? "text-gold" : "text-red"}>{fmtDinheiro(real)} por hora</strong>.{" "}
              {real > 0 && <button type="button" className="link" onClick={() => dinheiro.set({ ganho: String(real) })}>Usar na minha meta</button>}</p>
          )}
          {resumo.gastosPorCategoria.length > 0 && <p className="mt-2 text-sm text-fg-muted">Para onde foi: {resumo.gastosPorCategoria.map(([c, n]) => `${c} ${fmtDinheiro(n)}`).join(" · ")}.</p>}
          <ul className="mt-3 flex flex-col gap-1.5 text-[0.95rem]">
            {e.movs.slice(0, 12).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 border-t border-ink-600 pt-1.5">
                <span><span className={m.tipo === "receita" ? "text-ok" : "text-fg-muted"}>{m.tipo === "receita" ? "+" : "-"} {fmtDinheiro(m.valor)}</span> <span className="text-fg-subtle">{m.categoria}{m.minutos ? `, ${fmtTempo(m.minutos / 60)}` : ""}</span></span>
                <button type="button" className="text-fg-subtle underline underline-offset-4 hover:text-fg py-1" aria-label={`Apagar a anotação de ${fmtDinheiro(m.valor)}`} onClick={() => apagar(m.id)}>Apagar</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * Versão compacta para fichas, categorias e guias. Mesma conta, mesmos dados guardados: o que o leitor digita aqui já aparece na calculadora inteira.
 * Com `valor` (recompensa da ficha), responde "quanto isso me aproxima da meta?".
 */
export function MiniCalculadora({ game, placement, fichaId, valor, context }: { game: string; placement: string; fichaId?: string; valor?: number | null; context?: string }) {
  const e = useEstado();
  const feitos = useFeitos();
  const r = calcularMeta({ saldo: lerDinheiro(e.saldo), meta: lerDinheiro(e.meta), ganhoPorHora: lerDinheiro(e.ganho), minutosPorSessao: lerMinutos(e.minutos) });
  const feita = fichaId ? feitos.includes(fichaId) : false;
  const href = `/${game}/calculadora-de-dinheiro/${fichaId && valor ? `?somar=${encodeURIComponent(fichaId)}` : ""}`;
  return (
    <aside aria-label="Calculadora de dinheiro" className="card border-gold/40 p-5 sm:p-6 max-w-3xl no-print" data-mini-dinheiro>
      <p className="label text-gold inline-flex items-center gap-2"><Icon name="cash" size={16} />Calculadora de dinheiro</p>
      <p className="mt-2 font-display text-xl sm:text-2xl font-extrabold leading-tight">{valor ? "Quanto isso aproxima você da sua meta?" : "Quanto falta para a sua meta?"}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Campo label="Quanto tem no bolso?" placeholder="Ex.: 15.000" valor={e.saldo} onChange={(v) => dinheiro.set({ saldo: v })} placement={placement} />
        <Campo label="Qual é a meta do corre?" placeholder="Ex.: 100.000" valor={e.meta} onChange={(v) => dinheiro.set({ meta: v })} placement={placement} />
      </div>
      <div className="mt-4" aria-live="polite">
        {r.situacao === "sem_meta" ? <p className="text-fg-muted">{valor ? <>Esta ficha registra <strong className="text-gold">até {fmtDinheiro(valor)}</strong>. Diga a sua meta e veja quanto isso pesa.</> : "Diga os dois números e a conta sai na hora."}</p>
          : r.situacao === "atingida" ? <p><strong className="text-ok">Meta batida.</strong>{r.excedente > 0 ? ` Sobram ${fmtDinheiro(r.excedente)}.` : ""}</p>
          : <>
              <p>Faltam <strong className="text-gold">{fmtDinheiro(r.restante ?? 0)}</strong>. Você já tem {fmtPorcento(Math.floor(r.progresso ?? 0))} da meta.</p>
              <div className="mt-2"><Barra pct={r.progressoVisual} /></div>
              {valor && r.restante ? (feita
                ? <p className="mt-2 text-fg-muted">Você já marcou esta como feita: ela não entra de novo na conta.</p>
                : <p className="mt-2">Esta recompensa (até {fmtDinheiro(valor)}) cobre <strong>{fmtPorcento(Math.min(100, Math.floor((valor / r.restante) * 100)))}</strong> do que falta{valor >= r.restante ? ": fecha a meta." : "."}</p>) : null}
              {r.horas !== null && <p className="mt-1 text-fg-muted">No seu ritmo, são {fmtTempo(r.horas)} de jogo.</p>}
            </>}
      </div>
      <p className="mt-3"><Link href={href} className="link inline-flex items-center gap-1.5 py-1" onClick={() => track("article_tool_cta_clicked", { tool: TOOL, placement, context: context ?? fichaId ?? "" })}>{valor ? "Somar ao meu plano na calculadora" : "Abrir a calculadora completa"}<Icon name="arrow" size={15} /></Link></p>
      <p className="mt-1 text-sm text-fg-subtle">Fica só neste aparelho. {valor ? "O valor é o maior relatado na ficha, não uma garantia." : "Estimativa, não promessa."}</p>
    </aside>
  );
}
