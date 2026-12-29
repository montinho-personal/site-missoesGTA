import Link from "next/link";
import { formatDate } from "@/lib/labels";
import { chaveDoLink, MIN_VENDAS, MIN_VISITAS, ORDENS, PERIODOS, TIPOS, tipoDoLink, type Desempenho, type Filtros, type Gasto, type Link as LinkRastreavel, type Veredito } from "@/lib/desempenho-links";
import { rotuloDaOrigem } from "@/lib/visitas";

const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (n: number) => n.toLocaleString("pt-BR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const num = (n: number) => n.toLocaleString("pt-BR");
const nome = (l: LinkRastreavel) => l.campaign || "sem campanha";
const rotulo = (l: LinkRastreavel) => rotuloDaOrigem({ utm_source: l.source, utm_medium: l.medium });

const VEREDITO: Record<Veredito, { nome: string; tom: string; dica: string }> = {
  lucro: { nome: "Vale investir", tom: "tone-ok", dica: "As vendas pagam o que você gastou." },
  prejuizo: { nome: "Dá prejuízo", tom: "tone-red", dica: "Gastou mais do que vendeu. Pause ou mude o anúncio." },
  vende: { nome: "Vende", tom: "tone-ok", dica: "Traz venda sem gasto anotado. Continue divulgando." },
  "poucas-vendas": { nome: "Começou a vender", tom: "tone-gold", dica: `Ainda são menos de ${MIN_VENDAS} vendas: acompanhe antes de investir.` },
  "so-visita": { nome: "Só traz visita", tom: "tone-orange", dica: "Bastante visita e nenhuma venda: não invista dinheiro aqui." },
  cedo: { nome: "Cedo para dizer", tom: "tone-gray", dica: `Menos de ${MIN_VISITAS} visitas e nenhuma venda ainda.` },
};

function Dado({ l, v, forte }: { l: string; v: string; forte?: boolean }) {
  return <div><dt className="text-sm text-fg-subtle">{l}</dt><dd className={`font-display font-black whitespace-nowrap ${forte ? "text-2xl" : "text-lg"}`}>{v}</dd></div>;
}

export function DesempenhoDosLinks({ f, links, todos, semLink, antesDoContador }: { f: Filtros; links: Desempenho[]; todos: Desempenho[]; semLink: { compras: number; receita: number }; antesDoContador: boolean }) {
  const soma = (k: "visitas" | "compras" | "receita" | "gasto") => links.reduce((n, d) => n + d[k], 0);
  const gasto = soma("gasto"), receita = soma("receita"), compras = soma("compras");
  const canais = [...new Set([...todos.map((d) => d.source), ...(f.canal ? [f.canal] : [])])].sort();
  const mais = (lista: Desempenho[], v: (d: Desempenho) => number) => lista.reduce<Desempenho | null>((m, d) => (!m || v(d) > v(m) ? d : m), null);
  const campea = mais(links.filter((d) => d.compras > 0), (d) => d.compras);
  const taxa = mais(links.filter((d) => d.tetoPorVisita !== null), (d) => d.taxa ?? 0);
  const perde = mais(links.filter((d) => d.veredito === "prejuizo"), (d) => -d.lucro);
  const vazia = mais(links.filter((d) => d.veredito === "so-visita"), (d) => d.visitas);
  const respostas = [
    campea && { t: "Mais vende", d: campea, x: `${num(campea.compras)} ${campea.compras === 1 ? "venda" : "vendas"}, ${brl(campea.receita)}` },
    taxa && { t: "Melhor taxa de venda", d: taxa, x: `${pct(taxa.taxa ?? 0)} das visitas compram` },
    perde && { t: "Maior prejuízo", d: perde, x: `${brl(-perde.lucro)} a menos` },
    vazia && { t: "Visita sem venda", d: vazia, x: `${num(vazia.visitas)} visitas e nenhuma venda` },
  ].filter((r) => r !== null);
  return (
    <section className="card p-5" aria-labelledby="h-visitas">
      <h2 id="h-visitas" className="text-xl font-bold">Qual link vale a pena</h2>
      <p className="text-fg-muted mt-1">De {formatDate(f.de)} a {formatDate(f.ate)}</p>

      <form key={JSON.stringify(f)} className="mt-4 grid gap-3 grid-cols-2 lg:grid-cols-4" aria-label="Filtros">
        <div><label className="field-label" htmlFor="f-periodo">Período</label><select id="f-periodo" name="periodo" defaultValue={f.periodo} className="field">{PERIODOS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></div>
        <div><label className="field-label" htmlFor="f-canal">Canal</label><select id="f-canal" name="canal" defaultValue={f.canal} className="field"><option value="">Todos</option>{canais.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
        <div><label className="field-label" htmlFor="f-tipo">Tipo</label><select id="f-tipo" name="tipo" defaultValue={f.tipo} className="field">{TIPOS.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></div>
        <div><label className="field-label" htmlFor="f-ordem">Ordenar por</label><select id="f-ordem" name="ordem" defaultValue={f.ordem} className="field">{ORDENS.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select></div>
        <details className="col-span-2 lg:col-span-4" open={f.periodo === "datas" || Boolean(f.busca)}>
          <summary className="cursor-pointer py-2 font-semibold">Datas e busca</summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            <div><label className="field-label" htmlFor="f-de">De</label><input id="f-de" type="date" name="de" defaultValue={f.de} className="field" /></div>
            <div><label className="field-label" htmlFor="f-ate">Até</label><input id="f-ate" type="date" name="ate" defaultValue={f.ate} className="field" /></div>
            <div><label className="field-label" htmlFor="f-busca">Nome do link ou página</label><input id="f-busca" name="busca" defaultValue={f.busca} className="field" /></div>
          </div>
          <p className="field-hint">As datas só valem com o período em “Escolher datas”.</p>
        </details>
        <div className="col-span-2 lg:col-span-4 flex flex-wrap gap-3"><button className="btn btn-primary">Filtrar</button><Link className="btn btn-ghost" href="/admin/campanhas/">Limpar</Link></div>
      </form>

      {antesDoContador && <p className="mt-4 rounded-lg border border-orange/60 p-3 text-orange">Antes de 23/12/2026 o contador só via quem aceitava a medição. Neste período, a taxa de venda parece maior do que é.</p>}

      <dl className="mt-5 grid gap-4 grid-cols-2 sm:grid-cols-4 border-y border-ink-600 py-4">
        <Dado l="Visitas" v={num(soma("visitas"))} forte /><Dado l="Vendas" v={num(compras)} forte />
        <Dado l="Valor vendido" v={brl(receita)} forte /><Dado l={gasto > 0 ? "Vendas menos gasto" : "Gasto anotado"} v={gasto > 0 ? brl(receita - gasto) : brl(0)} forte />
      </dl>
      {semLink.compras > 0 && <p className="mt-3 text-fg-muted">Outras {num(semLink.compras)} {semLink.compras === 1 ? "venda" : "vendas"} do período ({brl(semLink.receita)}) sem link conhecido: a pessoa chegou direto, pelo Google, ou não aceitou a medição.</p>}

      {respostas.length > 0 && (
        <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {respostas.map((r) => <div key={r.t}><dt className="text-sm text-fg-subtle">{r.t}</dt><dd><strong className="break-words">{nome(r.d)}</strong> <span className="text-fg-subtle">{rotulo(r.d)}</span><br />{r.x}</dd></div>)}
        </dl>
      )}

      <h3 className="mt-6 text-lg font-bold">{num(links.length)} {links.length === 1 ? "link" : "links"}</h3>
      {links.length === 0 ? <p className="mt-2 text-fg-muted">Nenhum link com esses filtros. Troque o período ou toque em Limpar.</p> : (
        <ul className="mt-3 flex flex-col gap-3">
          {links.map((d) => {
            const v = VEREDITO[d.veredito];
            return (
              <li key={d.chave} className="rounded-lg border border-ink-600 p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="font-bold break-words">{nome(d)} <span className="font-normal text-fg-subtle">{rotulo(d)}</span></p>
                  {d.tipo !== "interno" && <span className={`badge ${v.tom}`}>{v.nome}</span>}
                </div>
                <dl className="mt-3 grid gap-3 grid-cols-2 sm:grid-cols-6">
                  <Dado l="Visitas" v={num(d.visitas)} /><Dado l="Vendas" v={num(d.compras)} /><Dado l="Taxa" v={d.taxa === null ? "–" : pct(d.taxa)} />
                  <Dado l="Vendido" v={brl(d.receita)} />
                  {d.gasto > 0 && <><Dado l="Gasto" v={brl(d.gasto)} /><Dado l="Resultado" v={brl(d.lucro)} /></>}
                </dl>
                {d.tipo !== "interno" && <p className="mt-2 text-sm text-fg-muted">{v.dica}{d.custoPorVenda !== null ? ` Cada venda custou ${brl(d.custoPorVenda)}.` : ""}{d.tetoPorVisita !== null ? ` Se for anunciar, pague menos de ${brl(d.tetoPorVisita)} por visita ao site.` : ""}</p>}
                {d.paginas.length > 0 && (
                  <details className="mt-2 text-sm"><summary className="cursor-pointer py-1 text-fg-subtle">{d.paginas.length === 1 ? "Página de chegada" : `${d.paginas.length} páginas de chegada`}</summary>
                    <ul className="mt-1 flex flex-col gap-1">{d.paginas.slice(0, 20).map((p) => <li key={p.landing} className="break-all">{p.landing} <span className="text-fg-subtle">({num(p.visitas)})</span></li>)}</ul></details>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-sm text-fg-subtle">Cada venda conta em um link só. O valor é o cobrado, antes da taxa do Mercado Pago. “Divulgação” esconde os links internos (site, app e e-mail). A taxa de venda aparece a partir de 20 visitas.</p>
    </section>
  );
}

type Acao = (fd: FormData) => Promise<void>;
export function GastosDosLinks({ gastos, conhecidos, hoje, salvar, apagar, erro, aviso }: { gastos: Gasto[]; conhecidos: LinkRastreavel[]; hoje: string; salvar: Acao; apagar: Acao; erro?: string; aviso?: string }) {
  return (
    <section id="gastos" className="card p-5" aria-labelledby="h-gastos">
      <h2 id="h-gastos" className="text-xl font-bold">Quanto você gastou</h2>
      <p className="text-fg-muted mt-1 max-w-3xl">Anote o gasto dos anúncios para o painel dizer se deu lucro. Anúncio que leva ao seu perfil do Instagram: escolha o link da bio, porque é por ele que essa pessoa chega ao site.</p>
      <form action={salvar} className="mt-4 grid gap-3 grid-cols-2">
        <div className="col-span-2"><label className="field-label" htmlFor="g-link">Link</label>
          <select id="g-link" name="link" required defaultValue="" className="field"><option value="" disabled>Escolha o link</option>
            {conhecidos.filter((l) => tipoDoLink(l) !== "interno").map((l) => <option key={chaveDoLink(l)} value={chaveDoLink(l)}>{nome(l)} ({rotulo(l)})</option>)}</select></div>
        <div className="col-span-2"><label className="field-label" htmlFor="g-valor">Valor gasto (R$)</label><input id="g-valor" name="valor" required inputMode="decimal" maxLength={14} placeholder="50,00" className="field" /></div>
        <div><label className="field-label" htmlFor="g-de">Primeiro dia</label><input id="g-de" name="de" type="date" required max={hoje} defaultValue={hoje} className="field" /></div>
        <div><label className="field-label" htmlFor="g-ate">Último dia</label><input id="g-ate" name="ate" type="date" required max={hoje} defaultValue={hoje} className="field" /></div>
        <div className="col-span-2"><button className="btn btn-primary">Salvar gasto</button></div>
      </form>
      {erro && <p role="alert" className="mt-3 text-red">{erro}</p>}
      {(aviso === "salvo" || aviso === "apagado") && <p role="status" className="mt-3 text-ok">{aviso === "salvo" ? "Gasto salvo." : "Gasto apagado."}</p>}
      {gastos.length > 0 && (
        <ul className="mt-4 divide-y divide-ink-600 border-t border-ink-600">
          {gastos.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span><strong>{brl(g.cents)}</strong> em {nome(g)} <span className="text-fg-subtle">{rotulo(g)}, {g.de === g.ate ? formatDate(g.de) : `${formatDate(g.de)} a ${formatDate(g.ate)}`}</span></span>
              <form action={apagar}><input type="hidden" name="id" value={g.id} /><button className="btn btn-ghost btn-sm" aria-label={`Apagar gasto de ${brl(g.cents)} em ${nome(g)}`}>Apagar</button></form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
