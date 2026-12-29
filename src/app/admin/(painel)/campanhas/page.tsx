import Link from "next/link";
import { q } from "@/server/db";
import { apagarGastoAction, createCampaignAction, lancarGastoAction } from "@/server/admin-actions";
import { CANAIS, linkDaCampanha, nomeDoCanal, situacaoDaCampanha } from "@/lib/campanhas";
import { formatDate } from "@/lib/labels";
import { site } from "@/lib/site";
import { CopyText } from "@/components/client";
import { calcular, filtrar, INICIO_DO_CONTADOR, lerFiltros, lerGasto, type LinhaDeVisita, type Toques } from "@/lib/desempenho-links";
import { DesempenhoDosLinks, GastosDosLinks } from "./Desempenho";

export const metadata = { title: "Campanhas" };

type Linha = {
  id: string; name: string; channel: string | null; starts_on: string | null; ends_on: string | null; note: string | null; created_at: string;
  codigos: number; ativos: number; usaram: number; viraram: number; compras: number; receita: number;
};

const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const tom = { ativa: "tone-ok", agendada: "tone-gold", encerrada: "tone-violet" } as const;

export default async function Campanhas({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  // Uso: código de várias pessoas conta cada aparelho; código individual conta 1 quando já foi aberto.
  // Compras: as que chegaram com o utm_campaign da campanha (último ou primeiro toque) ou com um cupom dela.
  // "Viraram compra": cortesia ou teste com e-mail cujo dono comprou depois.
  const linhas = await q<Linha>(`
    select c.id, c.name, c.channel, c.starts_on::text, c.ends_on::text, c.note, c.created_at::text,
      (select count(*) from licenses l where l.campaign_id = c.id)::int as codigos,
      (select count(*) from licenses l where l.campaign_id = c.id and l.status = 'ativa')::int as ativos,
      (select coalesce(sum(case when l.max_uses is not null then (select count(*) from license_uses u where u.code = l.code) else (l.last_used_at is not null)::int end), 0)
         from licenses l where l.campaign_id = c.id)::int as usaram,
      (select count(distinct lower(l.email)) from licenses l join orders o on lower(o.email) = lower(l.email) and o.status = 'pago' and o.paid_at > l.created_at
         where l.campaign_id = c.id and l.email is not null)::int as viraram,
      (select count(*) from orders o where o.status = 'pago' and (coalesce(o.attribution->'ultimo'->>'utm_campaign', o.attribution->'primeiro'->>'utm_campaign') = c.id or o.coupon_code in (select k.code from coupons k where k.campaign_id = c.id)))::int as compras,
      (select coalesce(sum(o.amount_cents), 0) from orders o where o.status = 'pago' and (coalesce(o.attribution->'ultimo'->>'utm_campaign', o.attribution->'primeiro'->>'utm_campaign') = c.id or o.coupon_code in (select k.code from coupons k where k.campaign_id = c.id)))::int as receita
    from campaigns c order by c.created_at desc`);
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const f = lerFiltros(sp, hoje);
  const [visitas, compras, guardados, conhecidos] = await Promise.all([
    q<LinhaDeVisita>(`select source, medium, campaign, landing, sum(visitas)::int as visitas from link_visits where dia between $1::date and $2::date group by 1, 2, 3, 4`, [f.de, f.ate]),
    q<{ cents: number; attribution: Toques }>(`select amount_cents as cents, attribution from orders where status = 'pago' and (paid_at at time zone 'America/Sao_Paulo')::date between $1::date and $2::date`, [f.de, f.ate]),
    q<{ key: string; value: string }>(`select key, value from settings where key like 'gasto\\_link:%' order by updated_at desc`),
    q<{ source: string; medium: string; campaign: string }>(`select source, medium, campaign from link_visits group by 1, 2, 3 order by sum(visitas) desc limit 300`),
  ]);
  const gastos = guardados.map((g) => lerGasto(g.key.replace("gasto_link:", ""), g.value)).filter((g) => g !== null);
  const { links, semLink } = calcular(visitas, compras, gastos, f.de, f.ate);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-black">Campanhas</h1>
        <p className="text-fg-muted mt-1 max-w-3xl">Veja qual link vende e onde vale investir. Mais abaixo ficam as campanhas com códigos: cada uma junta os códigos de uma mesma ação (um influenciador, um sorteio, uma turma de alunos) e mostra quantos usaram e quantos compraram. Escolha a campanha ao gerar uma cortesia em <Link className="link" href="/admin/acessos/#cortesia">Acessos e vendas</Link> ou ao liberar alguém em <Link className="link" href="/admin/pessoas/">Pessoas</Link>.</p>
      </div>

      <DesempenhoDosLinks f={f} links={filtrar(links, f)} todos={links} semLink={semLink} antesDoContador={f.de < INICIO_DO_CONTADOR} />
      <GastosDosLinks gastos={gastos} conhecidos={conhecidos} hoje={hoje} salvar={lancarGastoAction} apagar={apagarGastoAction} erro={sp.erroGasto} aviso={sp.gasto} />

      <section className="card p-5" aria-labelledby="h-nova">
        <h2 id="h-nova" className="text-xl font-bold mb-4">Nova campanha</h2>
        <form action={createCampaignAction} className="grid gap-3 sm:grid-cols-2">
          <div><label className="field-label" htmlFor="k-nome">Nome</label><input id="k-nome" name="nome" required minLength={3} maxLength={60} placeholder="Nina Gamer dezembro" className="field" /></div>
          <div><label className="field-label" htmlFor="k-canal">Canal</label>
            <select id="k-canal" name="canal" className="field" defaultValue="instagram">{CANAIS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
          <div><label className="field-label" htmlFor="k-inicio">Começa em (opcional)</label><input id="k-inicio" name="inicio" type="date" className="field" /></div>
          <div><label className="field-label" htmlFor="k-fim">Termina em (opcional)</label><input id="k-fim" name="fim" type="date" className="field" /></div>
          <div className="sm:col-span-2"><label className="field-label" htmlFor="k-anot">Anotação (opcional)</label><input id="k-anot" name="anotacao" maxLength={200} placeholder="Combinado: 50 testes de 7 dias para os seguidores" className="field" /></div>
          <div className="sm:col-span-2"><button className="btn btn-primary">Criar campanha</button></div>
        </form>
        {sp.erro && <p role="alert" className="mt-4 rounded-lg border border-red/50 bg-red/10 p-3 text-red">{sp.erro}</p>}
        <p className="mt-3 text-sm text-fg-subtle">O período é só para você se organizar: os códigos não vencem quando a campanha termina. Para o código vencer, use o teste grátis.</p>
      </section>

      <section aria-labelledby="h-lista">
        <h2 id="h-lista" className="text-xl font-bold mb-3">Suas campanhas</h2>
        {linhas.length === 0 && <p className="card p-5 text-fg-muted">Nenhuma campanha ainda.</p>}
        <ul className="flex flex-col gap-4">
          {linhas.map((c) => {
            const sit = situacaoDaCampanha({ inicio: c.starts_on, fim: c.ends_on }, hoje);
            const link = linkDaCampanha(site.url, { id: c.id, canal: c.channel });
            return (
              <li key={c.id} id={`c-${c.id}`} className={`card p-5 ${sp.nova === c.id ? "border-ok/60" : ""}`}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="font-display text-xl font-bold">{c.name}</h3>
                  <span className={`badge ${tom[sit]}`}>{sit === "ativa" ? "Ativa" : sit === "agendada" ? "Agendada" : "Encerrada"}</span>
                  <span className="text-sm text-fg-subtle">{nomeDoCanal(c.channel)}{c.starts_on || c.ends_on ? ` · ${c.starts_on ? formatDate(c.starts_on) : "sem início"} a ${c.ends_on ? formatDate(c.ends_on) : "sem fim"}` : ""}</span>
                </div>
                {c.note && <p className="mt-1 text-fg-muted">{c.note}</p>}
                <dl className="mt-4 grid gap-3 grid-cols-2 sm:grid-cols-5">
                  {([["Códigos", `${c.codigos}${c.codigos !== c.ativos ? ` (${c.ativos} ${c.ativos === 1 ? "ativo" : "ativos"})` : ""}`], ["Pessoas que usaram", c.usaram], ["Ganharam e depois compraram", c.viraram], ["Compras (link ou cupom)", c.compras], ["Receita (link ou cupom)", brl(c.receita)]] as const).map(([l, v]) => (
                    <div key={l} className="rounded-lg border border-ink-600 p-3"><dt className="label text-fg-subtle">{l}</dt><dd className="font-display text-2xl font-black mt-1">{v}</dd></div>
                  ))}
                </dl>
                <div className="mt-4">
                  <p className="field-label">Link da campanha (as compras que vierem por ele entram aqui)</p>
                  <p className="font-mono text-sm break-all select-all rounded-lg border border-ink-600 p-2">{link}</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <CopyText text={link} label="Copiar o link" />
                    <a className="btn btn-ghost" href={`/admin/acessos/?campanha=${encodeURIComponent(c.id)}#cortesia`}>Gerar códigos desta campanha</a>
                    <a className="btn btn-ghost" href={`/admin/cupons/?campanha=${encodeURIComponent(c.id)}#novo`}>Criar cupom desta campanha</a>
                  </div>
                </div>
                <p className="mt-3 text-sm text-fg-subtle">Criada em {formatDate(c.created_at, true)} · Compra com cupom da campanha sempre conta. Pelo link, conta a compra feita na mesma visita; em outra visita, só de quem aceitou a medição.</p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
