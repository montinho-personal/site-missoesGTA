"use client";
import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { track } from "@/lib/analytics";
import { buscarFamosos, buscarMarcas, buscarVidaReal, type GrupoFamosos, type GrupoVR, type LinhaVR } from "@/lib/vida-real";

export interface FichaVR { url: string; titulo: string }
export type TipoVR = "veiculos" | "armas";
const T: Record<TipoVR, { tool: string; coisa: string; daMarca: string; pergunta: string; rotulo: string; comparar: string; assunto: string; plural: string }> = {
  veiculos: { tool: "vida-real", coisa: "carro", daMarca: "Lembra um carro da", pergunta: "Qual carro de verdade ou de filme você procura?", rotulo: "Marca, modelo ou filme", comparar: "comparar-veiculos", assunto: "veiculo", plural: "carros" },
  armas: { tool: "vida-real-armas", coisa: "arma", daMarca: "Lembra", pergunta: "Qual arma de verdade você procura?", rotulo: "Marca ou modelo da arma de verdade", comparar: "comparar-armas", assunto: "arma", plural: "armas" },
};

function Linha({ l, game, fichas, origem, tipo }: { l: LinhaVR; game: string; fichas: Record<string, FichaVR>; origem: string; tipo: TipoVR }) {
  const t = T[tipo];
  const onde = l.fichas.map((id) => fichas[id]).filter(Boolean);
  return (
    <li className="card p-4">
      <p className="text-sm text-fg-subtle">{l.modeloReal ? "Lembra" : t.daMarca} <strong className="text-fg">{l.real}</strong></p>
      <p className="mt-1 text-xl font-extrabold leading-tight">{l.nomeJogo}</p>
      <p className="mt-0.5 text-sm text-fg-muted">{l.classe} · nome no jogo</p>
      {l.versoes && l.versoes.length > 1 && <p className="mt-2 text-sm text-fg-muted">{l.versoes.length} versões no jogo: {l.versoes.slice(0, 6).join(", ")}{l.versoes.length > 6 ? ` e mais ${l.versoes.length - 6}` : ""}.</p>}
      {l.verificando && <p className="mt-2 text-sm text-fg-muted"><span data-em-verificacao className="badge tone-gold mr-1.5"><Icon name="radar" size={12} />Em verificação</span>{l.outras?.length ? "As fontes não concordam." : "Por enquanto, só uma origem aponta esse carro."}</p>}
      {l.outras?.map((o) => <p key={o.real} className="mt-2 text-sm text-fg-muted">Para outra fonte, lembra <strong className="text-fg">{o.real}</strong> ({o.fontes.map((f, i) => <span key={f.url + f.nome}>{i > 0 && ", "}<a className="underline" href={f.url} rel="noopener nofollow" target="_blank">{f.nome}</a></span>)}).</p>)}
      {l.tambem && <p className="mt-2 text-sm text-fg-muted">Uma das fontes também cita: {l.tambem}.</p>}
      {l.divergencia && <p className="mt-2 text-sm text-orange">{l.divergencia}</p>}
      {onde.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {onde.map((f) => <li key={f.url}><Link className="link inline-flex items-start gap-1.5" href={f.url} onClick={() => track("real_car_result_clicked", { tool: t.tool, item_id: l.id, placement: origem })}><Icon name="pin" size={16} /><span>Onde achar: {f.titulo}</span></Link></li>)}
        </ul>
      )}
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {!l.semNotas && <Link className="link" href={`/${game}/${t.comparar}/?c=${(l.comparar ?? [l.id]).join(",")}`}>Ver as notas</Link>}
        <span className="text-fg-subtle">Fontes: {l.fontes.map((f, i) => <span key={f.url}>{i > 0 && ", "}{f.semLink ? f.nome : <a className="underline" href={f.url} rel="noopener nofollow" target="_blank">{f.nome}</a>}</span>)}</span>
      </p>
    </li>
  );
}

