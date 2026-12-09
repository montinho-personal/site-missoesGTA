"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "../Icon";
import { track } from "@/lib/analytics";
import { limparTermo } from "@/lib/cofres";
import {
  ESTATISTICAS, MAX_COMPARAR, buscarItens, classes, comparar, conferenciaNome, fmtNota, lerEscolhidos, media, ranking,
  type ItemComparavel, type TipoComparavel,
} from "@/lib/comparador";

/** Uma cor por vaga: a mesma na etiqueta, na barra e no cabeçalho da tabela. */
const CORES = [
  { texto: "text-pink", barra: "bg-pink", borda: "border-pink" },
  { texto: "text-cyan", barra: "bg-cyan", borda: "border-cyan" },
  { texto: "text-gold", barra: "bg-gold", borda: "border-gold" },
];
const TOOL: Record<TipoComparavel, string> = { veiculos: "comparador_veiculos", armas: "comparador_armas" };

export function Comparador({ tipo, itens, exemplos, sugestoesIniciais }: { tipo: TipoComparavel; itens: ItemComparavel[]; exemplos: string[]; sugestoesIniciais: string[] }) {
  const id = useId();
  const estats = ESTATISTICAS[tipo];
  const porId = useMemo(() => new Map(itens.map((i) => [i.id, i])), [itens]);
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [ativo, setAtivo] = useState(0);
  const [foco, setFoco] = useState(false);
  const [classe, setClasse] = useState("");
  const [ordem, setOrdem] = useState<string>("media");
  const lido = useRef(false);
  const campo = useRef<HTMLInputElement>(null);

  // Lê a escolha do link (?c=a,b,c) uma vez; depois, a URL acompanha a escolha para o link poder ser compartilhado.
  useEffect(() => {
    if (lido.current) return;
    lido.current = true;
    const ids = lerEscolhidos(new URLSearchParams(window.location.search).get("c"), itens);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a URL só existe no navegador; ler uma vez ao abrir é o caso de uso
    if (ids.length > 0) setEscolhidos(ids);
  }, [itens]);
  useEffect(() => {
    if (!lido.current) return;
    const url = new URL(window.location.href);
    if (escolhidos.length > 0) url.searchParams.set("c", escolhidos.join(",")); else url.searchParams.delete("c");
    window.history.replaceState(null, "", url.toString().replace(/%2C/gi, ",")); // vírgula legível no link compartilhado
  }, [escolhidos]);

  const busca = useMemo(() => buscarItens(itens, q, 8), [itens, q]);
  // Campo vazio e em foco: já mostra os mais bem avaliados (da classe escolhida no ranking), para o toque nunca dar em nada.
  const vazio = q.trim() === "";
  const resultados = useMemo(
    () => (!vazio ? busca : foco ? ranking(itens, tipo, "media", 8 + escolhidos.length, classe || undefined).filter((i) => !escolhidos.includes(i.id)).slice(0, 8) : []),
    [vazio, busca, foco, itens, tipo, escolhidos, classe],
  );
  // O campo vai para o topo: a lista abre embaixo dele, acima da barra fixa do celular.
  const abrirBusca = () => { campo.current?.focus(); campo.current?.scrollIntoView({ block: "start", behavior: "smooth" }); };
  const cheio = escolhidos.length >= MAX_COMPARAR;
  const selecionados = escolhidos.map((x) => porId.get(x)!).filter(Boolean);
  const res = useMemo(() => comparar(selecionados, tipo), [selecionados, tipo]);
  const lista = useMemo(() => ranking(itens, tipo, ordem, 12, classe || undefined), [itens, tipo, ordem, classe]);
  const cls = useMemo(() => classes(itens), [itens]);

  const adicionar = (item: ItemComparavel, origem: string) => {
    if (escolhidos.includes(item.id) || cheio) return;
    setEscolhidos([...escolhidos, item.id]);
    setQ(""); setAtivo(0);
    track("tool_compare_added", { tool: TOOL[tipo], item_id: item.id, placement: origem, total: escolhidos.length + 1 });
    if (escolhidos.length + 1 >= 2) track("tool_compare_done", { tool: TOOL[tipo], total: escolhidos.length + 1 });
    campo.current?.focus();
  };
  const remover = (x: string) => setEscolhidos(escolhidos.filter((y) => y !== x));

  useEffect(() => {
    const t = limparTermo(q);
    if (t.length < 3) return;
    const h = setTimeout(() => track(resultados.length ? "tool_compare_search" : "tool_compare_search_no_results", { tool: TOOL[tipo], search_term: t }), 900);
    return () => clearTimeout(h);
  }, [q, resultados.length, tipo]);

  const teclas = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!resultados.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setAtivo((ativo + 1) % resultados.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAtivo((ativo - 1 + resultados.length) % resultados.length); }
    else if (e.key === "Enter") { e.preventDefault(); adicionar(resultados[ativo] ?? resultados[0], "busca"); }
    else if (e.key === "Escape") setQ("");
  };
  const palavra = tipo === "veiculos" ? "veículo" : "arma";
  const opcaoId = (i: number) => `${id}-op-${i}`;

  return (
    <div>
      {/* 1. Escolher */}
      <section aria-labelledby={`${id}-esc`} className="card p-4 sm:p-6">
        <h2 id={`${id}-esc`} className="text-xl sm:text-2xl font-extrabold">Escolha até {MAX_COMPARAR} {tipo === "veiculos" ? "veículos" : "armas"}</h2>
        <p className="mt-1 text-fg-muted">Digite o nome. A lista já mostra as notas: toque para colocar na comparação.</p>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-3" aria-label="Escolhidos">
          {Array.from({ length: MAX_COMPARAR }, (_, i) => {
            const it = selecionados[i];
            return (
              <li key={i} className={`rounded-2xl border ${it ? CORES[i].borda : "border-dashed border-ink-500"} p-3 min-h-16 flex items-center gap-2`}>
                {it ? (
                  <>
                    <span className={`h-3 w-3 shrink-0 rounded-full ${CORES[i].barra}`} aria-hidden />
                    <span className="min-w-0 flex-1"><strong className="block leading-tight">{it.nome}</strong><span className="text-sm text-fg-subtle">{it.classe}</span></span>
                    <button type="button" className="chip !min-h-9 !px-2.5" onClick={() => remover(it.id)} aria-label={`Tirar ${it.nome} da comparação`}><Icon name="close" size={15} /></button>
                  </>
                ) : (
                  <button type="button" className="w-full h-full text-left text-fg-subtle text-sm inline-flex items-center gap-2 hover:text-fg" onClick={abrirBusca} disabled={i > selecionados.length}>
                    <Icon name="search" size={16} />{i === 0 ? `Escolher o primeiro ${palavra}` : i === 1 ? `Escolher o segundo ${palavra}` : "Escolher o terceiro (opcional)"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <div className="relative mt-4">
          <label htmlFor={`${id}-q`} className="sr-only">Procurar {palavra} pelo nome</label>
          <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-fg-subtle pointer-events-none"><Icon name="search" size={20} /></span>
          <input ref={campo} id={`${id}-q`} type="search" role="combobox" aria-expanded={resultados.length > 0} aria-controls={`${id}-lista`} aria-autocomplete="list"
            aria-activedescendant={resultados.length ? opcaoId(ativo) : undefined} autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); setAtivo(0); }} onKeyDown={teclas} onFocus={() => setFoco(true)} onBlur={() => setTimeout(() => setFoco(false), 200)}
            disabled={cheio} placeholder={cheio ? `Já tem ${MAX_COMPARAR}. Tire um para trocar.` : exemplos.length ? `Ex.: ${exemplos.slice(0, 3).join(", ")}` : "Nome"} className="field !pl-12 !min-h-14 text-lg scroll-mt-24" />
          </div>
          {resultados.length > 0 && vazio && <p className="mt-2 text-sm text-fg-subtle">{classe ? `Os mais bem avaliados em ${classe}.` : "Os mais bem avaliados."} Toque para escolher ou digite um nome.</p>}
          {resultados.length > 0 && (
            <ul id={`${id}-lista`} role="listbox" aria-label="Resultados" className="card mt-2 p-1.5 flex flex-col">
              {resultados.map((r, i) => {
                const ja = escolhidos.includes(r.id);
                return (
                  <li key={r.id} id={opcaoId(i)} role="option" aria-selected={i === ativo} aria-disabled={ja}
                    className={`rounded-xl px-3 py-2.5 cursor-pointer ${i === ativo ? "bg-ink-600" : ""} ${ja ? "opacity-50" : ""}`}
                    onMouseEnter={() => setAtivo(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => adicionar(r, vazio ? "sugestao" : "busca")}>
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <strong>{r.nome}{ja && <span className="text-fg-subtle font-normal"> · já escolhido</span>}</strong>
                      <span className="text-sm text-fg-subtle">{r.classe}</span>
                    </span>
                    <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-fg-muted">
                      {estats.map((e) => <span key={e.id}>{e.curto} <strong className="text-fg">{typeof r.notas[e.id] === "number" ? fmtNota(r.notas[e.id]) : "—"}</strong></span>)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {q.trim().length >= 2 && resultados.length === 0 && <p className="mt-3 text-fg-muted">Nenhum{tipo === "armas" ? "a arma" : " veículo"} com esse nome nas fontes. Tente parte do nome ou o modelo base.</p>}
        </div>
        {escolhidos.length === 0 && sugestoesIniciais.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="label text-fg-subtle mr-1">Comparações prontas</span>
            {sugestoesIniciais.map((s) => {
              const ids = s.split(","); const nomes = ids.map((x) => porId.get(x)?.nome).filter(Boolean);
              if (nomes.length !== ids.length) return null;
              return <button key={s} type="button" className="chip !h-auto !whitespace-normal text-left py-2" onClick={() => { setEscolhidos(ids); track("tool_compare_done", { tool: TOOL[tipo], total: ids.length, placement: "pronta" }); }}>{nomes.join(" x ")}</button>;
            })}
          </div>
        )}
      </section>

      {/* 2. Comparar */}
      {selecionados.length > 0 && (
        <section aria-labelledby={`${id}-cmp`} className="mt-6 card p-4 sm:p-6" aria-live="polite">
          <h2 id={`${id}-cmp`} className="text-xl sm:text-2xl font-extrabold">{selecionados.length === 1 ? "Escolha mais um para comparar" : "Lado a lado"}</h2>
          <div className="mt-4 flex flex-col gap-5">
            {estats.map((e) => (
              <div key={e.id}>
                <p className="flex items-baseline justify-between gap-2"><strong>{e.nome}</strong><span className="text-sm text-fg-subtle">{e.ajuda}</span></p>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {selecionados.map((it, i) => {
                    const n = it.notas[e.id]; const melhor = res.melhores[e.id]?.includes(it.id);
                    return (
                      <li key={it.id} className="grid grid-cols-[minmax(0,9rem)_1fr_3.2rem] sm:grid-cols-[minmax(0,14rem)_1fr_3.5rem] items-center gap-2.5 text-sm">
                        <span className={`truncate ${CORES[i].texto}`}>{it.nome}</span>
                        <span className="h-3 rounded-full bg-ink-600 overflow-hidden" aria-hidden><span className={`block h-full rounded-full ${CORES[i].barra}`} style={{ width: `${typeof n === "number" ? Math.max(2, n * 10) : 0}%` }} /></span>
                        <span className={`text-right font-display font-black ${melhor ? "text-ok" : ""}`}>{typeof n === "number" ? fmtNota(n) : "—"}{melhor && <span className="sr-only"> (melhor)</span>}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {res.veredito.length > 0 && (
            <div className="mt-6 rounded-2xl border border-ink-600 p-4">
              <p className="label text-gold mb-2">Resumo</p>
              <ul className="flex flex-col gap-1 list-disc pl-5 text-fg-muted">{res.veredito.map((v) => <li key={v}>{v}</li>)}</ul>
              <p className="mt-2 text-sm text-fg-subtle">Média das notas: {selecionados.map((it) => `${it.nome} ${media(it, tipo) !== null ? fmtNota(media(it, tipo)!) : "—"}`).join(" · ")}. A média é nossa conta, não é nota do jogo: o melhor depende do que você quer.</p>
            </div>
          )}

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-[0.95rem] min-w-[30rem]">
              <caption className="sr-only">Ficha de cada {palavra} escolhido</caption>
              <thead><tr className="text-left"><th className="p-2.5 font-medium text-fg-subtle">Dado</th>{selecionados.map((it, i) => <th key={it.id} scope="col" className={`p-2.5 font-semibold ${CORES[i].texto}`}>{it.nome}</th>)}</tr></thead>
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
            <button type="button" className="chip" onClick={() => setEscolhidos([])}><Icon name="close" size={15} />Limpar</button>
            {selecionados.length >= 2 && <button type="button" className="chip" onClick={async () => {
              try { await navigator.clipboard.writeText(window.location.href); track("share", { method: "copiar_link", content_type: TOOL[tipo] }); } catch { /* sem área de transferência */ }
            }}><Icon name="share" size={15} />Copiar o link desta comparação</button>}
          </p>
        </section>
      )}

      {/* 3. Ranking para escolher sem saber o nome */}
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
                <button type="button" className="chip !min-h-10" disabled={ja || cheio} aria-label={`Comparar ${it.nome}`} onClick={() => adicionar(it, "ranking")}>{ja ? "Escolhido" : "Comparar"}</button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
