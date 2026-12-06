"use client";
import Link from "next/link";
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "../Icon";
import { EmptyState, SpoilerBadge, StatusBadge } from "../ui";
import { RevealButton, SpoilerToggle, useSpoilersOn } from "../client";
import { Chips } from "./veiculos-client";
import { ImpactoNaMeta, LancarRecebido, desfazerLancamento, lerLocal, sub, useCapitulo } from "./grana-client";
import { track } from "@/lib/analytics";
import { capitulo, dossie as dossieStore, feitos, garimpo, personagem as personagemStore } from "@/lib/store";
import { limparTermo } from "@/lib/cofres";
import { fmtDinheiro } from "@/lib/dinheiro";
import { dependenciasDe, situacaoInfo, type Disponibilidade, type Personagem, type Progresso, type Situacao } from "@/lib/disponibilidade";
import {
  buscarCorres, consultarFalha, dicasDoCorre, estadoDoCorre, estadoDoCorreNome, filtrarCorres, idsConcluidos, indiceDeCorres, opcoesDeCorre, premioInfo, problemaNome, proximoCorre,
  resumoDoDossie, situacaoDoCorre, tipoDeCorreInfo, vizinhanca,
  type Corre, type Dossie, type EstadoDoCorre, type FiltroDeCorre, type ObjetivoDoCorre, type Problema,
} from "@/lib/corres";

const TOOL = "corres";
const FRASES = ["Mais um corre concluído.", "Missão feita. Dossiê atualizado.", "Leonida guardava esse segredo. Guardava."];

/** O dossiê do jogador: registro manual, guardado só neste aparelho. */
export function useDossie(): Dossie {
  const raw = useSyncExternalStore(sub("gs:dossie"), lerLocal("gs:dossie", "{}"), () => "{}");
  return useMemo(() => dossieStore.ler(raw), [raw]);
}
/** O que as outras ferramentas já sabem (cofre aberto, ficha feita na calculadora, recompensa coletada): mesmos ids, para não contar duas vezes. */
function useFeitosFora(): string[] {
  const raw = useSyncExternalStore(sub("gs:feitos", "gs:cofres", "gs:garimpo"), () => feitos.foraDoDossie().join("|"), () => "");
  return useMemo(() => (raw ? raw.split("|") : []), [raw]);
}
function usePersonagem(): Personagem | null {
  const raw = useSyncExternalStore(sub("gs:personagem"), lerLocal("gs:personagem", '""'), () => '""');
  return raw.includes("jason") ? "jason" : raw.includes("lucia") ? "lucia" : null;
}
const semAssinatura = () => () => {};
function useParametros() {
  const raw = useSyncExternalStore(semAssinatura, () => window.location.search, () => "");
  return useMemo(() => { const p = new URLSearchParams(raw); return { q: (p.get("q") ?? "").slice(0, 80), regiao: p.get("regiao") ?? "", modo: p.get("modo") ?? "", id: p.get("id") ?? "" }; }, [raw]);
}
/** Com a proteção ligada, atividade que entrega a história não aparece pelo nome em listas, seletores e dependências. */
const nomeSeguro = (c: Corre, protege: boolean) => (protege && c.spoiler === "historia" ? `${tipoDeCorreInfo[c.tipo].nome} com spoiler${c.regiaoNome ? ` (${c.regiaoNome})` : ""}` : c.titulo);

/**
 * Os botões do dossiê. Usados na ferramenta e no quadro da ficha: o registro é o mesmo.
 * Concluir a missão não mexe no saldo. Se ela paga em dinheiro, o quadro "quanto veio de verdade" aparece, e só ele lança.
 */
export function BotoesDoCorre({ c, origem, aoFalhar }: { c: Pick<Corre, "id" | "titulo" | "valor" | "repete" | "ehAchado">; origem: string; aoFalhar?: (id: string) => void }) {
  const d = useDossie(), fora = useFeitosFora();
  const estado = estadoDoCorre(c.id, d, fora);
  const [aviso, setAviso] = useState("");
  const marcar = (novo: EstadoDoCorre | null) => {
    if (estado === "concluida" && novo !== "concluida") {
      // Desfazer a conclusão desfaz tudo o que veio dela: o lançamento sai do saldo e a recompensa volta para "achei o lugar" no Faro de Grana.
      // Sem isso, a coleta registrada lá faria a missão voltar a aparecer como concluída.
      desfazerLancamento(c.id);
      if (garimpo.all()[c.id]?.estado === "coletei") garimpo.set(c.id, "achei");
      feitos.tirar(c.id);
    }
    // Sem registro, o "feito" das outras ferramentas voltaria a valer: quem desfaz fica como "estou fazendo".
    dossieStore.set(c.id, novo === null && estado === "concluida" ? "andamento" : novo);
    if (novo === "quero") track("mission_favorited", { tool: TOOL, entry_id: c.id, placement: origem });
    else if (novo === "andamento") track("mission_guide_started", { tool: TOOL, entry_id: c.id, placement: origem });
    else if (novo === "concluida") track("mission_marked_completed", { tool: TOOL, entry_id: c.id, placement: origem });
    else if (novo === "falhei") { track("mission_failure_help_viewed", { tool: TOOL, entry_id: c.id, placement: origem }); aoFalhar?.(c.id); }
    setAviso(novo === "concluida" ? FRASES[c.id.length % FRASES.length] : "");
  };
  const b = (e: EstadoDoCorre, icone: string, rotulo: string, ligado: string) => (
    <button type="button" className={e === "concluida" ? "abri-btn chip" : "chip"} aria-pressed={estado === e} onClick={() => marcar(estado === e ? null : e)} aria-label={`${estado === e && e === "concluida" ? "Desfazer a conclusão" : rotulo}: ${c.titulo}`}><Icon name={icone} size={16} />{estado === e ? ligado : rotulo}</button>
  );
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {estado !== "concluida" && b("quero", "star", "Quero fazer", "Na minha lista")}
        {estado !== "concluida" && b("andamento", "radar", "Estou fazendo", "Em andamento")}
        {b("concluida", "check", "Marcar como concluída", "Concluída")}
        {estado !== "concluida" && b("falhei", "info", "Falhei. E agora?", "Marcada: falhei ou sumiu")}
      </div>
      {estado === "falhei" && !aoFalhar && <p className="text-sm"><Link className="link" href={`/gta-6/missoes-e-eventos/?modo=falhei&id=${encodeURIComponent(c.id)}`}>Ver o que a ficha diz sobre tentar de novo</Link></p>}
      {estado === "concluida" && c.ehAchado && <LancarRecebido a={c} origem={origem} />}
      <p role="status" aria-live="polite" className={aviso ? "text-sm text-ok font-semibold" : "sr-only"}>{aviso}</p>
    </div>
  );
}