export function TradutorVidaReal({ game, grupos, fichas, famosos, exemplos, tipo = "veiculos" }: { game: string; grupos: GrupoVR[]; fichas: Record<string, FichaVR>; famosos: GrupoFamosos[]; exemplos: string[]; tipo?: TipoVR }) {
  const id = useId();
  const t = T[tipo];
  const [q, setQ] = useState("");
  // A busca do site e os convites chegam aqui com ?q=.
  useEffect(() => {
    const inicial = new URLSearchParams(window.location.search).get("q")?.slice(0, 60);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a URL só existe no navegador; ler uma vez ao abrir é o caso de uso
    if (inicial) setQ(inicial);
  }, []);
  const linhas = useMemo(() => grupos.flatMap((g) => g.linhas), [grupos]);
  const achados = useMemo(() => buscarVidaReal(linhas, q), [linhas, q]);
  const marcas = useMemo(() => buscarMarcas(grupos, q), [grupos, q]);
  const deFilme = useMemo(() => buscarFamosos(famosos, q), [famosos, q]);
  const buscando = q.trim().length >= 2;
  const nada = buscando && achados.length === 0 && marcas.length === 0 && deFilme.length === 0;

  useEffect(() => {
    if (!buscando) return;
    // A medição nunca leva o que a pessoa digitou (diretriz 8): só se achou ou não.
    const h = setTimeout(() => track(achados.length || marcas.length || deFilme.length ? "real_car_search" : "real_car_search_no_results", { tool: t.tool, total: achados.length }), 900);
    return () => clearTimeout(h);
  }, [buscando, achados.length, marcas.length, deFilme.length, t.tool]);

  return (
    <div>
      <section className="card p-4 sm:p-6" aria-labelledby={`${id}-t`}>
        <h2 id={`${id}-t`} className="text-xl font-extrabold">{t.pergunta}</h2>
        <div className="relative mt-3">
          <label htmlFor={`${id}-q`} className="sr-only">{t.rotulo}</label>
          <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-fg-subtle pointer-events-none"><Icon name="search" size={20} /></span>
          <input id={`${id}-q`} type="search" autoComplete="off" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={exemplos.length ? `Ex.: ${exemplos[0]}` : "Digite a marca ou o modelo"} className="field !pl-12 !min-h-14 text-lg" />
        </div>
        {exemplos.length > 0 && (
          <p className="mt-3 flex flex-wrap gap-2" aria-label="Exemplos de busca">
            {exemplos.map((e) => <button key={e} type="button" className="chip" onClick={() => { setQ(e); track("filter_use", { tool: t.tool, filter: "exemplo", value: e }); }}>{e}</button>)}
          </p>
        )}
        <div aria-live="polite">
          {buscando && marcas.length > 0 && (
            <ul className="mt-4 flex flex-col gap-1.5 text-fg-muted">
              {marcas.filter((g) => g.marcasDoJogo.length > 0).map((g) => <li key={g.ancora}>No jogo, quem lembra a <strong className="text-fg">{g.marcaReal}</strong> é a <strong className="text-fg">{g.marcasDoJogo.join(" e a ")}</strong>. <a className="link" href={`#${g.ancora}`}>Ver a lista</a></li>)}
            </ul>
          )}
          {buscando && deFilme.length > 0 && (
            <ul className="mt-4 flex flex-col gap-2">
              {deFilme.map((f) => fichas[f.ficha] && <li key={f.ficha} className="card p-4"><p className="text-sm text-fg-subtle">{f.obra}</p><p className="mt-1 text-lg font-extrabold leading-tight">{f.rotulo}</p><p className="mt-2"><Link className="link inline-flex items-start gap-1.5" href={fichas[f.ficha].url} onClick={() => track("real_car_result_clicked", { tool: "vida-real", item_id: f.ficha, placement: "busca_filme" })}><Icon name="pin" size={16} /><span>Onde achar: {fichas[f.ficha].titulo}</span></Link></p></li>)}
            </ul>
          )}
          {buscando && achados.length > 0 && <ul className="mt-4 grid gap-3 sm:grid-cols-2">{achados.map((l) => <Linha key={l.id} l={l} game={game} fichas={fichas} origem="busca" tipo={tipo} />)}</ul>}
          {nada && <p className="mt-4 text-fg-muted">{tipo === "armas" ? "Ainda não temos essa arma conferida em duas fontes." : "Ainda não achamos fonte que ligue esse carro ao jogo."} Não vamos chutar: veja a lista por marca aqui embaixo ou <Link className="link" href={`/enviar-descoberta/?tipo=correcao&assunto=${t.assunto}`}>avise a gente</Link> se você sabe qual é.</p>}
        </div>
      </section>

      <nav className="mt-8" aria-label="Marcas de verdade">
        <p className="label text-fg-subtle mb-2">{tipo === "armas" ? "Ir direto para a arma" : "Ir direto para a marca"}</p>
        <ul className="flex flex-wrap gap-2">{famosos.length > 0 && <li><a className="chip" href="#filmes-e-famosos">Filmes e famosos</a></li>}{grupos.map((g) => <li key={g.ancora}><a className="chip" href={`#${g.ancora}`}>{g.marcaReal}{g.linhas.length > 0 && <span className="text-fg-subtle"> {g.linhas.length}</span>}</a></li>)}</ul>
      </nav>

      {famosos.length > 0 && (
        <section id="filmes-e-famosos" className="mt-10 scroll-mt-24" aria-labelledby={`${id}-famosos`}>
          <h2 id={`${id}-famosos`} className="text-2xl sm:text-3xl font-extrabold">Carros de filmes, de jogos e de famosos no GTA 6</h2>
          <p className="mt-2 text-fg-muted">O jogo não usa o nome de nenhum filme. São homenagens que as fontes de cada ficha apontam: o carro do Dom, o da Barbie, o Ecto-1. Toque para ver onde achar.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {famosos.map((g) => (
              <div key={g.obra} className="card p-4">
                <h3 className="text-lg font-extrabold leading-tight">{g.obra}</h3>
                <ul className="mt-2 flex flex-col gap-2">
                  {g.itens.map((i) => fichas[i.ficha] && <li key={i.ficha}><Link className="link inline-flex items-start gap-1.5" href={fichas[i.ficha].url} onClick={() => track("real_car_result_clicked", { tool: "vida-real", item_id: i.ficha, placement: "filmes" })}><Icon name="pin" size={16} /><span>{i.rotulo}</span></Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {grupos.map((g) => (
        <section key={g.ancora} id={g.ancora} className="mt-10 scroll-mt-24" aria-labelledby={`${id}-${g.ancora}`}>
          <h2 id={`${id}-${g.ancora}`} className="text-2xl sm:text-3xl font-extrabold">{g.marcaReal} no GTA 6</h2>
          {g.marcasDoJogo.length > 0
            ? <p className="mt-2 text-fg-muted">Não existe {g.marcaReal} com esse nome no jogo. Quem lembra a marca é a <strong className="text-fg">{g.marcasDoJogo.join(" e a ")}</strong>, segundo {g.fontesDaMarca.map((f, i) => <span key={f.url}>{i > 0 && (i === g.fontesDaMarca.length - 1 ? " e " : ", ")}<a className="link" href={f.url} rel="noopener nofollow" target="_blank">{f.nome}</a></span>)}.</p>
            : <p className="mt-2 text-fg-muted">Não existe {g.marcaReal} com esse nome no jogo. {tipo === "armas" ? "Segundo as fontes, este é o modelo que lembra:" : "Estes são os carros que as fontes dizem que lembram a marca."}</p>}
          {g.linhas.length > 0
            ? <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{g.linhas.map((l) => <Linha key={l.id} l={l} game={game} fichas={fichas} origem="lista" tipo={tipo} />)}</ul>
            : <p className="mt-3 text-sm text-fg-subtle">Ainda não temos um modelo dessa marca conferido em duas fontes.</p>}
          {g.fichasDaMarca.length > 0 && (
            <div className="mt-4">
              <h3 className="font-bold">Carros da {g.marcasDoJogo.join(" e da ")} com lugar no arquivo</h3>
              <p className="text-sm text-fg-subtle">A ligação aqui é só de marca: as fontes não dizem o modelo de verdade de cada um.</p>
              <ul className="mt-2 flex flex-col gap-1.5">{g.fichasDaMarca.map((fid) => fichas[fid] && <li key={fid}><Link className="link inline-flex items-start gap-1.5" href={fichas[fid].url}><Icon name="pin" size={16} /><span>{fichas[fid].titulo}</span></Link></li>)}</ul>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
