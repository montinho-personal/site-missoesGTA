import Link from "next/link";
import { q } from "@/server/db";
import { formatDate } from "@/lib/labels";
import { nomeDaOrigem, nomeDaSecao } from "@/lib/acessos";
import type { Toques } from "@/lib/desempenho-links";
import {
  enderecoDoRelatorio, GRUPOS, INICIO_DA_CONVERSAO, lerFiltros, METRICAS, MIN_PARA_TAXA, montarRelatorio, nomeDaOrigemDaVenda, PAGAMENTOS, PERIODOS,
  taxaDe, ticketDe, valorDe, variacao,
} from "@/lib/relatorios";
import { GraficoDeBarras } from "@/components/GraficoDeBarras";
import { FiltrosDoRelatorio } from "@/components/FiltrosDoRelatorio";

export const metadata = { title: "Relatórios" };

const num = (n: number) => n.toLocaleString("pt-BR");
const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (n: number | null, casas = 1) => (n === null ? "–" : n.toLocaleString("pt-BR", { style: "percent", maximumFractionDigits: casas }));
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const DIAS_INTEIROS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const SP = "America/Sao_Paulo";
const dia = (c: string) => `to_char(${c} at time zone '${SP}', 'YYYY-MM-DD')`;

export default async function Relatorios({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: SP });
  const [ini] = await q<{ venda: string | null; acesso: string | null }>(`select (select ${dia("min(created_at)")} from orders) as venda, (select min(dia)::text from acessos_site) as acesso`);
  const f = lerFiltros(sp, hoje, ini?.venda ?? hoje);
  const [vendas, acessos, app, [pix]] = await Promise.all([
    q<{ dia: string; hora: number; cents: number; attribution: Toques; pix: boolean }>(
      `select ${dia("paid_at")} as dia, extract(hour from paid_at at time zone '${SP}')::int as hora, amount_cents as cents, attribution, (pix_qr is not null) as pix
         from orders where status = 'pago' and paid_at is not null and ${dia("paid_at")} between $1 and $2`, [f.antDe, f.ate]),
    q<{ dia: string; pagina: string; source: string; medium: string; visitas: number; paginas: number }>(
      `select dia::text, pagina, source, medium, visitas, paginas from acessos_site where dia between $1::date and $2::date`, [f.antDe, f.ate]),
    q<{ dia: string; source: string; medium: string; total: number }>(
      `select dia::text, source, medium, sum(total)::int as total from funil_app where etapa = 'visita' and dia between $1::date and $2::date group by 1, 2, 3`, [f.antDe, f.ate]),
    // Pix do período, por pessoa: quem gerou mais de um conta uma vez.
    q<{ gerados: number; pagos: number; vencidos: number; lembrados: number; voltaram: number; estornos: number }>(
      `with p as (select lower(email) as email, bool_or(status = 'pago') as pago, bool_or(status = 'estornado') as estornado,
                         bool_or(status = 'pendente' and pix_expires_at < now()) as vencido, bool_or(pix_reminder_at is not null) as lembrado
                    from orders where pix_qr is not null and ${dia("created_at")} between $1 and $2 group by 1)
       select count(*)::int as gerados, count(*) filter (where pago)::int as pagos, count(*) filter (where vencido and not pago)::int as vencidos,
              count(*) filter (where lembrado)::int as lembrados,
              count(*) filter (where lembrado and exists (select 1 from orders x where lower(x.email) = p.email and x.status = 'pago'))::int as voltaram,
              count(*) filter (where estornado)::int as estornos from p`, [f.de, f.ate]),
  ]);
  const r = montarRelatorio({
    vendas: vendas.map((v) => ({ dia: v.dia, hora: v.hora, cents: v.cents, pix: v.pix, origem: nomeDaOrigemDaVenda(v.attribution) })),
    acessos: acessos.map((a) => ({ dia: a.dia, pagina: a.pagina, visitas: a.visitas, paginas: a.paginas, origem: nomeDaOrigem(a) })),
    app: app.map((a) => ({ dia: a.dia, total: a.total, origem: nomeDaOrigem(a) })),
  }, f);
  const metrica = METRICAS.find((m) => m.id === f.metrica)!;
  const semAnterior = f.periodo === "tudo";
  const cartoes: { id: string; nome: string; valor: string; agora: number | null; antes: number | null; antesTxt: string; nota?: string }[] = [
    { id: "vendas", nome: "Vendas", valor: num(r.total.vendas), agora: r.total.vendas, antes: r.anterior.vendas, antesTxt: num(r.anterior.vendas) },
    { id: "receita", nome: "Faturamento bruto", valor: brl(r.total.receita), agora: r.total.receita, antes: r.anterior.receita, antesTxt: brl(r.anterior.receita), nota: "Antes das taxas do Mercado Pago" },
    { id: "ticket", nome: "Valor médio da venda", valor: ticketDe(r.total) === null ? "–" : brl(ticketDe(r.total)!), agora: ticketDe(r.total), antes: ticketDe(r.anterior), antesTxt: ticketDe(r.anterior) === null ? "–" : brl(ticketDe(r.anterior)!) },
    { id: "visitas", nome: "Visitas ao site", valor: num(r.total.visitas), agora: r.total.visitas, antes: r.anterior.visitas, antesTxt: num(r.anterior.visitas) },
    { id: "paginas", nome: "Páginas vistas", valor: num(r.total.paginas), agora: r.total.paginas, antes: r.anterior.paginas, antesTxt: num(r.anterior.paginas) },
    { id: "app", nome: "Visitas à página do app", valor: num(r.total.app), agora: r.total.app, antes: r.anterior.app, antesTxt: num(r.anterior.app) },
    { id: "taxa", nome: "Conversão", valor: pct(taxaDe(r.total)), agora: taxaDe(r.total), antes: taxaDe(r.anterior), antesTxt: pct(taxaDe(r.anterior)), nota: taxaDe(r.total) === null ? `Precisa de ${MIN_PARA_TAXA} visitas à página do app` : "Vendas por visita à página do app" },
  ];
  const grupoEscolhido = Boolean(sp.grupo);
  const filtrado = [f.origem && `origem “${f.origem}”`, f.pagamento && `pagamento “${PAGAMENTOS.find((p) => p.id === f.pagamento)!.nome}”`, f.secao && `páginas de “${nomeDaSecao(f.secao)}”`].filter(Boolean);
  const totalDaMetrica = valorDe(r.total, f.metrica);
  const maiorHora = Math.max(...r.horas), maiorDia = Math.max(...r.diasDaSemana);
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-black">Relatórios</h1>
        <p className="mt-1 text-fg-muted">Vendas, faturamento e acessos, de {formatDate(f.de)} a {formatDate(f.ate)}. Horário de Brasília.</p>
      </div>

      <nav aria-label="Período" className="flex flex-wrap gap-2">
        {PERIODOS.map((p) => <Link prefetch={false} key={p.id} href={enderecoDoRelatorio(f, { periodo: p.id })} className="chip" aria-current={p.id === f.periodo ? "page" : undefined}>{p.nome}</Link>)}
      </nav>

      <section aria-label="Filtros" className="card p-4">
        <FiltrosDoRelatorio
          fixos={{ ...(f.periodo !== "30" ? { periodo: f.periodo } : {}), ...(f.metrica !== "vendas" ? { metrica: f.metrica } : {}) }}
          datas={f.periodo === "datas" ? { de: f.de, ate: f.ate, hoje } : null}
          campos={[
            { nome: "grupo", rotulo: "Agrupar", valor: grupoEscolhido ? f.grupo : "", opcoes: [{ id: "", nome: "Automático" }, ...GRUPOS] },
            { nome: "origem", rotulo: "Origem", valor: f.origem, opcoes: [{ id: "", nome: "Todas" }, ...r.opcoes.origens.map((o) => ({ id: o, nome: o }))] },
            { nome: "pagamento", rotulo: "Forma de pagamento", valor: f.pagamento, opcoes: PAGAMENTOS.map((p) => ({ ...p })) },
            { nome: "secao", rotulo: "Parte do site", valor: f.secao, opcoes: [{ id: "", nome: "Todas" }, ...r.opcoes.secoes.map((s) => ({ id: s, nome: nomeDaSecao(s) }))] },
          ]}
        />
        {filtrado.length > 0 && <p className="mt-3 text-sm text-fg-muted">Filtrando por {filtrado.join(", ")}. <Link prefetch={false} className="link" href={enderecoDoRelatorio({ ...f, origem: "", pagamento: "", secao: "" }, {}, grupoEscolhido)}>Limpar filtros</Link></p>}
        {(f.pagamento || f.secao) && <p className="mt-1 text-sm text-fg-subtle">A forma de pagamento só filtra as vendas. A parte do site só filtra as visitas e as páginas vistas.</p>}
      </section>

      <section aria-label="Resumo" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cartoes.map((c) => {
          const v = semAnterior ? null : variacao(c.agora, c.antes);
          return (
            <div key={c.id} data-cartao={c.id} className="card flex flex-col gap-1 p-4">
              <span className="text-sm text-fg-subtle">{c.nome}</span>
              <strong className="font-display text-2xl font-black leading-tight sm:text-3xl">{c.valor}</strong>
              {v !== null && <span className="text-sm text-fg-muted">{v === 0 ? "Igual ao período anterior" : <><span aria-hidden="true" className={v > 0 ? "text-ok" : "text-red"}>{v > 0 ? "▲" : "▼"}</span> {v > 0 ? "subiu" : "caiu"}{Math.abs(v) < 10 ? ` ${pct(Math.abs(v), 0)}` : " muito"}. Antes: {c.antesTxt}</>}</span>}
              {v === null && !semAnterior && <span className="text-sm text-fg-subtle">Sem base no período anterior</span>}
              {c.nota && <span className="text-xs text-fg-subtle">{c.nota}</span>}
            </div>
          );
        })}
      </section>

      <section aria-labelledby="h-grafico" className="card p-4 sm:p-5">
        <h2 id="h-grafico" className="sr-only">Gráfico</h2>
        <nav aria-label="O que mostrar no gráfico" className="mb-4 flex flex-wrap gap-2">
          {METRICAS.map((m) => <Link prefetch={false} key={m.id} scroll={false} href={enderecoDoRelatorio(f, { metrica: m.id }, grupoEscolhido)} className="chip" aria-current={m.id === f.metrica ? "page" : undefined}>{m.nome}</Link>)}
        </nav>
        <GraficoDeBarras key={`${f.metrica}|${f.de}|${f.ate}|${f.grupo}`} formato={metrica.formato} nome={metrica.nome}
          resumo={`${GRUPOS.find((g) => g.id === f.grupo)!.nome}. Total do período: ${totalDaMetrica === null ? "sem dado" : metrica.formato === "reais" ? brl(totalDaMetrica) : metrica.formato === "pct" ? pct(totalDaMetrica) : num(totalDaMetrica)}. Toque numa barra para ver o valor.`}
          pontos={r.serie.map((s) => ({ rotulo: s.rotulo, periodo: s.periodo, valor: valorDe(s.t, f.metrica) }))} />
        {(f.metrica === "visitas" || f.metrica === "paginas") && <p className="mt-3 text-sm text-fg-subtle">{ini?.acesso ? `O contador do site todo começou em ${formatDate(ini.acesso)}. Antes disso, as barras ficam vazias.` : "O contador do site todo ainda não registrou nenhuma visita."}</p>}
        {(f.metrica === "app" || f.metrica === "taxa") && <p className="mt-3 text-sm text-fg-subtle">A página do app conta visitas desde {formatDate(INICIO_DA_CONVERSAO)}. A conversão só aparece com {MIN_PARA_TAXA} visitas ou mais no período da barra.</p>}
      </section>

      <section aria-labelledby="h-origens">
        <h2 id="h-origens" className="mb-3 text-xl font-bold">Por origem</h2>
        {r.origens.length === 0 ? <p className="card p-4 text-fg-muted">Nada neste período.</p> : (
          <ul className="flex flex-col gap-3">
            {r.origens.map((o) => (
              <li key={o.nome} className="card p-4" data-origem>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="min-w-0 break-words font-bold">{o.nome}</p>
                  {f.origem !== o.nome && <Link prefetch={false} className="link text-sm" href={enderecoDoRelatorio(f, { origem: o.nome }, grupoEscolhido)}>Ver só esta</Link>}
                </div>
                <dl className="mt-2 grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-6">
                  {([["Visitas", num(o.visitas)], ["Páginas", num(o.paginas)], ["Pág. do app", num(o.app)], ["Vendas", num(o.vendas)], ["Faturamento", brl(o.receita)], ["Conversão", pct(taxaDe(o))]] as const).map(([l, v]) => <div key={l}><dt className="text-sm text-fg-subtle">{l}</dt><dd className="font-display text-lg font-black">{v}</dd></div>)}
                </dl>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-sm text-fg-subtle">A origem da venda só é conhecida quando a pessoa chegou por link rastreado ou aceitou a medição. O resto cai em “Direto ou não identificado”.</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="h-horas" className="card p-4 sm:p-5">
          <h2 id="h-horas" className="mb-3 text-xl font-bold">Vendas por hora do dia</h2>
          {maiorHora === 0 ? <p className="text-fg-muted">Nenhuma venda neste período.</p> :
            <GraficoDeBarras key={`h|${f.de}|${f.ate}`} altura={140} formato="inteiro" nome="Vendas" resumo="Em que horas as pessoas compram. Toque numa barra."
              pontos={r.horas.map((n, h) => ({ rotulo: `${h}h`, periodo: `Das ${h}h às ${h + 1}h`, valor: n }))} />}
        </section>
        <section aria-labelledby="h-semana" className="card p-4 sm:p-5">
          <h2 id="h-semana" className="mb-3 text-xl font-bold">Vendas por dia da semana</h2>
          {maiorDia === 0 ? <p className="text-fg-muted">Nenhuma venda neste período.</p> :
            <GraficoDeBarras key={`s|${f.de}|${f.ate}`} altura={140} formato="inteiro" nome="Vendas" resumo="Em que dias as pessoas compram. Toque numa barra."
              pontos={[1, 2, 3, 4, 5, 6, 0].map((d) => ({ rotulo: DIAS[d], periodo: DIAS_INTEIROS[d], valor: r.diasDaSemana[d] }))} />}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="h-pagamento" className="card p-4 sm:p-5">
          <h2 id="h-pagamento" className="mb-3 text-xl font-bold">Forma de pagamento</h2>
          <table className="w-full text-left tabular-nums">
            <thead><tr className="text-sm text-fg-subtle"><th className="py-1 font-normal">Forma</th><th className="py-1 pl-3 text-right font-normal">Vendas</th><th className="py-1 pl-3 text-right font-normal">Faturamento</th></tr></thead>
            <tbody>
              {([["Pix no site", r.pagamentos.pix], ["Cartão ou Mercado Pago", r.pagamentos.cartao]] as const).map(([nome, p]) => (
                <tr key={nome} className="border-t border-ink-600"><td className="py-2">{nome}</td><td className="py-2 pl-3 text-right">{num(p.n)}</td><td className="whitespace-nowrap py-2 pl-3 text-right">{brl(p.cents)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
        <section aria-labelledby="h-pix" className="card p-4 sm:p-5" data-pix>
          <h2 id="h-pix" className="mb-3 text-xl font-bold">Pix gerados no período</h2>
          <dl className="grid grid-cols-2 gap-3">
            {([["Pessoas que geraram Pix", num(pix?.gerados ?? 0)], ["Pagaram", `${num(pix?.pagos ?? 0)}${pix?.gerados ? ` (${pct(pix.pagos / pix.gerados, 0)})` : ""}`], ["Deixaram vencer", num(pix?.vencidos ?? 0)], ["Receberam o lembrete", num(pix?.lembrados ?? 0)], ["Voltaram e pagaram", num(pix?.voltaram ?? 0)], ["Estornos", num(pix?.estornos ?? 0)]] as const).map(([l, v]) => <div key={l}><dt className="text-sm text-fg-subtle">{l}</dt><dd className="font-display text-lg font-black">{v}</dd></div>)}
          </dl>
          <p className="mt-3 text-sm text-fg-subtle">Conta pessoas, não tentativas. Não segue os filtros de origem.</p>
        </section>
      </div>

      <section aria-labelledby="h-paginas">
        <h2 id="h-paginas" className="mb-3 text-xl font-bold">Páginas mais vistas</h2>
        {r.paginas.length === 0 ? <p className="card p-4 text-fg-muted">{ini?.acesso ? "Nenhuma página vista neste período." : "O contador do site todo acabou de entrar no ar. As páginas aparecem aqui conforme as visitas chegarem."}</p> : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left tabular-nums">
              <thead><tr className="text-sm text-fg-subtle"><th className="p-3 font-normal">Página</th><th className="p-3 text-right font-normal">Vistas</th><th className="p-3 text-right font-normal">Entradas</th></tr></thead>
              <tbody>
                {r.paginas.slice(0, 30).map((p) => (
                  <tr key={p.pagina} className="border-t border-ink-600" data-pagina><td className="break-all p-3"><a className="link" href={p.pagina} target="_blank" rel="noopener noreferrer">{p.pagina}</a></td><td className="p-3 text-right">{num(p.paginas)}</td><td className="p-3 text-right">{num(p.visitas)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-sm text-fg-subtle">“Entradas” são as visitas que começaram naquela página.{r.paginas.length > 30 ? ` Mostrando as 30 primeiras de ${num(r.paginas.length)}.` : ""}</p>
      </section>

      <section aria-labelledby="h-como" className="card p-4 text-sm text-fg-muted sm:p-5">
        <h2 id="h-como" className="mb-2 text-base font-bold text-fg">Como ler estes números</h2>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>Vendas e faturamento vêm dos pedidos pagos do site. Estorno sai da conta.</li>
          <li>Visitas e páginas vistas vêm do contador do próprio site: contam todo mundo, com ou sem o aceite dos cookies, e não contam robô, recarregar a página nem este aparelho.</li>
          <li>Por isso os números daqui são maiores que os do Google Analytics, que só vê quem aceita.</li>
          <li>Acessos de dentro do aplicativo ainda não entram aqui.</li>
        </ul>
      </section>
    </div>
  );
}