/** Três degraus: dica leve, dica direcionada e solução completa. Dá para pular direto para o fim. */
export function DicasDoCorre({ c, origem }: { c: Corre; origem: string }) {
  const [nivel, setNivel] = useState(0);
  const d = useMemo(() => dicasDoCorre(c), [c]);
  const ir = (n: number) => { setNivel(n); track("mission_hint_revealed", { tool: TOOL, entry_id: c.id, level: n, placement: origem }); };
  return (
    <div className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5">
      <p className="text-sm text-fg-muted">{nivel === 0 ? "Quer só uma ajudinha ou prefere que a gente entregue o segredo inteiro?" : nivel === 1 ? "Dica leve:" : nivel === 2 ? "Dica direcionada:" : "Solução completa:"}</p>
      <div aria-live="polite">
        {nivel >= 1 && <p className="mt-2">{d.leve}</p>}
        {nivel >= 2 && <ul className="mt-2 flex flex-col gap-1.5 text-[0.95rem]">{d.direcionada.map((t) => <li key={t}>{t}</li>)}</ul>}
        {nivel >= 3 && (<>
          <p className="mt-3 font-semibold">{c.resposta}</p>
          {d.completa.length > 0 ? <ol className="mt-2 flex flex-col gap-1.5 list-decimal pl-5 text-[0.95rem]">{d.completa.map((t, i) => <li key={i}>{t}</li>)}</ol> : <p className="mt-2 text-fg-subtle">A ficha ainda não tem passo a passo. Esse arquivo está em investigação.</p>}
          {c.recompensa && <p className="mt-2 text-[0.95rem]"><span className="label text-fg-subtle mr-2">Recompensa</span>{c.recompensa}</p>}
        </>)}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {nivel < 1 && <button type="button" className="chip" onClick={() => ir(1)}>Só uma dica</button>}
        {nivel === 1 && <button type="button" className="chip" onClick={() => ir(2)}>Me mostra mais</button>}
        {nivel < 3 && <button type="button" className="chip" onClick={() => ir(3)}><Icon name="arrow" size={15} />Pode entregar tudo</button>}
        {nivel > 0 && <button type="button" className="text-sm text-fg-subtle underline underline-offset-4 hover:text-fg px-1" onClick={() => setNivel(0)}>Esconder de novo</button>}
      </div>
    </div>
  );
}

/** O guia no meio do jogo: um passo por vez, com voltar e avançar. O passo fica guardado: dá para sair e retomar. */
export function GuiaDoCorre({ c, origem }: { c: Pick<Corre, "id" | "titulo" | "passos"> ; origem: string }) {
  const d = useDossie();
  const n = c.passos.length;
  if (n === 0) return null;
  const reg = d[c.id];
  const passo = Math.min(Math.max(reg?.passo ?? -1, -1), n - 1);
  const ir = (i: number) => {
    dossieStore.set(c.id, reg?.estado === "concluida" ? "concluida" : "andamento", i);
    track(passo < 0 ? "mission_guide_started" : i > passo ? "mission_step_completed" : "mission_guide_resumed", { tool: TOOL, entry_id: c.id, step: i + 1, placement: origem });
  };
  if (passo < 0) return <button type="button" className="btn btn-ghost btn-sm" onClick={() => ir(0)}><Icon name="arrow" size={16} />Seguir um passo por vez</button>;
  return (
    <div className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5">
      <p className="label text-fg-subtle">Passo {passo + 1} de {n}</p>
      <div className="mt-1.5 h-1.5 rounded-full bg-ink-600 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={passo + 1} aria-label={`Passos do guia: ${c.titulo}`}><div className="h-full rounded-full bg-cyan" style={{ width: `${Math.round(((passo + 1) / n) * 100)}%` }} /></div>
      <p className="mt-3 text-lg" aria-live="polite">{c.passos[passo]}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="chip" disabled={passo === 0} onClick={() => ir(passo - 1)}>Voltar</button>
        {passo < n - 1 ? <button type="button" className="chip" onClick={() => ir(passo + 1)}>Próximo passo<Icon name="arrow" size={15} /></button> : <span className="text-sm text-fg-muted self-center">Último passo. Deu certo? Marque como concluída.</span>}
      </div>
    </div>
  );
}

const linha = (rotulo: string, valor: React.ReactNode) => <div className="flex gap-2"><dt className="label text-fg-subtle shrink-0 w-24 pt-0.5">{rotulo}</dt><dd className="min-w-0">{valor}</dd></div>;
/** O que a ficha exige, do jeito que o motor leu: o que bate, o que falta e o que só você confere. */
function Requisitos({ d }: { d: Disponibilidade }) {
  const s = situacaoInfo[d.situacao];
  return (
    <div className="text-[0.95rem]">
      <p><span className={`badge tone-${s.tom}`}><Icon name={s.icone} size={12} />{s.nome}</span> <span className="text-sm text-fg-subtle">{s.porque}</span></p>
      {(d.pendentes.length > 0 || d.confira.length > 0 || d.atendidos.length > 0) && (
        <ul className="mt-2 flex flex-col gap-1">
          {d.pendentes.map((t) => <li key={t} className="text-orange"><span className="font-semibold">Falta:</span> {t}</li>)}
          {d.confira.map((t) => <li key={t} className="text-fg-muted"><span className="font-semibold text-gold">Confira no jogo:</span> {t}</li>)}
          {d.atendidos.map((t) => <li key={t} className="text-fg-muted"><span className="font-semibold text-ok">Bate:</span> {t}</li>)}
        </ul>
      )}
    </div>
  );
}

