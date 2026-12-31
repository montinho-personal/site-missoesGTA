"use client";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "../Icon";
import { track } from "@/lib/analytics";
import { limparTermo } from "@/lib/cofres";
import {
  ESTATISTICAS, MAX_COMPARAR, buscarItens, classes, comparar, conferenciaNome, diferenca, fmtNota, lerEscolhidos, media, ranking,
  type ItemComparavel, type TipoComparavel,
} from "@/lib/comparador";

import { decidir, sugestoesMelhores } from "@/lib/decisao-do-carro";
import type { CustosDoCarro } from "@/lib/custos";

/** Uma cor por vaga: a mesma na etiqueta, na barra e no cabeçalho da tabela. */
const CORES = [
  { texto: "text-pink", barra: "bg-pink", borda: "border-pink" },
  { texto: "text-cyan", barra: "bg-cyan", borda: "border-cyan" },
  { texto: "text-gold", barra: "bg-gold", borda: "border-gold" },
];
const TOOL: Record<TipoComparavel, string> = { veiculos: "comparador_veiculos", armas: "comparador_armas" };

type Vagas = (string | null)[];
const VAZIAS: Vagas = Array(MAX_COMPARAR).fill(null);

export function Comparador({ tipo, itens, ligacoes = {}, exemplos, sugestoesIniciais }: { tipo: TipoComparavel; ligacoes?: Record<string, { real: string | null; custo: string | null; custos: CustosDoCarro | null; lista: string; ficha: { url: string; titulo: string } | null }>; itens: ItemComparavel[]; exemplos: string[]; sugestoesIniciais: string[] }) {
  const id = useId();
  const estats = ESTATISTICAS[tipo];
  const porId = useMemo(() => new Map(itens.map((i) => [i.id, i])), [itens]);
  // Cada vaga é um lugar fixo: tocar na vaga 2 abre a busca da vaga 2, e a cor acompanha a vaga.
  // A página abre com um par já comparado, para as notas aparecerem de cara. `exemplo` marca as vagas que a pessoa ainda não mexeu:
  // elas não vão para a URL e são as primeiras a dar lugar a uma escolha do ranking.
  const inicial = useMemo(() => (sugestoesIniciais[0] ?? "").split(",").filter((x) => porId.has(x)).slice(0, 2), [sugestoesIniciais, porId]);
  const [vagas, setVagas] = useState<Vagas>(() => VAZIAS.map((_, i) => inicial[i] ?? null));
  const [exemplo, setExemplo] = useState<boolean[]>(() => VAZIAS.map((_, i) => Boolean(inicial[i])));
  const soExemplo = exemplo.some(Boolean) && vagas.every((v, i) => v === null || exemplo[i]);
  const [aberta, setAberta] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [ativo, setAtivo] = useState(0);
  const [classe, setClasse] = useState("");
  const [ordem, setOrdem] = useState<string>("media");
  const [objetivo, setObjetivo] = useState<string>("media");
  const lido = useRef(false);
  const campo = useRef<HTMLInputElement>(null);
  const caixa = useRef<HTMLDivElement>(null);

  const escolhidos = useMemo(() => vagas.filter((x): x is string => Boolean(x)), [vagas]);
  const preencher = (ids: string[]) => { setVagas(VAZIAS.map((_, i) => ids[i] ?? null)); setExemplo(VAZIAS.map(() => false)); };

  // Lê a escolha do link (?c=a,b,c) uma vez; depois, a URL acompanha a escolha para o link poder ser compartilhado.
  useEffect(() => {
    if (lido.current) return;
    lido.current = true;
    const ids = lerEscolhidos(new URLSearchParams(window.location.search).get("c"), itens);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a URL só existe no navegador; ler uma vez ao abrir é o caso de uso
    if (ids.length > 0) preencher(ids);
  }, [itens]);
  useEffect(() => {
    if (!lido.current) return;
    const url = new URL(window.location.href);
    if (escolhidos.length > 0 && !soExemplo) url.searchParams.set("c", escolhidos.join(",")); else url.searchParams.delete("c");
    window.history.replaceState(null, "", url.toString().replace(/%2C/gi, ",")); // vírgula legível no link compartilhado
  }, [escolhidos, soExemplo]);

  // A vaga aberta já mostra os mais bem avaliados (da classe do ranking) antes de digitar: o toque nunca dá em nada.
  const vazio = q.trim() === "";
  const resultados = useMemo(
    () => (aberta === null ? [] : !vazio ? buscarItens(itens, q, 8) : ranking(itens, tipo, "media", 8 + escolhidos.length, classe || undefined).filter((i) => !escolhidos.includes(i.id)).slice(0, 8)),
    [aberta, vazio, itens, q, tipo, escolhidos, classe],
  );
  const livre = exemplo.some(Boolean) ? exemplo.indexOf(true) : vagas.indexOf(null);
  const selecionados = escolhidos.map((x) => porId.get(x)!).filter(Boolean);
  const cor = (x: string) => CORES[Math.max(0, vagas.indexOf(x))];
  const res = useMemo(() => comparar(selecionados, tipo), [selecionados, tipo]);
  const decisao = useMemo(() => decidir(selecionados, tipo, Object.fromEntries(selecionados.map((i) => [i.id, ligacoes[i.id]?.custos]))), [selecionados, tipo, ligacoes]);
  const melhores = useMemo(() => sugestoesMelhores(selecionados, itens, tipo, objetivo), [selecionados, itens, tipo, objetivo]);
  const lista = useMemo(() => ranking(itens, tipo, ordem, 12, classe || undefined), [itens, tipo, ordem, classe]);
  const cls = useMemo(() => classes(itens), [itens]);

  const abrir = (i: number) => { setAberta(i); setQ(""); setAtivo(0); };
  const fechar = () => { setAberta(null); setQ(""); };
  // Ao abrir, o foco vai para o campo da vaga e a vaga sobe para o topo: a lista abre embaixo, acima da barra fixa do celular.
  useEffect(() => {
    if (aberta === null) return;
    campo.current?.focus();
    caixa.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [aberta]);
  // Tocar fora da vaga aberta fecha a busca.
  useEffect(() => {
    if (aberta === null) return;
    const fora = (e: PointerEvent) => { if (caixa.current && !caixa.current.contains(e.target as Node)) fechar(); };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberta]);

  const colocar = (item: ItemComparavel, vaga: number, origem: string) => {
    if (escolhidos.includes(item.id) && vagas[vaga] !== item.id) return;
    const novas = [...vagas]; novas[vaga] = item.id;
    setVagas(novas); setExemplo(exemplo.map((x, i) => x && i !== vaga)); fechar();
    const total = novas.filter(Boolean).length;
    track("tool_compare_added", { tool: TOOL[tipo], item_id: item.id, placement: origem, total });
    if (total >= 2) track("tool_compare_done", { tool: TOOL[tipo], total });
  };
  /** Do ranking: toma o lugar do exemplo e, sem exemplo, vai para a primeira vaga livre. */
  const adicionar = (item: ItemComparavel, origem: string) => {
    if (livre >= 0 && !escolhidos.includes(item.id)) colocar(item, livre, origem);
  };
  const remover = (x: string) => { setExemplo(exemplo.map((e, i) => e && vagas[i] !== x)); setVagas(vagas.map((y) => (y === x ? null : y))); };

  useEffect(() => {
    const t = limparTermo(q);
    if (t.length < 3) return;
    const h = setTimeout(() => track(resultados.length ? "tool_compare_search" : "tool_compare_search_no_results", { tool: TOOL[tipo], search_term: t }), 900);
    return () => clearTimeout(h);
  }, [q, resultados.length, tipo]);

  const teclas = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") { fechar(); return; }
    if (!resultados.length || aberta === null) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setAtivo((ativo + 1) % resultados.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAtivo((ativo - 1 + resultados.length) % resultados.length); }
    else if (e.key === "Enter") { e.preventDefault(); colocar(resultados[ativo] ?? resultados[0], aberta, "busca"); }
  };
  const palavra = tipo === "veiculos" ? "veículo" : "arma";
  const fem = tipo === "armas";
  const ordinal = fem ? ["a primeira", "a segunda", "a terceira"] : ["o primeiro", "o segundo", "o terceiro"];
  const opcaoId = (i: number) => `${id}-op-${i}`;

  return (
    <div>
      {/* 1. Escolher: cada vaga abre a própria busca */}
      <section aria-labelledby={`${id}-esc`} className="card p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id={`${id}-esc`} className="text-xl sm:text-2xl font-extrabold">{selecionados.length >= 2 ? "Lado a lado" : `Escolha até ${MAX_COMPARAR} ${tipo === "veiculos" ? "veículos" : "armas"}`}</h2>
        <p className="text-sm text-fg-muted">{soExemplo ? `Toque no nome e ponha ${fem ? "a sua" : "o seu"}` : "Toque para trocar"}</p>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 sm:items-start" aria-label="Escolhidos">
          {vagas.map((vid, i) => {
            const it = vid ? porId.get(vid) : undefined;
            const estaAberta = aberta === i;
            return (
              <li key={i} className={estaAberta ? "col-span-2 sm:col-span-3" : i === 2 ? "col-span-2 sm:col-span-1" : ""}>
                {estaAberta ? (
                  <div ref={caixa} className={`rounded-2xl border-2 ${CORES[i].borda} p-2.5 scroll-mt-24`}>
                    <div className="relative">
                      <label htmlFor={`${id}-q`} className="sr-only">Procurar {ordinal[i]} {palavra} pelo nome</label>
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-fg-subtle pointer-events-none"><Icon name="search" size={20} /></span>
                      <input ref={campo} id={`${id}-q`} type="search" role="combobox" aria-expanded={resultados.length > 0} aria-controls={`${id}-lista`} aria-autocomplete="list"
                        aria-activedescendant={resultados.length ? opcaoId(ativo) : undefined} autoComplete="off" enterKeyHint="search" value={q}
                        onChange={(e) => { setQ(e.target.value); setAtivo(0); }} onKeyDown={teclas}
                        placeholder={exemplos.length ? `Ex.: ${exemplos[0]}` : "Digite o nome"} className="field !pl-12 !pr-24 !min-h-14 text-lg" />
                      <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 chip !min-h-10" onClick={fechar}>Fechar</button>
                    </div>
                    {resultados.length > 0 && vazio && <p className="mt-2 px-1 text-sm text-fg-subtle">{classe ? `Os mais bem avaliados em ${classe}.` : "Os mais bem avaliados."} Toque para escolher ou digite um nome.</p>}
                    {resultados.length > 0 && (
                      <ul id={`${id}-lista`} role="listbox" aria-label="Resultados" className="mt-2 flex flex-col max-h-[60vh] overflow-y-auto">
                        {resultados.map((r, k) => {
                          const ja = escolhidos.includes(r.id) && vid !== r.id;
                          return (
                            <li key={r.id} id={opcaoId(k)} role="option" aria-selected={k === ativo} aria-disabled={ja}
                              className={`rounded-xl px-3 py-2.5 ${ja ? "opacity-50" : "cursor-pointer"} ${k === ativo ? "bg-ink-600" : ""}`}
                              onMouseEnter={() => setAtivo(k)} onClick={() => !ja && colocar(r, i, vazio ? "sugestao" : "busca")}>
                              <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                                <strong>{r.nome}{ja && <span className="text-fg-subtle font-normal"> · já está em outra vaga</span>}</strong>
                                <span className="text-sm text-fg-subtle">{r.classe}</span>
                              </span>
                              {ligacoes[r.id]?.real && <span className="block text-sm text-cyan">Lembra {ligacoes[r.id].real}</span>}
                              <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-fg-muted">
                                {estats.map((e) => <span key={e.id}>{e.curto} <strong className="text-fg">{typeof r.notas[e.id] === "number" ? fmtNota(r.notas[e.id]) : "—"}</strong></span>)}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {!vazio && resultados.length === 0 && <p className="mt-3 px-1 text-fg-muted">Nenhum{tipo === "armas" ? "a arma" : " veículo"} com esse nome nas fontes. Tente parte do nome ou o modelo base.</p>}
                  </div>
                ) : it ? (
                  <div className={`rounded-2xl border ${CORES[i].borda} p-2.5 sm:p-3 h-full min-h-16 flex items-center gap-1.5 sm:gap-2`}>
                    <button type="button" className="min-w-0 flex-1 text-left flex items-center gap-2" onClick={() => abrir(i)} aria-label={`Trocar ${it.nome}`}>
                      <span className={`hidden sm:block h-3 w-3 shrink-0 rounded-full ${CORES[i].barra}`} aria-hidden />
                      <span className="min-w-0"><strong className={`block leading-tight ${CORES[i].texto}`}>{it.nome}</strong><span className="block text-xs sm:text-sm text-fg-subtle">{it.classe}<span className="sr-only"> · toque para trocar</span></span></span>
                    </button>
                    <button type="button" className="chip !min-h-9 !px-2 shrink-0" onClick={() => remover(it.id)} aria-label={`Tirar ${it.nome} da comparação`}><Icon name="close" size={15} /></button>
                  </div>
                ) : (
                  <button type="button" className={`w-full rounded-2xl border border-dashed border-ink-500 ${i === 2 ? "px-3 py-2 min-h-11 sm:min-h-16" : "p-3 h-full min-h-16"} text-left text-fg-muted inline-flex items-center gap-2.5 hover:border-cyan hover:text-fg`} onClick={() => abrir(i)}>
                    <span className={`h-3 w-3 shrink-0 rounded-full ${CORES[i].barra} opacity-60`} aria-hidden />
                    <Icon name="search" size={16} />{i < 2 ? `Escolher ${ordinal[i]} ${palavra}` : `Escolher ${ordinal[2]} (opcional)`}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {/* 2. As notas, coladas na escolha: é o que a pessoa veio ver */}
        {selecionados.length > 0 && (
          <div data-notas-lado-a-lado className="mt-4 flex flex-col gap-3.5" aria-live="polite">
            {estats.map((e) => { const d = diferenca(selecionados, e.id); return (
              <div key={e.id}>
                <p className="flex items-baseline justify-between gap-2"><strong title={e.ajuda}>{e.curto}</strong>
                  {d && <span className={`text-right text-sm font-semibold ${d.lider ? cor(d.lider.id).texto : "text-fg-subtle"}`}>{d.lider ? <>{d.lider.nome} <span className="whitespace-nowrap">+{fmtNota(d.valor)}</span></> : "Empate"}</span>}</p>
                <ul className="mt-1 flex flex-col gap-1">
                  {selecionados.map((it) => {
                    const n = it.notas[e.id]; const melhor = res.melhores[e.id]?.includes(it.id);
                    return (
                      <li key={it.id} className="grid grid-cols-[1fr_2.4rem] items-center gap-2.5 text-sm">
                        <span className="h-3 rounded-full bg-ink-600 overflow-hidden" aria-hidden><span className={`block h-full rounded-full ${cor(it.id).barra}`} style={{ width: `${typeof n === "number" ? Math.max(2, n * 10) : 0}%` }} /></span>
                        <span className={`text-right font-display font-black ${melhor ? "text-ok" : ""}`}><span className="sr-only">{it.nome}: </span>{typeof n === "number" ? fmtNota(n) : "—"}{melhor && <span className="sr-only"> (melhor)</span>}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ); })}
          </div>
        )}
        {(escolhidos.length === 0 || soExemplo) && aberta === null && sugestoesIniciais.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="label text-fg-subtle mr-1">Comparações prontas</span>
            {sugestoesIniciais.map((s) => {
              const ids = s.split(","); const nomes = ids.map((x) => porId.get(x)?.nome).filter(Boolean);
              if (nomes.length !== ids.length) return null;
              return <button key={s} type="button" className="chip !h-auto !whitespace-normal text-left py-2" onClick={() => { preencher(ids); track("tool_compare_done", { tool: TOOL[tipo], total: ids.length, placement: "pronta" }); }}>{nomes.join(" x ")}</button>;
            })}
          </div>
        )}
      </section>

      {/* 3. Já tenho os dois: qual ficar, qual registrar, qual vender */}
      {decisao.length > 0 && (
        <section data-decisao aria-labelledby={`${id}-dec`} className="mt-6 card border-gold/50 p-4 sm:p-6" aria-live="polite">
          <h2 id={`${id}-dec`} className="text-xl sm:text-2xl font-extrabold">Já tem os {selecionados.length === 2 ? "dois" : "três"}? Decide aqui</h2>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {decisao.map((d) => (
              <li key={d.id} data-decisao-de={d.id} className="rounded-xl border border-ink-600 p-3.5">
                <p className="text-sm text-fg-subtle">{d.pergunta}</p>
                <p className={`mt-0.5 text-lg font-bold leading-tight ${d.escolhido ? cor(d.escolhido).texto : "text-fg-muted"}`}>{d.escolhido ? porId.get(d.escolhido)?.nome : "Não dá pra cravar"}</p>
                <p className="mt-1 text-sm text-fg-muted">{d.frase}</p>
                {d.valores && <p className="mt-1.5 whitespace-pre-line text-sm text-fg-subtle">{d.valores}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 4. O que você procura: quem passa dos escolhidos, na mesma classe */}
      {selecionados.length > 0 && (
        <section data-sugestoes aria-labelledby={`${id}-sug`} className="mt-6 card p-4 sm:p-6">
          <h2 id={`${id}-sug`} className="text-xl sm:text-2xl font-extrabold">Tem coisa melhor?</h2>
          <p className="mt-1 text-fg-muted">Diz o que importa pra você e a gente procura na mesma classe.</p>
          <div role="group" aria-label="O que você procura" className="mt-3 flex flex-wrap gap-2">
            {[{ id: "media", curto: "Uso geral" }, ...estats].map((e) => (
              <button key={e.id} type="button" aria-pressed={objetivo === e.id} className={`chip !min-h-10`}
                onClick={() => { setObjetivo(e.id); track("filter_use", { tool: TOOL[tipo], filter: "objetivo", value: e.id }); }}>{e.curto}</button>
            ))}
          </div>
          <div aria-live="polite" className="mt-3">
            {melhores.length === 0 ? <p className="text-fg-muted">Nenhum{fem ? "a" : ""} da mesma classe passa disso. Você já está com o topo.</p> : (
              <ul className="grid gap-2.5 sm:grid-cols-3">
                {melhores.map(({ item: it, nota, ganho }) => (
                  <li key={it.id} className="rounded-xl border border-ink-600 p-3 flex items-center gap-3">
                    <span className="min-w-0 flex-1"><strong className="block leading-tight">{it.nome}</strong>
                      <span className="block text-sm text-fg-subtle">{objetivo === "media" ? "Média" : "Nota"} {fmtNota(nota)} <strong className="text-ok">+{fmtNota(ganho)}</strong></span>
                      {ligacoes[it.id]?.ficha && <Link className="link text-sm" href={ligacoes[it.id].ficha!.url}>Onde achar</Link>}</span>
                    <button type="button" className="chip !min-h-10 shrink-0" disabled={vagas.indexOf(null) < 0} aria-label={`Comparar ${it.nome}`} onClick={() => colocar(it, vagas.indexOf(null), "sugestao_melhor")}>Comparar</button>
                  </li>
                ))}
              </ul>
            )}
            {melhores.length > 0 && !vagas.includes(null) && <p className="mt-2 text-sm text-fg-subtle">As três vagas estão cheias: tire um{fem ? "a" : ""} lá em cima para comparar.</p>}
          </div>
        </section>
      )}

      {/* 5. Detalhes dos escolhidos */}
      {selecionados.length > 0 && (
        <section aria-labelledby={`${id}-cmp`} className="mt-6 card p-4 sm:p-6">
          <h2 id={`${id}-cmp`} className="text-xl sm:text-2xl font-extrabold">{selecionados.length === 1 ? "Escolha mais um para comparar" : "Resumo e detalhes"}</h2>
          {selecionados.some((it) => ligacoes[it.id]) && (
            <ul data-ligacoes-do-comparador className="mt-6 grid gap-2.5 sm:grid-cols-3">
              {selecionados.filter((it) => ligacoes[it.id]).map((it) => { const l = ligacoes[it.id]; return (
                <li key={it.id} className="rounded-xl border border-ink-600 p-3.5">
                  <p className={`font-semibold leading-tight ${cor(it.id).texto}`}>{it.nome}</p>
                  {l.real && <p className="mt-1 text-sm text-fg-muted">Na vida real, lembra: <Link className="link font-semibold" href={l.lista} onClick={() => track("real_car_result_clicked", { tool: TOOL[tipo], item_id: it.id, placement: "comparador" })}>{l.real}</Link></p>}
                  {l.custo && <p className="mt-1 text-sm text-gold">{l.custo}</p>}
                  {l.ficha && <p className="mt-1.5 text-sm"><Link className="link inline-flex items-start gap-1.5" href={l.ficha.url}><Icon name="pin" size={15} /><span>Onde achar: {l.ficha.titulo}</span></Link></p>}
                </li>); })}
            </ul>
          )}

          {res.veredito.length > 0 && (
            <div className="mt-6 rounded-2xl border border-ink-600 p-4">
              <p className="label text-gold mb-2">Quem ganha em quê</p>
              <ul className="flex flex-col gap-1 list-disc pl-5 text-fg-muted">{res.veredito.map((v) => <li key={v}>{v}</li>)}</ul>
              <p className="mt-2 text-sm text-fg-subtle">Média das notas: {selecionados.map((it) => `${it.nome} ${media(it, tipo) !== null ? fmtNota(media(it, tipo)!) : "—"}`).join(" · ")}. A média é nossa conta, não é nota do jogo: o melhor depende do que você quer.</p>
            </div>
          )}

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-[0.95rem] min-w-[30rem]">
              <caption className="sr-only">Ficha de cada {palavra} escolhido</caption>
              <thead><tr className="text-left"><th className="p-2.5 font-medium text-fg-subtle">Dado</th>{selecionados.map((it) => <th key={it.id} scope="col" className={`p-2.5 font-semibold ${cor(it.id).texto}`}>{it.nome}</th>)}</tr></thead>
              <tbody>
                <tr className="border-t border-ink-600"><th scope="row" className="p-2.5 text-left font-medium text-fg-subtle">Classe</th>{selecionados.map((it) => <td key={it.id} className="p-2.5">{it.classe}</td>)}</tr>
                {[...new Set(selecionados.flatMap((it) => it.detalhes.map((d) => d.rotulo)))].map((rot) => (
                  <tr key={rot} className="border-t border-ink-600"><th scope="row" className="p-2.5 text-left font-medium text-fg-subtle">{rot}</th>{selecionados.map((it) => <td key={it.id} className="p-2.5">{it.detalhes.find((d) => d.rotulo === rot)?.valor ?? <span className="text-fg-subtle">sem dado</span>}</td>)}</tr>
                ))}
                <tr className="border-t border-ink-600"><th scope="row" className="p-2.5 text-left font-medium text-fg-subtle">Conferência</th>{selecionados.map((it) => (
                  <td key={it.id} className="p-2.5">
                    <span className={it.conferencia === "duas_fontes" ? "text-ok" : it.conferencia === "divergem" ? "text-orange" : "text-fg-muted"}>{conferenciaNome[it.conferencia]}</span>
                    {it.divergencias && <span className="block text-sm text-fg-subtle">{Object.entries(it.divergencias).map(([k, vs]) => `${estats.find((e) => e.id === k)?.curto}: ${vs.map(fmtNota).join(" ou ")}`).join("; ")}</span>}
                    <span className="block text-sm">{it.fontes.map((f, j) => <span key={f.url}>{j > 0 ? " · " : ""}<a className="underline underline-offset-4 text-fg-subtle hover:text-fg" href={f.url} rel="noopener nofollow" target="_blank">{f.nome}</a></span>)}</span>
                  </td>
                ))}</tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="chip" onClick={() => preencher([])}><Icon name="close" size={15} />Limpar</button>
            {selecionados.length >= 2 && <button type="button" className="chip" onClick={async () => {
              try { await navigator.clipboard.writeText(window.location.href); track("share", { method: "copiar_link", content_type: TOOL[tipo] }); } catch { /* sem área de transferência */ }
            }}><Icon name="share" size={15} />Copiar o link desta comparação</button>}
          </p>
        </section>
      )}

      {/* 6. Ranking para escolher sem saber o nome */}
      <section aria-labelledby={`${id}-rk`} className="mt-6">
        <h2 id={`${id}-rk`} className="text-xl sm:text-2xl font-extrabold">Não sabe o nome? Comece pelos melhores</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-fg-muted">Ordenar por
            <select className="field !min-h-10 !py-1 !w-auto" value={ordem} onChange={(e) => { setOrdem(e.target.value); track("filter_use", { tool: TOOL[tipo], filter: "ordem", value: e.target.value }); }}>
              <option value="media">Média das notas</option>
              {estats.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-fg-muted">Classe
            <select className="field !min-h-10 !py-1 !w-auto" value={classe} onChange={(e) => { setClasse(e.target.value); track("filter_use", { tool: TOOL[tipo], filter: "classe", value: e.target.value }); }}>
              <option value="">Todas</option>
              {cls.map((c) => <option key={c.nome} value={c.nome}>{c.nome} ({c.total})</option>)}
            </select>
          </label>
        </div>
        <ol className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {lista.map((it, i) => {
            const ja = escolhidos.includes(it.id);
            const nota = ordem === "media" ? media(it, tipo) : it.notas[ordem];
            return (
              <li key={it.id} className="card p-3 flex items-center gap-3">
                <span className="font-display font-black text-fg-subtle w-6 text-right">{i + 1}</span>
                <span className="min-w-0 flex-1"><strong className="block leading-tight">{it.nome}</strong><span className="text-sm text-fg-subtle">{it.classe} · {ordem === "media" ? "média" : estats.find((e) => e.id === ordem)?.curto.toLowerCase()} {nota !== null && nota !== undefined ? fmtNota(nota) : "—"}</span></span>
                <button type="button" className="chip !min-h-10" disabled={ja || livre < 0} aria-label={`Comparar ${it.nome}`} onClick={() => adicionar(it, "ranking")}>{ja ? "Escolhido" : "Comparar"}</button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
