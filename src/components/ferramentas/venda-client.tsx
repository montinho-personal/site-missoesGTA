"use client";
import Link from "next/link";
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react";
import { Icon } from "../Icon";
import { EmptyState, StatusBadge } from "../ui";
import { Campo, useEstado as useDinheiro } from "./dinheiro-client";
import { track } from "@/lib/analytics";
import { capitulo as capituloStore, dinheiro, negocios, venda, type EstadoVenda, type NegocioSalvo } from "@/lib/store";
import { calcularMeta, fmtDinheiro, fmtPorcento, fmtTempo, lerDinheiro, lerMinutos } from "@/lib/dinheiro";
import { fmtFaixa, raridadeInfo, type Veiculo } from "@/lib/veiculos";
import {
  CHAVES_DE_CUSTO, calcularVenda, compararReparo, compararVeiculos, compatInfo, compatibilidadeDeVenda, criterioInfo, custoNome, efeitoNoSaldo, impactoNaMeta,
  movimentosDaConclusao, negocioNome, planejarSessao, prioridadeNome, ranquear, resumoDosNegocios, venderOuGuardar,
  type ChaveDeCusto, type CriterioDoRanking, type Prioridade,
} from "@/lib/venda";
import type { VerificationStatus } from "@/lib/types";

const TOOL = "venda";
const sub = (...nomes: string[]) => (cb: () => void) => {
  for (const n of [...nomes, "storage"]) window.addEventListener(n, cb);
  return () => { for (const n of [...nomes, "storage"]) window.removeEventListener(n, cb); };
};
const lerLocal = (k: string, vazio: string) => () => { try { return localStorage.getItem(k) ?? vazio; } catch { return vazio; } };
function useVenda(): EstadoVenda {
  const raw = useSyncExternalStore(sub("gs:venda"), lerLocal("gs:venda", ""), () => "");
  return useMemo(() => venda.ler(raw), [raw]);
}
function useNegocios(): NegocioSalvo[] {
  const raw = useSyncExternalStore(sub("gs:negocios"), lerLocal("gs:negocios", "[]"), () => "[]");
  return useMemo(() => negocios.ler(raw), [raw]);
}
function useCapitulo(): number { return Number(useSyncExternalStore(sub("gs:capitulo"), lerLocal("gs:capitulo", "0"), () => "0")) || 0; }
function useParametros() {
  const raw = useSyncExternalStore(sub("popstate"), () => window.location.search, () => "");
  return useMemo(() => { const p = new URLSearchParams(raw); return { carro: p.get("carro") ?? "", modo: p.get("modo") ?? "" }; }, [raw]);
}
let comecou = false;
const marcarInicio = (placement: string) => () => { if (!comecou) { comecou = true; track("vehicle_sale_calculator_started", { tool: TOOL, placement }); } };
const medidos = new Set<string>();
/** Um aviso por tipo de resultado em cada visita. Nenhum valor digitado vai junto. */
const medirUmaVez = (chave: string, fn: () => void) => { if (!medidos.has(chave)) { medidos.add(chave); fn(); } };
const novoId = () => Math.random().toString(36).slice(2, 10);

/** De onde veio o número que está no campo. O jogador sempre pode trocar. */
function Origem({ v, editada }: { v: Veiculo | null; editada: boolean }) {
  if (editada || !v?.venda) return <p className="mt-1.5 text-sm text-fg-subtle inline-flex items-center gap-1.5"><Icon name="user" size={14} />Valor informado por você. É uma simulação.</p>;
  return <p className="mt-1.5 text-sm text-cyan inline-flex items-start gap-1.5"><Icon name="file" size={14} className="mt-1 shrink-0" /><span>Preenchido pela ficha: {fmtFaixa(v.venda, fmtDinheiro)}{v.venda.para ? `, com ${v.venda.para}` : ""}. {v.venda.umaFonte ? "Vem de uma fonte só." : "Valor relatado."} Pode mudar com o estado do carro.</span></p>;
}

function Linha({ rotulo, valor, tom, dica }: { rotulo: string; valor: string; tom?: "ok" | "red" | "gold"; dica?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 border-b border-ink-600 last:border-0">
      <dt className="text-fg-muted">{rotulo}{dica && <span className="block text-xs text-fg-subtle">{dica}</span>}</dt>
      <dd className={`font-display font-black text-lg whitespace-nowrap ${tom === "ok" ? "text-ok" : tom === "red" ? "text-red" : tom === "gold" ? "text-gold" : ""}`}>{valor}</dd>
    </div>
  );
}

/** A conta da venda, com os campos que o jogador preencheu. Usada na calculadora inteira e na versão compacta das fichas. */
function useConta(e: EstadoVenda) {
  return useMemo(() => calcularVenda({
    venda: lerDinheiro(e.venda), semCustos: e.semCustos, minutos: lerMinutos(e.minutos),
    custos: Object.fromEntries(CHAVES_DE_CUSTO.map((k) => [k, { valor: lerDinheiro(e.custos[k].valor), jaPago: e.custos[k].jaPago }])),
  }), [e]);
}
const sinal = (n: number) => (n < 0 ? "red" : "ok") as "red" | "ok";