/**
 * O quadro do Corre Fora do Radar dentro da ficha. A ficha já conta onde começa e o que acontece; aqui o jogador vê se bate com o progresso dele,
 * segue o guia um passo por vez e marca o que fez. É o mesmo registro da ferramenta (mesmo id): nada é contado duas vezes.
 */
export function CorreDaFicha({ c, game, regiaoTemPagina, dependeDeVenda, exige, libera }: { c: Corre; game: string; regiaoTemPagina: boolean; dependeDeVenda: boolean; exige: { id: string; nome: string; url: string }[]; libera: { id: string; nome: string; url: string }[] }) {
  const d = useDossie(), fora = useFeitosFora(), cap = useCapitulo(), quem = usePersonagem();
  const progresso: Progresso = useMemo(() => ({ capitulo: cap, personagem: quem, feitas: [c.id, ...dependenciasDe(c.requisito)].filter((x) => estadoDoCorre(x, d, fora) === "concluida") }), [cap, quem, c, d, fora]);
  const sit = situacaoDoCorre(c, progresso);
  const t = tipoDeCorreInfo[c.tipo];
  const href = regiaoTemPagina && c.regiao ? `/${game}/missoes-e-eventos/regiao/${c.regiao}/` : `/${game}/missoes-e-eventos/`;
  return (
    <section id="corre" aria-labelledby="h-corre" className="card border-cyan/50 p-5 sm:p-6 max-w-3xl scroll-mt-24 no-print" data-corre={c.id} data-situacao={sit.situacao}>
      <h2 id="h-corre" className="label text-cyan inline-flex items-center gap-2"><Icon name={t.icone} size={16} />Dá para fazer agora?</h2>
      <p className="mt-2 text-sm text-fg-subtle">{t.nome}, na classificação do site.{c.localVariavel ? " Sem ponto fixo: a ficha diz onde já foi vista, e não aparecer numa visita é esperado." : ""}{cap === 0 && !quem ? <> Informe o seu capítulo e o personagem <Link className="link" href={`/${game}/missoes-e-eventos/?modo=proximo`}>no localizador</Link> para o site comparar com o que a ficha pede.</> : ""}</p>
      <div className="mt-3"><Requisitos d={sit} /></div>
      {(exige.length > 0 || libera.length > 0) && (
        <dl className="mt-3 flex flex-col gap-1.5 text-[0.95rem]">
          {exige.length > 0 && linha("Antes", <>{exige.map((x, i) => <span key={x.id}>{i > 0 && ", "}<Link className="link" href={x.url}>{x.nome}</Link>{progresso.feitas.includes(x.id) ? " (feita)" : ""}</span>)}</>)}
          {libera.length > 0 && linha("Libera", <>{libera.map((x, i) => <span key={x.id}>{i > 0 && ", "}<Link className="link" href={x.url}>{x.nome}</Link></span>)}</>)}
        </dl>
      )}
      {c.passos.length > 0 && <div className="mt-4"><GuiaDoCorre c={c} origem="ficha" /></div>}
      <div className="mt-4"><BotoesDoCorre c={c} origem="ficha" /></div>
      {c.ehAchado && <div className="mt-3"><ImpactoNaMeta valor={c.valor} dependeDeVenda={dependeDeVenda} /></div>}
      <p className="mt-3 text-sm text-fg-subtle">O que você marca fica só no seu aparelho. Concluir a missão não mexe no seu saldo: o dinheiro só entra se você disser quanto recebeu.</p>
      <p className="mt-3"><Link href={href} className="link inline-flex items-center gap-1.5 py-1" onClick={() => track("article_tool_cta_clicked", { tool: TOOL, placement: "ficha_corre", context: c.id })}>{regiaoTemPagina && c.regiaoNome ? `O que mais dá para fazer em ${c.regiaoNome}` : "Ver todas as missões e eventos"}<Icon name="arrow" size={15} /></Link></p>
    </section>
  );
}

