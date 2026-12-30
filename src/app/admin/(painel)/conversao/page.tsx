import Link from "next/link";
import { q } from "@/server/db";
import { formatDate } from "@/lib/labels";
import { ETAPAS, lerPeriodo, maiorPerda, MIN_PARA_CONFIAR, montarFunil, parteDe, PERIODOS_DO_FUNIL, type Contagem, type Pedido } from "@/lib/funil-app";

export const metadata = { title: "Conversão do app" };

const num = (n: number) => n.toLocaleString("pt-BR");
const pct = (n: number | null) => (n === null ? "–" : n.toLocaleString("pt-BR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }));

export default async function Conversao({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const { id, de } = lerPeriodo(sp.periodo, hoje);
  // Pedido e venda só entram a partir da primeira visita contada: senão, as vendas de antes inflariam a taxa do primeiro dia.
  const INICIO = `(select min(criado_em) from funil_app)`;
  const dia = (c: string) => `(${c} at time zone 'America/Sao_Paulo')::date`;
  const [contagens, pedidos, pagos, [ini]] = await Promise.all([
    q<Contagem>(`select dia::text, etapa, source, medium, campaign, sum(total)::int as total from funil_app where dia >= $1::date group by 1, 2, 3, 4, 5`, [de]),
    // Quem gerou o pagamento mais de uma vez no dia conta uma vez.
    q<Pedido>(`select distinct on (lower(email), ${dia("created_at")}) ${dia("created_at")}::text as dia, attribution from orders where created_at >= ${INICIO} and ${dia("created_at")} >= $1::date order by lower(email), ${dia("created_at")}, created_at`, [de]),
    q<Pedido>(`select ${dia("paid_at")}::text as dia, attribution from orders where status = 'pago' and paid_at >= ${INICIO} and ${dia("paid_at")} >= $1::date`, [de]),
    q<{ em: string | null }>(`select min(criado_em)::text as em from funil_app`),
  ]);
  const { total, dias, origens } = montarFunil(contagens, pedidos, pagos);
  const taxa = parteDe(total.pagos, total.visitas), perda = maiorPerda(total);
  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-black">Conversão do app</h1>
        <p className="text-fg-muted mt-1">De quem abre a página do app, quantos compram. Conta todo mundo, com ou sem o aceite dos cookies.</p>
      </div>
      <nav aria-label="Período" className="flex flex-wrap gap-2">
        {PERIODOS_DO_FUNIL.map((p) => <Link key={p.id} href={`/admin/conversao/?periodo=${p.id}`} className="chip" aria-current={p.id === id ? "page" : undefined}>{p.nome}</Link>)}
      </nav>

      {!ini?.em ? <p className="card p-5 text-fg-muted">Nenhuma visita contada ainda. O número aparece aqui assim que alguém abrir a página do app.</p> : (
        <>
          <section className="card p-5" aria-labelledby="h-taxa" data-conversao>
            <h2 id="h-taxa" className="label text-fg-subtle">De cada 100 visitas, compram</h2>
            <p className="font-display text-5xl font-black mt-1 text-pink">{taxa === null ? "–" : (taxa * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</p>
            <p className="mt-2 text-fg-muted">{num(total.pagos)} {total.pagos === 1 ? "venda" : "vendas"} em {num(total.visitas)} {total.visitas === 1 ? "visita" : "visitas"}. Contando desde {formatDate(ini.em)}.</p>
            {total.visitas < MIN_PARA_CONFIAR && <p className="mt-3 rounded-lg border border-orange/60 p-3 text-orange">Ainda é cedo: com menos de {MIN_PARA_CONFIAR} visitas, uma venda a mais muda muito a taxa.</p>}
            {perda && <p className="mt-3"><strong>Onde mais se perde gente:</strong> {num(perda.n)} de {num(perda.base)} {perda.perda}.</p>}
          </section>

          <section className="card p-5" aria-labelledby="h-etapas">
            <h2 id="h-etapas" className="text-xl font-bold">Passo a passo da compra</h2>
            <ol className="mt-4 flex flex-col gap-4">
              {ETAPAS.map((e, i) => {
                const n = total[e.campo], anterior = i ? total[ETAPAS[i - 1].campo] : 0;
                return (
                  <li key={e.campo} data-etapa={e.campo}>
                    <div className="flex items-baseline justify-between gap-3"><span>{e.nome}</span><strong className="font-display text-2xl font-black">{num(n)}</strong></div>
                    <div className="mt-1 h-2.5 rounded-full bg-ink-700 overflow-hidden" aria-hidden="true"><div className="h-full rounded-full bg-pink" style={{ width: `${total.visitas ? Math.min(100, (n / total.visitas) * 100) : 0}%` }} /></div>
                    {i > 0 && anterior > 0 && n <= anterior && <p className="mt-1 text-sm text-fg-subtle">{pct(n / anterior)} de quem chegou ao passo anterior</p>}
                  </li>
                );
              })}
            </ol>
          </section>

          <section aria-labelledby="h-origens">
            <h2 id="h-origens" className="text-xl font-bold mb-3">Por origem</h2>
            <ul className="flex flex-col gap-3">
              {origens.map((o) => (
                <li key={o.nome} className="card p-4">
                  <p className="font-bold break-words">{o.nome}</p>
                  <dl className="mt-2 grid grid-cols-4 gap-2">
                    {([["Visitas", num(o.visitas)], ["Tocaram", num(o.comprar)], ["Vendas", num(o.pagos)], ["Taxa", pct(parteDe(o.pagos, o.visitas))]] as const).map(([l, v]) => <div key={l}><dt className="text-sm text-fg-subtle">{l}</dt><dd className="font-display text-lg font-black">{v}</dd></div>)}
                  </dl>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="h-dias">
            <h2 id="h-dias" className="text-xl font-bold mb-3">Por dia</h2>
            <table className="card w-full text-left">
              <thead><tr className="text-sm text-fg-subtle">{["Dia", "Visitas", "Tocaram", "Vendas", "Taxa"].map((h) => <th key={h} className="p-3 font-normal">{h}</th>)}</tr></thead>
              <tbody>{dias.map((d) => <tr key={d.dia} className="border-t border-ink-600"><td className="p-3">{d.dia.slice(8, 10)}/{d.dia.slice(5, 7)}</td><td className="p-3">{num(d.visitas)}</td><td className="p-3">{num(d.comprar)}</td><td className="p-3 font-bold">{num(d.pagos)}</td><td className="p-3">{pct(parteDe(d.pagos, d.visitas))}</td></tr>)}</tbody>
            </table>
          </section>
          <p className="text-sm text-fg-subtle">É visita, não pessoa: quem volta outro dia conta de novo. Recarregar a página não conta, nem robô, nem o aparelho em que você abre este painel. “Tocaram” é quem tocou em comprar. A taxa aparece a partir de 20 visitas.</p>
        </>
      )}
    </div>
  );
}