function Resultado({ e, game }: { e: EstadoVenda; game: string }) {
  const r = useConta(e);
  const d = useDinheiro();
  const meta = calcularMeta({ saldo: lerDinheiro(d.saldo), meta: lerDinheiro(d.meta), ganhoPorHora: null, minutosPorSessao: null });
  const impacto = impactoNaMeta(r.liquidoFuturo, meta.restante);
  useEffect(() => { if (r.situacao === "completo") medirUmaVez("conta", () => track("vehicle_sale_calculation_completed", { tool: TOOL, has_vehicle: Boolean(e.carro), manual: e.vendaEditada || !e.carro, loss: r.prejuizo })); }, [r.situacao, r.prejuizo, e.carro, e.vendaEditada]);
  if (r.situacao === "sem_venda") return <p className="text-fg-muted">Escolha a nave ou diga por quanto ela vende. A conta aparece aqui, na hora.</p>;
  if (r.situacao === "parcial") return (
    <div className="flex flex-col gap-3">
      <dl><Linha rotulo="Receita da venda" valor={fmtDinheiro(r.receita ?? 0)} tom="gold" /></dl>
      <p role="status" className="rounded-lg border border-orange/50 bg-orange/5 px-3.5 py-2.5"><strong>Conta pela metade.</strong> Você ainda não disse os custos, e custo em branco não é custo zero. Preencha o que gastou ou marque que esse corre não teve custo.</p>
    </div>
  );
  const temPassado = (r.custoJaPago ?? 0) > 0;
  return (
    <div className="flex flex-col gap-3">
      <p className={`font-display text-xl font-extrabold ${r.prejuizo ? "text-red" : "text-ok"}`}>{r.prejuizo ? "A nave é bonita. O resultado, nem tanto." : "Esse corre fechou no verde."}</p>
      <dl>
        <Linha rotulo="Receita da venda" valor={fmtDinheiro(r.receita ?? 0)} />
        <Linha rotulo="Custos que ainda vão sair" valor={`- ${fmtDinheiro(r.custoFuturo ?? 0)}`} tom={(r.custoFuturo ?? 0) > 0 ? "red" : undefined} />
        <Linha rotulo="Entra no seu bolso agora" dica="Receita menos o que ainda falta gastar." valor={fmtDinheiro(r.liquidoFuturo ?? 0)} tom={sinal(r.liquidoFuturo ?? 0)} />
        {temPassado && <Linha rotulo="Custos que você já pagou" valor={`- ${fmtDinheiro(r.custoJaPago ?? 0)}`} tom="red" />}
        {temPassado && <Linha rotulo="Resultado da operação inteira" dica="Receita menos tudo o que esse carro custou." valor={fmtDinheiro(r.historico ?? 0)} tom={sinal(r.historico ?? 0)} />}
        <Linha rotulo="Margem de lucro" valor={r.margem === null ? "Não se aplica" : fmtPorcento(r.margem)} />
        {r.retorno !== null && <Linha rotulo="Retorno sobre o custo" valor={fmtPorcento(r.retorno)} />}
        {(r.equilibrio ?? 0) > 0 && <Linha rotulo="Vender por menos que isso é prejuízo" valor={fmtDinheiro(r.equilibrio ?? 0)} />}
        <Linha rotulo="Lucro por hora" valor={r.porHora === null ? "Diga o tempo do corre" : fmtDinheiro(r.porHora)} tom={r.porHora === null ? undefined : sinal(r.porHora)} />
      </dl>
      {temPassado && <p className="text-sm text-fg-muted">O que já foi pago não volta, venda você ou não. Para decidir o que fazer agora, olhe o que <strong className="text-fg">entra no bolso agora</strong>. O resultado da operação inteira mostra se o corre todo valeu.</p>}
      {impacto ? (
        <p className="rounded-lg border border-gold/40 bg-gold/5 px-3.5 py-2.5">{impacto.fecha ? <>Essa venda <strong>fecha a sua meta</strong>.</> : <>Essa venda cobre <strong>{fmtPorcento(impacto.porcento)}</strong> dos {fmtDinheiro(meta.restante ?? 0)} que faltam para a sua meta.</>}{impacto.operacoesTeoricas && impacto.operacoesTeoricas > 1 ? ` Seriam ${impacto.operacoesTeoricas} vendas iguais a esta, na teoria: nenhum carro raro se repete à vontade.` : ""}</p>
      ) : (
        <p className="text-sm text-fg-muted">Quer saber quanto isso pesa na sua meta? <Link className="link" href={`/${game}/calculadora-de-dinheiro/`} onClick={() => track("money_calculator_clicked", { tool: TOOL, placement: "resultado" })}>Diga a meta na calculadora de dinheiro</Link> e a resposta aparece aqui.</p>
      )}
      <p className="text-sm text-fg-subtle">Simulação com os números que estão na tela. Não é promessa de lucro: o jogo pode pagar diferente.</p>
    </div>
  );
}

function SeletorDeCarro({ veiculos, e, placement }: { veiculos: Veiculo[]; e: EstadoVenda; placement: string }) {
  const id = useId();
  const comVenda = veiculos.filter((v) => v.venda).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const semVenda = veiculos.filter((v) => !v.venda).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const escolher = (idV: string) => {
    const v = veiculos.find((x) => x.id === idV) ?? null;
    venda.set({ carro: v?.id ?? null, venda: v?.venda ? String(v.venda.max) : "", vendaEditada: false });
    if (v) track("vehicle_sale_vehicle_selected", { tool: TOOL, vehicle_id: v.id, has_price: Boolean(v.venda), placement });
  };
  return (
    <div>
      <label className="field-label" htmlFor={id}>Qual é a nave?</label>
      <select id={id} className="field w-full" value={e.carro ?? ""} onChange={(ev) => escolher(ev.target.value)}>
        <option value="">Outro carro (eu digo o valor)</option>
        <optgroup label="Com valor de venda nas fichas">{comVenda.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}</optgroup>
        <optgroup label="Sem valor de venda: simule com o seu">{semVenda.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}</optgroup>
      </select>
    </div>
  );
}

function Compat({ v, game }: { v: Veiculo; game: string }) {
  const c = compatibilidadeDeVenda(v);
  useEffect(() => { track("vehicle_sale_compatibility_checked", { tool: TOOL, vehicle_id: v.id, state: c.estado }); }, [v.id, c.estado]);
  return (
    <div className="rounded-lg border border-ink-600 bg-ink-900/60 p-3.5 text-[0.95rem]">
      <p className="flex flex-wrap items-center gap-2"><span className={`badge tone-${compatInfo[c.estado].tom}`}>{compatInfo[c.estado].nome}</span><StatusBadge status={v.selo} /></p>
      <p className="mt-2 text-fg-muted">{c.texto}</p>
      {c.condicoes.length > 0 && <ul className="mt-1.5 list-disc pl-5 text-fg-muted">{c.condicoes.map((x) => <li key={x}>{x}</li>)}</ul>}
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        <Link className="link" href={v.url} onClick={() => track("vehicle_locator_clicked", { tool: TOOL, vehicle_id: v.id, placement: "compatibilidade" })}>Ver onde encontrar e as fontes</Link>
        <Link className="text-fg-subtle underline underline-offset-4 hover:text-fg" href={`/enviar-descoberta/?tipo=correcao&assunto=venda&ref=${v.ficha}`} onClick={() => track("vehicle_sale_report_submitted", { tool: TOOL, vehicle_id: v.id })}>Vendeu por outro valor? Manda pra gente</Link>
        <Link className="text-fg-subtle underline underline-offset-4 hover:text-fg" href={`/${game}/carros-raros/`}>Todos os carros raros</Link>
      </p>
    </div>
  );
}