const Cartao = memo(function Cartao({ c, d, game, origem, nota, protege, exige, libera, somavel, appBase, aoAbrir, aoFalhar }: {
  c: Corre; d: Disponibilidade; game: string; origem: string; nota: string | null; protege: boolean; exige: { id: string; nome: string; url: string; feita: boolean }[]; libera: { id: string; nome: string; url: string }[];
  somavel: boolean; appBase: string; aoAbrir: (id: string) => void; aoFalhar: (id: string) => void;
}) {
  const t = tipoDeCorreInfo[c.tipo];
  return (
    <article className="card p-4 sm:p-5 h-full" data-spoiler={c.spoiler} data-corre={c.id} data-situacao={d.situacao}>
      <div className="relative">
        <div className="spoiler-content">
          <h2 className="text-xl sm:text-2xl font-extrabold leading-snug"><Link href={c.url} className="hover:text-pink" onClick={() => aoAbrir(c.id)}>{c.titulo}</Link></h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-fg-subtle">
            {c.regiaoNome ? <span className="inline-flex items-center gap-1"><Icon name="pin" size={14} />{c.regiaoNome}{c.localVariavel ? " · sem ponto fixo" : c.precisao && c.precisao !== "exato" ? " · lugar aproximado" : ""}</span> : <span>Região não registrada</span>}
            {c.valor !== null && <span className="font-display font-black text-gold">até {fmtDinheiro(c.valor)}</span>}
          </p>
        </div>
        <div className="spoiler-veil absolute inset-0 z-10 flex-col items-start justify-center gap-2">
          <p className="font-semibold">{t.nome} que entrega parte da história</p>
          <RevealButton />
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <span className="badge tone-cyan" title={t.porque}><Icon name={t.icone} size={12} />{t.nome}</span>
        {c.premios.map((p) => <span key={p} className="badge tone-gold"><Icon name={premioInfo[p].icone} size={12} />{premioInfo[p].nome}</span>)}
        {c.perdivel === true && <span className="badge tone-orange"><Icon name="flag" size={12} />Dá para perder</span>}
        {c.repete === true && <span className="badge tone-gray">Dá para repetir</span>}
        {c.repete === false && <span className="badge tone-gray">Uma vez só</span>}
        <StatusBadge status={c.selo} /><SpoilerBadge level={c.spoiler} />
      </div>
      {nota && <p className="mt-3 text-sm text-cyan">{nota}</p>}
      <div className="mt-3"><Requisitos d={d} /></div>
      {c.perdivel === true && c.perdivelTexto && <p className="mt-2 text-sm text-orange">{protege && c.spoiler !== "nenhum" ? "A ficha diz que dá para perder. O motivo está na ficha, e entrega um pouco da história." : c.perdivelTexto}</p>}
      {(exige.length > 0 || libera.length > 0) && (
        <dl className="mt-3 flex flex-col gap-1.5 text-[0.95rem]">
          {exige.length > 0 && linha("Antes", <>{exige.map((x, i) => <span key={x.id}>{i > 0 && ", "}<Link className="link" href={x.url}>{x.nome}</Link>{x.feita ? " (feita)" : ""}</span>)}</>)}
          {libera.length > 0 && linha("Libera", <>{libera.map((x, i) => <span key={x.id}>{i > 0 && ", "}<Link className="link" href={x.url}>{x.nome}</Link></span>)}</>)}
        </dl>
      )}
      <div className="mt-3.5"><DicasDoCorre c={c} origem={origem} /></div>
      <div className="mt-3"><BotoesDoCorre c={c} origem={origem} aoFalhar={aoFalhar} /></div>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
        <Link href={c.url} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => aoAbrir(c.id)}>Ver onde começa: ficha completa e fontes<Icon name="arrow" size={15} /></Link>
        {c.temCodigo && <Link href={`${c.url}#codigos`} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => track("safe_tool_clicked", { tool: TOOL, entry_id: c.id, placement: origem })}><Icon name="lock" size={15} />Tem cofre: pegue o código</Link>}
        {c.veiculos.length > 0 && <Link href={`${c.url}#veiculo`} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => track("vehicle_locator_clicked", { tool: TOOL, entry_id: c.id, placement: origem })}><Icon name="car" size={15} />Ver o veículo desta atividade</Link>}
        {somavel && <Link href={`/${game}/calculadora-de-dinheiro/?somar=${encodeURIComponent(c.id)}`} className="link inline-flex items-center gap-1.5 py-1.5" onClick={() => track("mission_reward_goal_linked", { tool: TOOL, entry_id: c.id, placement: origem })}><Icon name="cash" size={15} />Quanto isso adianta a minha meta?</Link>}
        <Link href={`/enviar-descoberta/?tipo=correcao&assunto=missao&ref=${c.id}`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg" onClick={() => track("mission_report_submitted", { tool: TOOL, entry_id: c.id, placement: origem })}>Foi diferente no seu jogo? Avise a gente</Link>
        {c.appRef && <a href={`${appBase}/app/s/${encodeURIComponent(c.appRef)}?utm_source=site&utm_medium=ferramenta&utm_campaign=missoes_e_eventos`} rel="noopener" className="py-1.5 text-violet underline underline-offset-4 hover:text-fg" onClick={() => track("cta_click", { cta_key: "ferramenta_corres_link_direto", placement: origem, context: c.id })}>Abrir no aplicativo</a>}
      </p>
    </article>
  );
});

/** "Falhei. E agora?": escolha a atividade e o que aconteceu. A resposta é só o que a ficha registra, com "não sabemos" quando for o caso. */
function Consultor({ corres, progresso, protege, inicial, game }: { corres: Corre[]; progresso: Progresso; protege: boolean; inicial: string; game: string }) {
  const [escolhido, setId] = useState<string | null>(null);
  const idAtual = escolhido ?? (corres.some((c) => c.id === inicial) ? inicial : "");
  const [problema, setProblema] = useState<Problema>("falhei");
  const id = useId();
  const c = corres.find((x) => x.id === idAtual) ?? null;
  const respostas = c ? consultarFalha(c, problema, situacaoDoCorre(c, progresso)) : [];
  const ordenados = useMemo(() => [...corres].sort((a, b) => nomeSeguro(a, protege).localeCompare(nomeSeguro(b, protege), "pt-BR")), [corres, protege]);
  return (
    <div className="card p-4 sm:p-5 flex flex-col gap-4" data-consultor>
      <p className="text-fg-muted">Deu ruim? Acontece. Diga qual era a atividade e o que houve. A resposta vem só do que a ficha registra: quando ninguém sabe, a gente diz que não sabe.</p>
      <div>
        <label htmlFor={`${id}-qual`} className="label text-fg-subtle mb-2 block">Qual atividade?</label>
        <select id={`${id}-qual`} className="field" value={idAtual} onChange={(e) => { setId(e.target.value); if (e.target.value) track("mission_failure_help_viewed", { tool: TOOL, entry_id: e.target.value, placement: "consultor" }); }}>
          <option value="">Escolha na lista</option>
          {ordenados.map((x) => <option key={x.id} value={x.id}>{nomeSeguro(x, protege)}</option>)}
        </select>
        <p className="field-hint">Não sabe o nome? Volte para Descobrir e descreva o que viu na busca.</p>
      </div>
      <fieldset><legend className="label text-fg-subtle mb-2">O que aconteceu?</legend>
        <div className="flex flex-wrap gap-2">{(Object.keys(problemaNome) as Problema[]).map((p) => <button key={p} type="button" className="chip" aria-pressed={problema === p} onClick={() => setProblema(p)}>{problemaNome[p]}</button>)}</div>
      </fieldset>
      {c && (
        <div aria-live="polite">
          <h3 className="text-lg font-extrabold">{nomeSeguro(c, protege)}</h3>
          {respostas.length === 0 ? <p className="mt-2 text-fg-muted">A ficha não registra nada sobre esse caso. Esse arquivo ainda está em investigação.</p> : (
            <dl className="mt-2 flex flex-col gap-3">
              {respostas.map((r, i) => <div key={i} data-origem={r.origem}><dt className="font-semibold">{r.titulo} <span className={`badge ${r.origem === "ficha" ? "tone-cyan" : "tone-gray"} ml-1`}>{r.origem === "ficha" ? "Está na ficha" : "Não sabemos"}</span></dt><dd className="mt-1 text-fg-muted">{r.texto}</dd></div>)}
            </dl>
          )}
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
            <Link className="link" href={c.url}>Abrir a ficha completa</Link>
            <Link className="link" href={`/enviar-descoberta/?tipo=correcao&assunto=missao&ref=${c.id}`} onClick={() => track("mission_report_submitted", { tool: TOOL, entry_id: c.id, placement: "consultor" })}>Conte como foi no seu jogo</Link>
          </p>
        </div>
      )}
      <p className="text-sm text-fg-subtle">Não damos prazo de espera, não prometemos que a atividade volta sozinha e não mandamos apagar save nem recomeçar a campanha: nada disso tem prova. Sobre salvar e carregar, veja <Link className="link" href={`/${game}/dicas/`}>as dicas e tutoriais</Link>.</p>
    </div>
  );
}

const indices = new WeakMap<Corre[], ReturnType<typeof indiceDeCorres>>();
function indiceDe(cs: Corre[]) { let i = indices.get(cs); if (!i) { i = indiceDeCorres(cs); indices.set(cs, i); } return i; }

type Modo = "descobrir" | "proximo" | "falhei" | "dossie";
const MODOS: { id: Modo; nome: string; icone: string }[] = [
  { id: "descobrir", nome: "Descobrir", icone: "search" }, { id: "proximo", nome: "Meu próximo corre", icone: "target" }, { id: "falhei", nome: "Falhei. E agora?", icone: "info" }, { id: "dossie", nome: "Meu dossiê", icone: "check" },
];
const OBJETIVOS: { id: ObjetivoDoCorre; nome: string }[] = [
  { id: "qualquer", nome: "Qualquer coisa que eu não fiz" }, { id: "dinheiro", nome: "Ganhar dinheiro" }, { id: "raros", nome: "Arma, carro ou item" }, { id: "perdiveis", nome: "O que dá para perder" },
];
const SITUACOES: Situacao[] = ["disponivel", "sob_condicao", "desconhecida", "bloqueada"];
type Linha = { id: string; nota: string | null; grupo?: string };

/**
 * O Corre Fora do Radar. Todas as atividades saem no HTML do servidor; os modos só escondem, reordenam e explicam.
 * Nenhuma combinação de filtro vira endereço para indexar. `fixo` prende um recorte (página de região ou de tipo).
 */