type Modo = "lucro" | "reparo" | "ranking" | "guardar" | "onde" | "negocios";
const MODOS: { id: Modo; nome: string; icone: string }[] = [
  { id: "lucro", nome: "Quanto sobra?", icone: "cash" }, { id: "reparo", nome: "Consertar ou vender?", icone: "tool" }, { id: "ranking", nome: "Qual rende mais?", icone: "star" },
  { id: "guardar", nome: "Vender ou guardar?", icone: "car" }, { id: "onde", nome: "Onde vender?", icone: "pin" }, { id: "negocios", nome: "Meus negócios", icone: "file" },
];
export interface CompradorNaTela { id: string; nome: string; tipo: string; onde: string; quando: string; compra: string; notas: string[]; naoSabemos: string[]; fichas: { titulo: string; url: string; selo: VerificationStatus }[] }

export function CalculadoraDeVenda({ veiculos, compradores, game, regioes }: { veiculos: Veiculo[]; compradores: CompradorNaTela[]; game: string; regioes: { slug: string; nome: string }[] }) {
  const e = useVenda();
  const par = useParametros();
  const cap = useCapitulo();
  const lista = useNegocios();
  const d = useDinheiro();
  const id = useId();
  const [modoEscolhido, setModo] = useState<Modo | null>(null);
  const modo: Modo = modoEscolhido ?? (MODOS.find((m) => m.id === par.modo)?.id ?? "lucro");
  const [avancado, setAvancado] = useState(false);
  const [criterio, setCriterio] = useState<CriterioDoRanking>("venda");
  const [regiao, setRegiao] = useState("");
  const [marcados, setMarcados] = useState<string[]>([]);
  const [prioridade, setPrioridade] = useState<Prioridade>("dinheiro");
  const [concluindo, setConcluindo] = useState<{ id: string; valor: string } | null>(null);
  const [tempoDaSessao, setTempoDaSessao] = useState("");
  const [salvou, setSalvou] = useState(false);
  const P = "calculadora";
  const comecar = marcarInicio(P);
  const set = (patch: Partial<EstadoVenda>) => venda.set(patch);
  const carro = veiculos.find((v) => v.id === e.carro) ?? null;
  const conta = useConta(e);

  // ?carro=<id>: é assim que o radar de carros raros e as fichas mandam um veículo para cá, já com o valor da ficha.
  useEffect(() => {
    const v = veiculos.find((x) => x.id === par.carro);
    if (!v) return;
    if (venda.get().carro !== v.id) { venda.set({ carro: v.id, venda: v.venda ? String(v.venda.max) : "", vendaEditada: false }); track("vehicle_sale_vehicle_selected", { tool: TOOL, vehicle_id: v.id, has_price: Boolean(v.venda), placement: "link" }); }
    const p = new URLSearchParams(window.location.search); p.delete("carro");
    window.history.replaceState(null, "", `${window.location.pathname}${p.size ? `?${p}` : ""}`);
  }, [par.carro, veiculos]);

  const trocarModo = (m: Modo) => {
    setModo(m);
    if (m === "ranking") track("vehicle_sale_ranking_viewed", { tool: TOOL, criterion: criterio });
    if (m === "onde") track("vehicle_sale_location_viewed", { tool: TOOL });
    if (m === "guardar") track("vehicle_sell_or_keep_compared", { tool: TOOL, priority: prioridade, has_vehicle: Boolean(carro) });
    const p = new URLSearchParams(window.location.search); if (m === "lucro") p.delete("modo"); else p.set("modo", m);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${p.size ? `?${p}` : ""}`);
  };
  const setCusto = (k: ChaveDeCusto, patch: Partial<{ valor: string; jaPago: boolean }>) => set({ custos: { ...e.custos, [k]: { ...e.custos[k], ...patch } }, semCustos: false });
  const mudarVenda = (v: string) => { set({ venda: v, vendaEditada: true }); medirUmaVez("manual", () => track("vehicle_sale_manual_values_used", { tool: TOOL, placement: P })); };

  // Consertar ou vender direto
  const rep = compararReparo({ vendaAtual: lerDinheiro(e.vendaAtual), vendaReparado: lerDinheiro(e.vendaReparado), custoReparo: lerDinheiro(e.custoReparo), minutosReparo: lerMinutos(e.minutosReparo) });
  useEffect(() => { if (rep.veredito !== "insuficiente") medirUmaVez("reparo", () => track("vehicle_repair_simulation_completed", { tool: TOOL, verdict: rep.veredito })); }, [rep.veredito]);

  // Ranking e comparação
  const ranking = useMemo(() => ranquear(veiculos, criterio, { regiao: regiao || null, capitulo: cap }), [veiculos, criterio, regiao, cap]);
  const comparados = marcados.map((m) => veiculos.find((v) => v.id === m)).filter((v): v is Veiculo => Boolean(v));
  const indicadores = comparados.length >= 2 ? compararVeiculos(comparados) : [];
  useEffect(() => { if (comparados.length >= 2) medirUmaVez(`comp${comparados.length}`, () => track("vehicle_sale_comparison_completed", { tool: TOOL, vehicles: comparados.length })); }, [comparados.length]);
  const marcar = (idV: string) => setMarcados(marcados.includes(idV) ? marcados.filter((x) => x !== idV) : marcados.length >= 4 ? marcados : [...marcados, idV]);
  const simular = (v: Veiculo) => { venda.set({ carro: v.id, venda: v.venda ? String(v.venda.max) : "", vendaEditada: false }); track("vehicle_sale_vehicle_selected", { tool: TOOL, vehicle_id: v.id, has_price: Boolean(v.venda), placement: "ranking" }); trocarModo("lucro"); };

  // Negócios
  const guardarNegocio = () => {
    if (conta.situacao !== "completo" || conta.receita === null) return;
    const n: NegocioSalvo = { id: novoId(), veiculoId: carro?.id ?? null, nome: carro?.nome ?? "Carro sem nome", venda: conta.receita, custosFuturos: conta.custoFuturo ?? 0, custosJaPagos: conta.custoJaPago ?? 0, minutos: lerMinutos(e.minutos), situacao: "planejada", recebido: null };
    negocios.salvar([n, ...lista]); setSalvou(true);
    track("vehicle_sale_simulation_saved", { tool: TOOL, has_vehicle: Boolean(carro) });
  };
  const mudarNegocio = (idN: string, patch: Partial<NegocioSalvo>) => negocios.salvar(lista.map((n) => (n.id === idN ? { ...n, ...patch } : n)));
  const concluir = (n: NegocioSalvo, texto: string) => {
    const recebido = lerDinheiro(texto);
    if (recebido === null || recebido < 0) return;
    // Lança no controle da calculadora de dinheiro. Os ids saem do id do negócio: confirmar de novo não lança nada (venda.ts).
    const atual = dinheiro.get();
    const novos = movimentosDaConclusao(n, recebido, atual.movs);
    if (novos.length) dinheiro.set({ movs: [...novos, ...atual.movs].slice(0, 200), saldo: atual.saldo.trim() === "" ? atual.saldo : String(Math.max(0, (lerDinheiro(atual.saldo) ?? 0) + efeitoNoSaldo(novos))) });
    mudarNegocio(n.id, { situacao: "concluida", recebido }); setConcluindo(null);
    track("vehicle_transaction_registered", { tool: TOOL, has_vehicle: Boolean(n.veiculoId), profit: recebido - n.custosFuturos - n.custosJaPagos >= 0 });
    track("vehicle_sale_goal_linked", { tool: TOOL, has_goal: Boolean(lerDinheiro(atual.meta)) });
  };
  /** Tira do controle de dinheiro os lançamentos de um negócio e devolve o saldo ao que era. */
  const tirarLancamentos = (n: NegocioSalvo) => {
    const atual = dinheiro.get(); const dele = atual.movs.filter((m) => m.id.startsWith(`neg:${n.id}:`));
    if (dele.length) dinheiro.set({ movs: atual.movs.filter((m) => !m.id.startsWith(`neg:${n.id}:`)), saldo: atual.saldo.trim() === "" ? atual.saldo : String(Math.max(0, (lerDinheiro(atual.saldo) ?? 0) - efeitoNoSaldo(dele))) });
  };
  /** Errou o valor? Desfaz a venda: os lançamentos saem do controle e o negócio volta a ficar em andamento. */
  const desfazer = (n: NegocioSalvo) => { tirarLancamentos(n); mudarNegocio(n.id, { situacao: "iniciada", recebido: null }); };
  const excluir = (n: NegocioSalvo) => {
    if (!window.confirm(`Excluir o negócio "${n.nome}"?${n.situacao === "concluida" ? " Os lançamentos dele saem do seu controle de dinheiro." : ""}`)) return;
    tirarLancamentos(n);
    negocios.salvar(lista.filter((x) => x.id !== n.id));
  };
  const resumo = resumoDosNegocios(lista);
  const abertos = lista.filter((n) => n.situacao === "planejada" || n.situacao === "iniciada");
  const sessao = planejarSessao(abertos, lerMinutos(tempoDaSessao));
  const metaDoJogador = calcularMeta({ saldo: lerDinheiro(d.saldo), meta: lerDinheiro(d.meta), ganhoPorHora: null, minutosPorSessao: null });
  const decisao = venderOuGuardar(carro, conta.liquidoFuturo ?? (conta.situacao === "parcial" ? null : conta.receita), prioridade, fmtDinheiro);
  const exportar = () => {
    const linhas = [["Veículo", "Situação", "Venda esperada", "Recebido", "Custos a pagar", "Custos já pagos", "Minutos"], ...lista.map((n) => [n.nome, negocioNome[n.situacao], n.venda, n.recebido ?? "", n.custosFuturos, n.custosJaPagos, n.minutos ?? ""])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([linhas.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n")], { type: "text/csv;charset=utf-8" }));
    a.download = "meus-negocios-gta6.csv"; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div role="tablist" aria-label="O que você quer saber" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {MODOS.map((m) => <button key={m.id} type="button" role="tab" id={`${id}-aba-${m.id}`} aria-selected={modo === m.id} aria-controls={`${id}-painel`} className="chip shrink-0" onClick={() => trocarModo(m.id)}><Icon name={m.icone} size={16} />{m.nome}{m.id === "negocios" && lista.length > 0 && <span className="opacity-70 text-xs">{lista.length}</span>}</button>)}
      </div>

      <div id={`${id}-painel`} role="tabpanel" aria-labelledby={`${id}-aba-${modo}`} className="mt-4" data-modo={modo}>
        {modo === "lucro" && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="card p-4 sm:p-5 flex flex-col gap-4">
              <SeletorDeCarro veiculos={veiculos} e={e} placement={P} />
              <div>
                <Campo label="Quanto vale essa nave?" placeholder="Ex.: 15.000" valor={e.venda} onChange={mudarVenda} placement={P} aoComecar={comecar} />
                <Origem v={carro} editada={e.vendaEditada} />
              </div>
              {!avancado && <Campo label="Quanto ainda vai gastar para vender?" placeholder="Ex.: 500" dica="Conserto, taxa, o que ainda falta pagar." valor={e.custos.outras.valor} onChange={(v) => setCusto("outras", { valor: v })} placement={P} aoComecar={comecar} />}
              <label className="inline-flex items-center gap-2.5"><input type="checkbox" className="size-5 accent-pink" checked={e.semCustos} onChange={(ev) => set({ semCustos: ev.target.checked })} />Esse corre não teve nem vai ter custo</label>
              <button type="button" className="link self-start py-1" aria-expanded={avancado} onClick={() => setAvancado(!avancado)}>{avancado ? "Esconder o modo avançado" : "Modo avançado: separar os custos e contar o tempo"}</button>
              {avancado && (
                <div className="flex flex-col gap-4">
                  {CHAVES_DE_CUSTO.map((k) => (
                    <div key={k}>
                      <Campo label={k === "aquisicao" ? "Quanto você já gastou nela?" : k === "reparo" ? "Vai dar um talento na máquina? Quanto custa?" : custoNome[k]} placeholder="Deixe em branco se não sabe" valor={e.custos[k].valor} onChange={(v) => setCusto(k, { valor: v })} placement={P} aoComecar={comecar} />
                      <label className="mt-1.5 inline-flex items-center gap-2 text-sm text-fg-muted"><input type="checkbox" className="size-4 accent-pink" checked={e.custos[k].jaPago} onChange={(ev) => setCusto(k, { jaPago: ev.target.checked })} />Já paguei isso</label>
                    </div>
                  ))}
                  <Campo label="Quanto tempo levou esse corre?" tipo="tempo" placeholder="Ex.: 20 ou 1h30" dica="Some achar, levar, consertar e vender. Sem tempo, não há lucro por hora." valor={e.minutos} onChange={(v) => set({ minutos: v })} placement={P} aoComecar={comecar} />
                </div>
              )}
              <button type="button" className="text-fg-subtle underline underline-offset-4 hover:text-fg self-start py-1" onClick={() => { venda.limpar(); setSalvou(false); }}>Limpar a simulação</button>
            </div>
            <div className="flex flex-col gap-4">
              <div className="card border-gold/40 p-5" aria-live="polite">
                <p className="label text-gold mb-3">{carro ? carro.nome : "Sua simulação"}</p>
                <Resultado e={e} game={game} />
                {conta.situacao === "completo" && (
                  <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <button type="button" className="btn btn-primary btn-sm" disabled={salvou} onClick={guardarNegocio}>{salvou ? "Guardado em Meus negócios" : "Guardar como negócio planejado"}</button>
                    <button type="button" className="link py-1" onClick={() => trocarModo("guardar")}>Guardar ou passar pra frente?</button>
                  </p>
                )}
              </div>
              {carro && <Compat v={carro} game={game} />}
              {carro?.registro && <p className="text-sm text-fg-muted">Para ficar com {carro.nome}, o registro relatado é de <strong className="text-fg">{fmtFaixa(carro.registro, fmtDinheiro)}</strong>. Nenhuma ficha diz que é preciso registrar antes de vender: por isso o registro não entra sozinho nos custos.</p>}
            </div>
          </div>
        )}

        {modo === "reparo" && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="card p-4 sm:p-5 flex flex-col gap-4">
              <p className="text-fg-muted">As fichas dizem que o valor muda com o estado do carro, mas nenhuma dá a fórmula. Por isso os três números são seus: olhe a oferta no jogo com o carro batido e compare.</p>
              <Campo label="Quanto pagam por ela do jeito que está?" placeholder="Ex.: 10.000" valor={e.vendaAtual} onChange={(v) => set({ vendaAtual: v })} placement="reparo" aoComecar={comecar} />
              <Campo label="Quanto pagariam por ela consertada?" placeholder="Ex.: 15.000" valor={e.vendaReparado} onChange={(v) => set({ vendaReparado: v })} placement="reparo" aoComecar={comecar} />
              <Campo label="Quanto custa colocar ela em condições de venda?" placeholder="Ex.: 2.000" valor={e.custoReparo} onChange={(v) => set({ custoReparo: v })} placement="reparo" aoComecar={comecar} />
              <Campo label="Quanto tempo leva o conserto? (opcional)" tipo="tempo" placeholder="Ex.: 10" valor={e.minutosReparo} onChange={(v) => set({ minutosReparo: v })} placement="reparo" aoComecar={comecar} />
            </div>
            <div className="card border-gold/40 p-5" aria-live="polite">
              <p className="label text-gold mb-3">Consertar ou vender direto</p>
              {rep.veredito === "insuficiente" ? <p className="text-fg-muted">Ainda faltam números para dizer qual opção rende mais. Preencha os três primeiros campos.</p> : (
                <div className="flex flex-col gap-3">
                  <p className={`font-display text-xl font-extrabold ${rep.veredito === "consertar" ? "text-ok" : rep.veredito === "direto" ? "text-orange" : ""}`}>
                    {rep.veredito === "consertar" ? "Dar um talento nessa máquina compensa, pelos valores da sua simulação." : rep.veredito === "direto" ? "Consertar agora custa mais do que o retorno a mais. Vender do jeito que está rende melhor." : "Tanto faz: o conserto não muda o que sobra no bolso."}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className={`rounded-lg border p-3.5 ${rep.veredito === "direto" ? "border-ok" : "border-ink-600"}`}><p className="label text-fg-subtle">Vender do jeito que está</p><p className="mt-1 font-display font-black text-2xl">{fmtDinheiro(rep.direta ?? 0)}</p>{rep.veredito === "direto" && <p className="text-sm text-ok inline-flex items-center gap-1"><Icon name="check" size={14} />Rende mais</p>}</div>
                    <div className={`rounded-lg border p-3.5 ${rep.veredito === "consertar" ? "border-ok" : "border-ink-600"}`}><p className="label text-fg-subtle">Consertar e vender</p><p className="mt-1 font-display font-black text-2xl">{fmtDinheiro(rep.reparado ?? 0)}</p>{rep.veredito === "consertar" && <p className="text-sm text-ok inline-flex items-center gap-1"><Icon name="check" size={14} />Rende mais</p>}</div>
                  </div>
                  <dl>
                    <Linha rotulo="Diferença a favor do conserto" valor={fmtDinheiro(rep.incremental ?? 0)} tom={(rep.incremental ?? 0) === 0 ? undefined : sinal(rep.incremental ?? 0)} />
                    <Linha rotulo="O conserto compensa até custar" dica="Acima disso, vender direto rende mais." valor={fmtDinheiro(rep.reparoMaximo ?? 0)} />
                    {rep.porHoraDoReparo !== null && <Linha rotulo="O tempo do conserto rende, por hora" valor={fmtDinheiro(rep.porHoraDoReparo)} />}
                  </dl>
                  <p className="text-sm text-fg-subtle">Só entra o que ainda vai acontecer. O que você já gastou no carro não muda esta decisão.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {modo === "ranking" && (
          <div>
            <div className="card p-4 sm:p-5 flex flex-col gap-4">
              <fieldset><legend className="label text-fg-subtle mb-2">Ordenar por</legend>
                <div className="flex flex-wrap gap-2">{(Object.keys(criterioInfo) as CriterioDoRanking[]).map((c) => <button key={c} type="button" className="chip" aria-pressed={criterio === c} onClick={() => { setCriterio(c); track("vehicle_sale_ranking_viewed", { tool: TOOL, criterion: c }); }}>{criterioInfo[c].nome}</button>)}</div>
                <p className="field-hint">{criterioInfo[criterio].explica}</p>
              </fieldset>
              {regioes.length > 1 && (
                <fieldset><legend className="label text-fg-subtle mb-2">Em que parte do mapa você está?</legend>
                  <div className="flex flex-wrap gap-2">{regioes.map((r) => <button key={r.slug} type="button" className="chip" aria-pressed={regiao === r.slug} onClick={() => setRegiao(regiao === r.slug ? "" : r.slug)}>{r.nome}</button>)}</div>
                </fieldset>
              )}
              {cap > 0 && <p className="text-sm text-fg-muted">Mostrando só o que abre até o capítulo {cap}. <button type="button" className="link" onClick={() => capituloStore.set(0)}>Mostrar tudo</button></p>}
              <p className="text-sm text-fg-subtle">São os {ranking.length} veículos com valor de venda nas fichas, não todos os do jogo. Lucro por hora não entra: nenhuma ficha dá o tempo de cada corre. Marque de dois a quatro para comparar.</p>
            </div>
            {indicadores.length > 0 && (
              <div className="card border-gold/40 p-4 sm:p-5 mt-4" aria-live="polite">
                <p className="label text-gold mb-3">Comparando {comparados.length} veículos</p>
                <div className="flex flex-col gap-4">
                  {indicadores.map((ind) => (
                    <div key={ind.id}>
                      <p className="font-semibold">{ind.nome} <span className="text-sm font-normal text-fg-subtle">({ind.melhorE === "maior" ? "quanto maior, melhor" : "quanto menor, melhor"})</span></p>
                      <ul className="mt-1.5 flex flex-col gap-1">
                        {comparados.map((v, i) => <li key={v.id} className="flex items-baseline justify-between gap-3 text-[0.95rem]"><span className="min-w-0 truncate">{v.nome}</span><span className={`whitespace-nowrap font-display font-bold ${ind.melhores.includes(i) ? "text-ok" : ind.valores[i] === null ? "text-fg-subtle font-normal" : ""}`}>{ind.valores[i] === null ? "a ficha não diz" : ind.id === "capitulo" ? (ind.valores[i] === 0 ? "sem capítulo" : `cap. ${ind.valores[i]}`) : fmtDinheiro(ind.valores[i]!)}{ind.melhores.includes(i) && <span className="sr-only"> (melhor)</span>}{ind.melhores.includes(i) && <Icon name="check" size={14} className="inline ml-1" />}</span></li>)}
                      </ul>
                      {ind.comparaveis < 2 && <p className="text-sm text-fg-subtle mt-1">Não dá para comparar este indicador: falta dado em quase todos.</p>}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-sm text-fg-subtle">Não existe nota única: cada linha mede uma coisa. Venda menos registro mostra se vender rende mais do que custaria ficar com o carro.</p>
              </div>
            )}
            {ranking.length === 0 ? <div className="mt-4"><EmptyState title="Nenhum veículo com valor de venda nesse recorte"><p>Tire a região ou o capítulo. O que falta aqui é dado, não carro.</p></EmptyState></div> : (
              <ol className="mt-4 grid gap-3 lg:grid-cols-2">
                {ranking.map((v, i) => { const c = compatibilidadeDeVenda(v); return (
                  <li key={v.id} className="card p-4" data-ranking={v.id}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-display text-lg font-extrabold leading-snug"><span className="text-pink mr-2">{i + 1}.</span>{v.nome}</p>
                      <p className="font-display font-black text-xl text-gold whitespace-nowrap">{fmtFaixa(v.venda!, fmtDinheiro)}</p>
                    </div>
                    <p className="mt-1 text-sm text-fg-subtle">{[v.regiaoNome, v.capitulo > 0 ? `capítulo ${v.capitulo}` : null, v.venda!.para ? `com ${v.venda!.para}` : null, v.registro ? `registro ${fmtFaixa(v.registro, fmtDinheiro)}` : null].filter(Boolean).join(" · ")}</p>
                    <p className="mt-2 flex flex-wrap gap-2"><span className={`badge tone-${compatInfo[c.estado].tom}`}>{compatInfo[c.estado].nome}</span><span className={`badge tone-${raridadeInfo[v.raridade].tom}`}>{raridadeInfo[v.raridade].nome}</span></p>
                    <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.95rem]">
                      <button type="button" className="link py-1" onClick={() => simular(v)}>Simular a venda</button>
                      <Link className="link py-1" href={v.url} onClick={() => track("vehicle_locator_clicked", { tool: TOOL, vehicle_id: v.id, placement: "ranking" })}>Ver onde encontrar</Link>
                      <label className="inline-flex items-center gap-2 text-fg-muted"><input type="checkbox" className="size-4 accent-pink" checked={marcados.includes(v.id)} disabled={!marcados.includes(v.id) && marcados.length >= 4} onChange={() => marcar(v.id)} />Comparar</label>
                    </p>
                  </li>
                ); })}
              </ol>
            )}
          </div>
        )}

        {modo === "guardar" && (
          <div className="flex flex-col gap-4">
            <div className="card p-4 sm:p-5 flex flex-col gap-4">
              <SeletorDeCarro veiculos={veiculos} e={e} placement="guardar" />
              <fieldset><legend className="label text-fg-subtle mb-2">O que pesa mais para você?</legend>
                <div className="flex flex-wrap gap-2">{(Object.keys(prioridadeNome) as Prioridade[]).map((p) => <button key={p} type="button" className="chip" aria-pressed={prioridade === p} onClick={() => { setPrioridade(p); track("vehicle_sell_or_keep_compared", { tool: TOOL, priority: p, has_vehicle: Boolean(carro) }); }}>{prioridadeNome[p]}</button>)}</div>
              </fieldset>
            </div>
            <div className="grid gap-4 sm:grid-cols-2" aria-live="polite">
              <div className="card p-4 sm:p-5"><p className="label text-ok mb-2 inline-flex items-center gap-2"><Icon name="cash" size={16} />Vender</p><ul className="flex flex-col gap-2 list-disc pl-5 text-[0.97rem]">{decisao.vender.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div className="card p-4 sm:p-5"><p className="label text-violet mb-2 inline-flex items-center gap-2"><Icon name="car" size={16} />Guardar</p><ul className="flex flex-col gap-2 list-disc pl-5 text-[0.97rem]">{decisao.guardar.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
            <p className="card border-gold/40 p-4 sm:p-5">{decisao.leitura} <span className="text-fg-muted">A decisão é sua: guardar um carro não depende só do retorno em dinheiro.</span></p>
            {conta.situacao !== "completo" && <p className="text-sm text-fg-muted">Para ver quanto entra no bolso, <button type="button" className="link" onClick={() => trocarModo("lucro")}>faça a conta da venda</button>.</p>}
          </div>
        )}

        {modo === "onde" && (
          <div>
            <p className="text-fg-muted max-w-3xl">Estes são os compradores que as fichas do arquivo citam. Não é a lista completa do jogo, e não tem coordenada inventada: o caminho está em cada ficha.</p>
            <ul className="mt-4 grid gap-4 lg:grid-cols-3">
              {compradores.map((c) => (
                <li key={c.id} className="card p-4 sm:p-5 flex flex-col gap-2.5" data-comprador={c.id}>
                  <p className="label text-gold">{c.tipo}</p>
                  <p className="font-display text-xl font-extrabold">{c.nome}</p>
                  <p className="text-[0.95rem]"><span className="label text-fg-subtle mr-2">Onde</span>{c.onde}</p>
                  <p className="text-[0.95rem]"><span className="label text-fg-subtle mr-2">Quando</span>{c.quando}</p>
                  <p className="text-[0.95rem]"><span className="label text-fg-subtle mr-2">Compra</span>{c.compra}</p>
                  <ul className="list-disc pl-5 text-[0.95rem] text-fg-muted">{c.notas.map((x) => <li key={x}>{x}</li>)}</ul>
                  <p className="text-sm text-fg-subtle">Ainda não sabemos: {c.naoSabemos.join(" ")}</p>
                  <p className="text-sm">Fontes no arquivo: {c.fichas.map((f, i) => <span key={f.url}>{i > 0 ? ", " : ""}<Link className="link" href={f.url}>{f.titulo}</Link></span>)}.</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-fg-subtle">Vendeu em outro lugar ou recebeu um valor diferente? <Link className="link" href="/enviar-descoberta/?assunto=venda" onClick={() => track("vehicle_sale_report_submitted", { tool: TOOL, placement: "onde" })}>Manda esse achado pra gente</Link>. Um relato sozinho não muda o que está confirmado: ele entra na fila da verificação.</p>
          </div>
        )}

        {modo === "negocios" && (
          <div className="flex flex-col gap-4">
            {lista.length === 0 ? (
              <EmptyState title="Nenhum negócio anotado ainda.">
                <p>Faça a conta de uma venda e toque em <strong>Guardar como negócio planejado</strong>. Quando vender de verdade, você confirma quanto recebeu e o valor entra no seu controle de dinheiro.</p>
                <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => trocarModo("lucro")}>Fazer a conta de uma venda</button></p>
              </EmptyState>
            ) : (
              <>
                <div className="card p-4 sm:p-5">
                  <p className="label text-gold mb-2">Seu caixa sobre rodas</p>
                  {resumo.concluidos === 0 ? <p className="text-fg-muted">Nenhuma venda concluída ainda. {resumo.abertos} em aberto.</p> : (
                    <dl>
                      <Linha rotulo={`Vendas concluídas (${resumo.concluidos})`} valor={fmtDinheiro(resumo.receita)} />
                      <Linha rotulo="Despesas dessas vendas" valor={`- ${fmtDinheiro(resumo.despesas)}`} tom={resumo.despesas > 0 ? "red" : undefined} />
                      <Linha rotulo="Lucro acumulado" valor={fmtDinheiro(resumo.lucro)} tom={sinal(resumo.lucro)} />
                      {resumo.medio !== null && <Linha rotulo="Lucro médio por venda" valor={fmtDinheiro(resumo.medio)} />}
                      {resumo.melhor && <Linha rotulo={`Melhor negócio: ${resumo.melhor.nome}`} valor={fmtDinheiro(resumo.melhor.lucro)} tom="gold" />}
                    </dl>
                  )}
                  <p className="mt-3 text-sm text-fg-subtle">Tudo aqui é anotado à mão e fica só neste aparelho. O site não lê o seu jogo. As vendas concluídas aparecem também no <Link className="link" href={`/${game}/calculadora-de-dinheiro/?aba=controle`} onClick={() => track("money_calculator_clicked", { tool: TOOL, placement: "negocios" })}>controle da calculadora de dinheiro</Link>.</p>
                  <p className="mt-2"><button type="button" className="link py-1" onClick={exportar}>Baixar a lista (CSV)</button></p>
                </div>
                {abertos.length > 0 && (
                  <div className="card p-4 sm:p-5">
                    <p className="label text-gold mb-2">Quanto rende esse corre?</p>
                    <Campo label="Quanto tempo você tem hoje?" tipo="tempo" placeholder="Ex.: 45 ou 1h30" valor={tempoDaSessao} onChange={setTempoDaSessao} placement="sessao" aoComecar={comecar} />
                    {lerMinutos(tempoDaSessao) !== null && (
                      <div className="mt-3" aria-live="polite">
                        {sessao.cabem.length === 0 ? <p className="text-fg-muted">Nenhum negócio em aberto cabe inteiro nesse tempo.</p> : (
                          <p>Cabem <strong>{sessao.cabem.length}</strong> {sessao.cabem.length === 1 ? "negócio" : "negócios"} ({sessao.cabem.map((n) => n.nome).join(", ")}): <strong className="text-ok">{fmtDinheiro(sessao.liquido)}</strong> no bolso em {fmtTempo(sessao.usado / 60)}{sessao.porHora !== null ? `, ou ${fmtDinheiro(sessao.porHora)} por hora` : ""}. Sobram {fmtTempo((sessao.sobra ?? 0) / 60)}.</p>
                        )}
                        {sessao.naoCabem.length > 0 && <p className="mt-1 text-sm text-fg-muted">Ficam para depois: {sessao.naoCabem.map((n) => n.nome).join(", ")}.</p>}
                        {sessao.semTempo.length > 0 && <p className="mt-1 text-sm text-fg-muted">Sem tempo anotado, não entram na conta: {sessao.semTempo.map((n) => n.nome).join(", ")}.</p>}
                        <p className="mt-1 text-sm text-fg-subtle">Cada negócio conta uma vez, e só se couber inteiro. Compradores podem ter espera entre vendas: as fichas não dizem de quanto.</p>
                      </div>
                    )}
                  </div>
                )}
                <ul className="flex flex-col gap-3">
                  {lista.map((n) => (
                    <li key={n.id} className="card p-4" data-negocio={n.situacao}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="font-display text-lg font-extrabold">{n.nome}</p>
                        <span className={`badge ${n.situacao === "concluida" ? "tone-ok" : n.situacao === "cancelada" ? "tone-gray" : n.situacao === "iniciada" ? "tone-gold" : "tone-cyan"}`}>{negocioNome[n.situacao]}</span>
                      </div>
                      <p className="mt-1 text-[0.95rem] text-fg-muted">{n.situacao === "concluida" && n.recebido !== null ? <>Recebido: <strong className="text-fg">{fmtDinheiro(n.recebido)}</strong> · lucro {fmtDinheiro(n.recebido - n.custosFuturos - n.custosJaPagos)}</> : <>Venda esperada: <strong className="text-fg">{fmtDinheiro(n.venda)}</strong> · sobra {fmtDinheiro(n.venda - n.custosFuturos)}</>}{n.minutos ? ` · ${fmtTempo(n.minutos / 60)}` : ""}</p>
                      {metaDoJogador.restante && n.situacao !== "concluida" && n.situacao !== "cancelada" ? <p className="mt-1 text-sm text-fg-subtle">Cobre {fmtPorcento(impactoNaMeta(n.venda - n.custosFuturos, metaDoJogador.restante)?.porcento ?? 0)} do que falta para a sua meta. É projeção: o seu saldo só muda quando você concluir.</p> : null}
                      {concluindo?.id === n.id ? (
                        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                          <div className="grow"><Campo label="Quanto você recebeu de verdade?" placeholder="Ex.: 14.500" valor={concluindo.valor} onChange={(v) => setConcluindo({ id: n.id, valor: v })} placement="negocios" aoComecar={comecar} /></div>
                          <button type="button" className="btn btn-primary btn-sm" disabled={lerDinheiro(concluindo.valor) === null} onClick={() => concluir(n, concluindo.valor)}>Confirmar a venda</button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConcluindo(null)}>Voltar</button>
                        </div>
                      ) : (
                        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.95rem]">
                          {n.situacao === "planejada" && <button type="button" className="link py-1" onClick={() => mudarNegocio(n.id, { situacao: "iniciada" })}>Comecei esse corre</button>}
                          {(n.situacao === "planejada" || n.situacao === "iniciada") && <button type="button" className="link py-1" onClick={() => setConcluindo({ id: n.id, valor: String(n.venda) })}>Vendi</button>}
                          {(n.situacao === "planejada" || n.situacao === "iniciada") && <button type="button" className="text-fg-subtle underline underline-offset-4 hover:text-fg py-1" onClick={() => mudarNegocio(n.id, { situacao: "cancelada" })}>Desisti</button>}
                          {n.situacao === "concluida" && <button type="button" className="link py-1" onClick={() => desfazer(n)}>Corrigir o valor (desfaz a venda)</button>}
                          <button type="button" className="text-fg-subtle underline underline-offset-4 hover:text-fg py-1" onClick={() => excluir(n)}>Excluir</button>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Versão compacta para a ficha de um veículo com valor de venda. Mesma conta e mesmo estado da calculadora inteira:
 * o que o leitor digita aqui já está lá quando ele abre a versão completa.
 */
export function MiniVenda({ v, game, placement }: { v: Pick<Veiculo, "id" | "nome" | "venda" | "ficha">; game: string; placement: string }) {
  const e = useVenda();
  const meu = e.carro === v.id;
  const visto: EstadoVenda = meu ? e : { ...venda.ler(null), carro: v.id, venda: v.venda ? String(v.venda.max) : "" };
  const r = useConta(visto);
  const comecar = marcarInicio(placement);
  const mudar = (patch: Partial<EstadoVenda>) => venda.set(meu ? patch : { ...venda.ler(null), carro: v.id, venda: v.venda ? String(v.venda.max) : "", ...patch });
  return (
    <aside aria-label="Calculadora de venda de carros" className="card border-gold/40 p-5 sm:p-6 max-w-3xl no-print" data-mini-venda>
      <p className="label text-gold inline-flex items-center gap-2"><Icon name="cash" size={16} />Calculadora de venda</p>
      <p className="mt-2 font-display text-xl sm:text-2xl font-extrabold leading-tight">Achou uma nave dessas? Veja quanto sobra se vender.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div><Campo label="Quanto vale essa nave?" placeholder="Ex.: 15.000" valor={visto.venda} onChange={(x) => mudar({ venda: x, vendaEditada: true })} placement={placement} aoComecar={comecar} /></div>
        <Campo label="Quanto ainda vai gastar para vender?" placeholder="Ex.: 500" valor={visto.custos.outras.valor} onChange={(x) => mudar({ custos: { ...visto.custos, outras: { valor: x, jaPago: false } }, semCustos: false })} placement={placement} aoComecar={comecar} />
      </div>
      <div className="mt-4" aria-live="polite">
        {r.situacao === "sem_venda" ? <p className="text-fg-muted">Diga por quanto ela vende e a conta sai na hora.</p>
          : r.situacao === "parcial" ? <p>A ficha fala em <strong className="text-gold">{fmtDinheiro(r.receita ?? 0)}</strong> na venda{v.venda?.umaFonte ? ", segundo uma fonte só" : ""}. Diga o que ainda vai gastar e veja o que sobra.</p>
          : <p>Sobram <strong className={r.prejuizo ? "text-red" : "text-ok"}>{fmtDinheiro(r.liquidoFuturo ?? 0)}</strong> no seu bolso{r.margem !== null ? `, com margem de ${fmtPorcento(r.margem)}` : ""}.</p>}
      </div>
      <p className="mt-3"><Link href={`/${game}/calculadora-de-venda-de-carros/?carro=${encodeURIComponent(v.id)}`} className="link inline-flex items-center gap-1.5 py-1" onClick={() => track("article_tool_cta_clicked", { tool: TOOL, placement, context: v.ficha })}>Abrir a conta completa: consertar, comparar, vender ou guardar<Icon name="arrow" size={15} /></Link></p>
      <p className="mt-1 text-sm text-fg-subtle">Fica só neste aparelho. O valor da ficha é o relatado, e muda com o estado do carro.</p>
    </aside>
  );
}