export function CorreForaDoRadar({ corres, game, exemplos, appBase, somaveis, fixo }: { corres: Corre[]; game: string; exemplos: string[]; appBase: string; somaveis: string[]; fixo?: { regiao?: string; tipo?: Corre["tipo"] } }) {
  const param = useParametros();
  const [modoEscolhido, setModo] = useState<Modo | null>(null);
  const modo: Modo = modoEscolhido ?? (MODOS.find((m) => m.id === param.modo)?.id ?? "descobrir");
  const [digitado, setDigitado] = useState<string | null>(null);
  const query = digitado ?? param.q;
  const [busca, setBusca] = useState("");
  const [filtroEscolhido, setFiltro] = useState<FiltroDeCorre | null>(null);
  const filtro: FiltroDeCorre = useMemo(() => filtroEscolhido ?? (param.regiao && !fixo?.regiao && corres.some((c) => c.regiao === param.regiao) ? { regiao: param.regiao } : {}), [filtroEscolhido, param.regiao, fixo?.regiao, corres]);
  const [aberto, setAberto] = useState(false);
  const [pedido, setPedido] = useState<{ regiao?: string; objetivo: ObjetivoDoCorre }>({ objetivo: "qualquer" });
  const [verFora, setVerFora] = useState(false);
  const [estadoVisto, setEstadoVisto] = useState<EstadoDoCorre | undefined>(undefined);
  const [falhou, setFalhou] = useState("");
  const d = useDossie(), fora = useFeitosFora(), cap = useCapitulo(), quem = usePersonagem();
  const protege = useSpoilersOn();
  const id = useId();
  const medido = useRef("");
  const o = useMemo(() => opcoesDeCorre(corres), [corres]);
  const origem = fixo ? "ferramenta_recorte" : "ferramenta";
  const progresso: Progresso = useMemo(() => ({ capitulo: cap, personagem: quem, feitas: idsConcluidos(corres, d, fora) }), [cap, quem, corres, d, fora]);
  const sits = useMemo(() => new Map(corres.map((c) => [c.id, situacaoDoCorre(c, progresso)])), [corres, progresso]);

  const daBusca = useMemo(() => (busca ? buscarCorres(indiceDe(corres), busca) : null), [corres, busca]);
  useEffect(() => { const t = setTimeout(() => setBusca(query.trim().length >= 2 ? query : ""), 120); return () => clearTimeout(t); }, [query]);
  // Medição: só quando a pessoa parou de digitar, uma vez por termo, e o termo passa pela limpeza (sem e-mail nem número longo).
  useEffect(() => {
    const termo = limparTermo(busca);
    if (termo.length < 3 || medido.current === termo || daBusca === null) return;
    const t = setTimeout(() => { medido.current = termo; track(daBusca.length ? "secret_mission_search" : "secret_mission_search_no_results", { tool: TOOL, search_term: termo, results: daBusca.length }); }, 900);
    return () => clearTimeout(t);
  }, [busca, daBusca]);

  const trocarModo = useCallback((m: Modo) => {
    setModo(m);
    if (m === "proximo") track("mission_availability_checked", { tool: TOOL, placement: "proximo" });
    if (m === "falhei") track("mission_failure_help_viewed", { tool: TOOL, placement: "aba" });
    const p = new URLSearchParams(window.location.search); if (m === "descobrir") p.delete("modo"); else p.set("modo", m); p.delete("id");
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${p.size ? `?${p}` : ""}`);
  }, []);
  const aoFalhar = useCallback((idC: string) => { setFalhou(idC); trocarModo("falhei"); }, [trocarModo]);
  const filtrarPor = (patch: FiltroDeCorre, nome: string) => { setFiltro({ ...filtro, ...patch }); track("mission_filter_used", { tool: TOOL, filter: nome, value: String(Object.values(patch)[0] ?? "") }); };

  const plano = useMemo(() => proximoCorre(corres, { regiao: fixo?.regiao ?? pedido.regiao, objetivo: pedido.objetivo, progresso, dossie: d, feitosFora: fora }), [corres, fixo?.regiao, pedido, progresso, d, fora]);
  const linhas: Linha[] = useMemo(() => {
    if (modo === "falhei") return [];
    if (modo === "proximo") return [
      ...plano.prontas.map((s) => ({ id: s.corre.id, nota: s.motivo, grupo: "prontas" })), ...plano.sobCondicao.map((s) => ({ id: s.corre.id, nota: s.motivo, grupo: "condicao" })), ...plano.semRegistro.map((s) => ({ id: s.corre.id, nota: s.motivo, grupo: "semregistro" })),
    ];
    if (modo === "dossie") return corres.filter((c) => { const e = estadoDoCorre(c.id, d, fora); return estadoVisto ? e === estadoVisto : e !== null; }).map((c) => ({ id: c.id, nota: estadoDoCorreNome[estadoDoCorre(c.id, d, fora)!] }));
    const passam = new Set(filtrarCorres(corres, filtro, (c) => sits.get(c.id)!.situacao).map((c) => c.id));
    if (daBusca !== null) return daBusca.filter((x) => passam.has(x.id)).map((x) => ({ id: x.id, nota: x.casou.length ? `Casou com: ${x.casou.join(", ")}.` : "Parecido com o que você escreveu. Confira se é esta." }));
    return corres.filter((c) => passam.has(c.id)).map((c) => ({ id: c.id, nota: null }));
  }, [modo, corres, plano, estadoVisto, d, fora, daBusca, filtro, sits]);
  const mostrar = new Map(linhas.map((l, i) => [l.id, { ...l, i }]));
  const porId = useMemo(() => new Map(corres.map((c) => [c.id, c])), [corres]);
  const titulosDeGrupo: Record<string, { titulo: string; texto: string }> = {
    prontas: { titulo: "Bate com o que você informou", texto: "Tudo o que a ficha exige confere com o seu capítulo e o seu personagem." },
    condicao: { titulo: "Depende de uma condição que só você confere", texto: "Horário do jogo, missão da história, item ou algo que você não informou." },
    semregistro: { titulo: "A ficha não registra requisito", texto: "Pode estar aberta. Não garantimos: ninguém documentou o que precisa." },
  };
  const iniciosDeGrupo = new Map<number, string>(); { let ant = ""; linhas.forEach((l, i) => { if (l.grupo && l.grupo !== ant) { iniciosDeGrupo.set(i, l.grupo); ant = l.grupo; } }); }

  const momento = useRef({ busca, mostrar, modo });
  useEffect(() => { momento.current = { busca, mostrar, modo }; });
  const aoAbrir = useCallback((idC: string) => { const m = momento.current; track("mission_details_viewed", { tool: TOOL, entry_id: idC, position: (m.mostrar.get(idC)?.i ?? 0) + 1, mode: m.modo, searched: Boolean(m.busca) }); }, []);

  const resumo = resumoDoDossie(corres, d, fora);
  const ativos = Object.values(filtro).filter(Boolean).length;
  const regioes = o.regioes.map((r) => ({ value: r.slug, label: r.nome, n: r.total }));
  const painelDoProgresso = (
    <fieldset><legend className="label text-fg-subtle mb-2">Onde você está na história?</legend>
      <div className="flex flex-wrap gap-2">
        {o.capitulos.map((n) => <button key={n} type="button" className="chip" aria-pressed={cap === n} onClick={() => { capitulo.set(cap === n ? 0 : n); track("mission_availability_checked", { tool: TOOL, placement: "capitulo", value: String(n) }); }}>Capítulo {n}</button>)}
        <span className="w-px bg-ink-600 mx-1" aria-hidden="true" />
        {(["jason", "lucia"] as const).map((p) => <button key={p} type="button" className="chip" aria-pressed={quem === p} onClick={() => { personagemStore.set(quem === p ? "" : p); track("mission_availability_checked", { tool: TOOL, placement: "personagem", value: p }); }}>Jogando com {p === "jason" ? "Jason" : "Lucia"}</button>)}
      </div>
      <p className="field-hint">Opcional, e fica só no seu aparelho. Sem isso, nada é bloqueado: os requisitos aparecem como &quot;confira no jogo&quot;.</p>
    </fieldset>
  );

  return (
    <div>
      <div role="tablist" aria-label="O que você quer fazer" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {MODOS.map((m) => <button key={m.id} type="button" role="tab" id={`${id}-aba-${m.id}`} aria-selected={modo === m.id} aria-controls={`${id}-painel`} className="chip shrink-0" onClick={() => trocarModo(m.id)}><Icon name={m.icone} size={16} />{m.nome}{m.id === "dossie" && resumo.concluidas > 0 && <span className="opacity-70 text-xs">{resumo.concluidas}</span>}</button>)}
      </div>

      <div id={`${id}-painel`} role="tabpanel" aria-labelledby={`${id}-aba-${modo}`} className="mt-4">
        {modo === "descobrir" && (
          <>
            <form role="search" action={`/${game}/missoes-e-eventos/`} onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }} className="relative">
              <label htmlFor={`${id}-q`} className="sr-only">Buscar por nome da missão, região, recompensa ou pelo que você viu</label>
              <Icon name="search" size={22} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none" />
              <input id={`${id}-q`} name="q" type="search" value={query} onChange={(e) => setDigitado(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" aria-controls={`${id}-lista`}
                placeholder="Nome da missão, região ou aquele evento estranho…" className="field !pl-12 !min-h-14 text-lg" />
            </form>
            {!busca && <div className="mt-3 flex flex-wrap items-center gap-2"><span className="label text-fg-subtle mr-1">Não sabe o nome? Descreva</span>{exemplos.map((ex) => <button key={ex} type="button" className="chip" onClick={() => { setDigitado(ex); track("mission_identification_started", { tool: TOOL, placement: "exemplo" }); }}>{ex}</button>)}</div>}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button type="button" className="chip" aria-expanded={aberto} aria-controls={`${id}-filtros`} onClick={() => setAberto(!aberto)}><Icon name="grid" size={16} />Filtros{ativos > 0 && <span className="rounded-full bg-pink-strong text-white text-xs font-bold px-1.5">{ativos}</span>}</button>
              <SpoilerToggle compact />
            </div>
            <div id={`${id}-filtros`} hidden={!aberto} className="card p-4 sm:p-5 mt-3 flex flex-col gap-4">
              {painelDoProgresso}
              <Chips legenda="Dá para fazer agora?" itens={SITUACOES.map((s) => ({ value: s, label: situacaoInfo[s].nome, n: corres.filter((c) => sits.get(c.id)!.situacao === s).length }))} valor={filtro.situacao} aoEscolher={(k) => filtrarPor({ situacao: k }, "situacao")} dica="Muda conforme o capítulo e o personagem que você informar." />
              {!fixo?.regiao && <Chips legenda="Em que parte do mapa você está?" itens={regioes} valor={filtro.regiao} aoEscolher={(k) => filtrarPor({ regiao: k }, "regiao")} dica="Você escolhe a região do jogo. O site não pede nem usa a sua localização de verdade." />}
              {!fixo?.tipo && <Chips legenda="Que tipo de atividade? (classificação do site)" itens={o.tipos.map(([k, n]) => ({ value: k, label: tipoDeCorreInfo[k].nome, n }))} valor={filtro.tipo} aoEscolher={(k) => filtrarPor({ tipo: k }, "tipo")} />}
              <Chips legenda="O que você quer ganhar?" itens={o.premios.map(([k, n]) => ({ value: k, label: premioInfo[k].nome, n }))} valor={filtro.premio} aoEscolher={(k) => filtrarPor({ premio: k }, "premio")} />
              <Chips legenda="Dá para repetir?" itens={[{ value: "sim" as const, label: "Dá, segundo a ficha", n: o.repetem }, { value: "nao" as const, label: "Uma vez só", n: o.unicos }]} valor={filtro.repete} aoEscolher={(k) => filtrarPor({ repete: k }, "repete")} dica="Onde a ficha não diz, a atividade não entra em nenhum dos dois." />
              <Chips legenda="A ficha pede qual personagem?" itens={[{ value: "jason" as const, label: "Jason", n: o.jason }, { value: "lucia" as const, label: "Lucia", n: o.lucia }]} valor={filtro.personagem} aoEscolher={(k) => filtrarPor({ personagem: k }, "personagem")} />
              {o.perdiveis > 0 && <div><button type="button" className="chip" aria-pressed={Boolean(filtro.perdivel)} onClick={() => filtrarPor({ perdivel: filtro.perdivel ? undefined : true }, "perdivel")}><Icon name="flag" size={16} />Só o que dá para perder<span className="opacity-60 text-xs">{o.perdiveis}</span></button></div>}
              {ativos > 0 && <button type="button" className="link self-start py-1" onClick={() => setFiltro({})}>Limpar filtros</button>}
            </div>
          </>
        )}

        {modo === "proximo" && (
          <div className="card p-4 sm:p-5 flex flex-col gap-4">
            <p className="text-fg-muted">Sem saber o que fazer? Diga onde você está e o que quer. A lista sai separada em três: o que bate com o seu progresso, o que depende de uma condição e o que ninguém documentou. Não medimos tempo nem distância: isso o arquivo não tem.</p>
            {painelDoProgresso}
            {!fixo?.regiao && <Chips legenda="Em que parte do mapa você está?" itens={regioes} valor={pedido.regiao} aoEscolher={(k) => { setPedido({ ...pedido, regiao: k }); if (k) track("mission_filter_used", { tool: TOOL, filter: "regiao", value: k }); }} dica="Região do jogo, escolhida por você. Nada de localização de verdade." />}
            <fieldset><legend className="label text-fg-subtle mb-2">Qual é a ideia de hoje?</legend>
              <div className="flex flex-wrap gap-2">{OBJETIVOS.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={pedido.objetivo === x.id} onClick={() => { setPedido({ ...pedido, objetivo: x.id }); track("mission_recommendation_clicked", { tool: TOOL, goal: x.id }); }}>{x.nome}</button>)}</div>
            </fieldset>
            {pedido.objetivo === "perdiveis" && <p className="text-sm text-fg-muted">Só entram atividades com ficha dizendo que dá para perder. A lista inteira do que some ao avançar, com itens e veículos, está em <Link className="link" href={`/${game}/perdiveis/`} onClick={() => track("mission_missable_warning_viewed", { tool: TOOL, placement: "proximo" })}>o que dá para perder</Link>.</p>}
            {plano.fora.length > 0 && (
              <div>
                <button type="button" className="link py-1" aria-expanded={verFora} onClick={() => setVerFora(!verFora)}>{verFora ? "Esconder" : "Ver"} as {plano.fora.length} que ficaram de fora, e por quê</button>
                {verFora && <ul className="mt-2 flex flex-col gap-1 text-sm text-fg-muted list-disc pl-5">{plano.fora.map((f) => <li key={f.corre.id}><strong className="text-fg">{nomeSeguro(f.corre, protege)}:</strong> {f.porque}</li>)}</ul>}
              </div>
            )}
          </div>
        )}

        {modo === "falhei" && <Consultor key={falhou || param.id} corres={corres} progresso={progresso} protege={protege} inicial={falhou || param.id} game={game} />}

        {modo === "dossie" && (
          <div className="card p-4 sm:p-5 flex flex-col gap-4">
            <div>
              <p className="text-[0.97rem]"><strong className="text-ok">Você concluiu {resumo.concluidas} de {resumo.total}</strong> atividades do nosso arquivo{fixo?.regiao ? " nesta região" : ""}{resumo.andamento > 0 ? `, está fazendo ${resumo.andamento}` : ""}{resumo.quero > 0 ? ` e tem ${resumo.quero} na lista` : ""}.</p>
              <div className="mt-2 h-2 rounded-full bg-ink-600 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={resumo.total} aria-valuenow={resumo.concluidas} aria-label="Atividades do arquivo concluídas"><div className="h-full rounded-full bg-ok" style={{ width: `${Math.round((resumo.concluidas / Math.max(1, resumo.total)) * 100)}%` }} /></div>
              <p className="mt-2 text-sm text-fg-subtle">É o progresso do nosso arquivo, não a porcentagem de conclusão do jogo. O GTA 6 tem muito mais atividades do que as que já apuramos.</p>
            </div>
            {!fixo?.regiao && resumo.concluidas > 0 && <p className="text-sm text-fg-muted">Por região: {resumo.porRegiao.map((r) => `${r.nome} ${r.concluidas}/${r.total}`).join(" · ")}.</p>}
            <Chips legenda="Mostrar" itens={(Object.keys(estadoDoCorreNome) as EstadoDoCorre[]).map((s) => ({ value: s, label: estadoDoCorreNome[s], n: corres.filter((c) => estadoDoCorre(c.id, d, fora) === s).length }))} valor={estadoVisto} aoEscolher={setEstadoVisto} />
            <p className="text-sm text-fg-subtle">Tudo aqui é marcado à mão e fica só neste aparelho: o site não lê o seu jogo, não pede a sua conta da Rockstar e não mexe no seu save. Cofre aberto no buscador de cofres e recompensa coletada no localizador de dinheiro já contam aqui: é a mesma ficha.</p>
            {Object.keys(d).length > 0 && <button type="button" className="self-start text-sm text-fg-subtle underline underline-offset-4 hover:text-fg" onClick={() => { if (window.confirm("Apagar o que você marcou nas missões? Cofres, dinheiro e garimpo não mudam. Use quando começar uma campanha nova.")) dossieStore.limpar(); }}>Comecei uma campanha nova: zerar o dossiê</button>}
          </div>
        )}
      </div>

      {modo !== "falhei" && <p className="mt-4 text-sm text-fg-subtle" aria-live="polite">{linhas.length} de {corres.length} atividades</p>}

      <ul id={`${id}-lista`} className="mt-3 grid gap-4 lg:grid-cols-2" hidden={modo === "falhei"}>
        {corres.map((c) => { const m = mostrar.get(c.id); const v = vizinhanca(c, corres); return (
          <li key={c.id} hidden={!m} style={{ order: m ? m.i * 2 + 1 : 99999 }}>
            <Cartao c={c} d={sits.get(c.id)!} game={game} origem={origem} nota={m?.nota ?? null} protege={protege} somavel={somaveis.includes(c.id)} appBase={appBase} aoAbrir={aoAbrir} aoFalhar={aoFalhar}
              exige={v.exige.map((x) => ({ id: x.id, nome: nomeSeguro(x, protege), url: x.url, feita: progresso.feitas.includes(x.id) }))} libera={v.libera.map((x) => ({ id: x.id, nome: nomeSeguro(x, protege), url: x.url }))} />
          </li>
        ); })}
        {[...iniciosDeGrupo].map(([i, g]) => (
          <li key={g} className="lg:col-span-2 pt-3" style={{ order: i * 2 }} data-grupo={g}>
            <h2 className="text-xl font-extrabold">{titulosDeGrupo[g].titulo}</h2>
            <p className="mt-1 text-sm text-fg-muted">{titulosDeGrupo[g].texto}</p>
          </li>
        ))}
      </ul>

      {modo !== "falhei" && linhas.length === 0 && (
        <div className="mt-4">
          {modo === "dossie" ? (
            <EmptyState title="Seu dossiê ainda está em branco.">
              <p>Toque em <strong>Quero fazer</strong>, <strong>Estou fazendo</strong> ou <strong>Marcar como concluída</strong> em qualquer atividade e ela aparece aqui.</p>
              <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => trocarModo("descobrir")}>Ver o que tem fora do radar</button></p>
            </EmptyState>
          ) : modo === "descobrir" && daBusca !== null && daBusca.length === 0 ? (
            <EmptyState title="Esse arquivo ainda está em investigação.">
              <p>Não achamos nada com essa descrição. Tente a região, a recompensa ou uma palavra do que você viu. Encontrou uma missão que não está aqui? <Link className="link" href="/enviar-descoberta/?assunto=missao" onClick={() => track("mission_report_submitted", { tool: TOOL, placement: "sem_resultado" })}>Manda esse achado pra gente</Link>. Missão inventada, a gente não publica.</p>
              <p className="mt-3"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setDigitado("")}>Ver todas as atividades</button></p>
            </EmptyState>
          ) : (
            <EmptyState title="Nada com essa combinação">
              <p>Tire uma escolha e a lista volta. O que não está aqui é porque nenhuma ficha registra, não porque não existe no jogo.</p>
            </EmptyState>
          )}
        </div>
      )}
      {/* porId fica disponível para quem estende a tela; hoje só a busca e a lista usam. */}
      <span hidden data-total={porId.size} />
    </div>
  );
}
