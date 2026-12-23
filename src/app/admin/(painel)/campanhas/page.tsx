import Link from "next/link";
import { q } from "@/server/db";
import { createCampaignAction } from "@/server/admin-actions";
import { CANAIS, linkDaCampanha, nomeDoCanal, situacaoDaCampanha } from "@/lib/campanhas";
import { formatDate } from "@/lib/labels";
import { site } from "@/lib/site";
import { CopyText } from "@/components/client";
import { rotuloDaOrigem } from "@/lib/visitas";

export const metadata = { title: "Campanhas" };

type Visitas = { utm_source: string; utm_medium: string; utm_campaign: string; landing: string; v7: number; v30: number; compras: number };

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
  const diasAtras = (n: number) => new Date(Date.parse(`${hoje}T12:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
  // Visitas por link rastreável nos últimos 30 dias (hoje incluído). Compras: as pagas no mesmo período com o utm_campaign do link.
  const visitas = await q<Visitas>(`
    select v.source as utm_source, v.medium as utm_medium, v.campaign as utm_campaign, v.landing,
      coalesce(sum(v.visitas) filter (where v.dia >= $2::date), 0)::int as v7, sum(v.visitas)::int as v30,
      (select count(*) from orders o where o.status = 'pago' and v.campaign <> '' and o.paid_at >= $1::date
         and coalesce(o.attribution->'ultimo'->>'utm_campaign', o.attribution->'primeiro'->>'utm_campaign') = v.campaign)::int as compras
    from link_visits v where v.dia >= $1::date
    group by v.source, v.medium, v.campaign, v.landing order by v30 desc, v7 desc limit 100`, [diasAtras(29), diasAtras(6)]).catch(() => [] as Visitas[]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-black">Campanhas</h1>
        <p className="text-fg-muted mt-1 max-w-3xl">Uma campanha junta os códigos de uma mesma ação (um influenciador, um sorteio, uma turma de alunos) e mostra quantos usaram e quantos compraram. Escolha a campanha ao gerar uma cortesia em <Link className="link" href="/admin/acessos/#cortesia">Acessos e vendas</Link> ou ao liberar alguém em <Link className="link" href="/admin/pessoas/">Pessoas</Link>.</p>
      </div>

      <section className="card p-5" aria-labelledby="h-visitas">
        <h2 id="h-visitas" className="text-xl font-bold">Visitas por link rastreável</h2>
        <p className="text-fg-muted mt-1 max-w-3xl">Quantas pessoas chegaram ao site por cada link com UTM (o da descrição de um vídeo do YouTube, de uma campanha, do app), nos últimos 30 dias. Conta toda chegada, com ou sem o “Aceitar” da medição, desde 23/12/2026 (antes, só quem aceitava). Por isso o número aqui é maior que o do Google Analytics. Caminho que começa com “app:” é chegada no aplicativo.</p>
        {visitas.length === 0 ? (
          <p className="mt-4 rounded-lg border border-ink-600 p-3 text-fg-muted">Nenhuma visita por link rastreável nos últimos 30 dias. Exemplo de link: <span className="font-mono text-sm break-all">{`${site.url.replace(/\/$/, "")}/gta-6/dinheiro/caranguejo/?utm_source=youtube&utm_medium=video&utm_campaign=caranguejo`}</span></p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {visitas.map((v) => (
              <li key={`${v.utm_source}|${v.utm_medium}|${v.utm_campaign}|${v.landing}`} className="rounded-lg border border-ink-600 p-3">
                <p className="font-bold break-words">{v.utm_campaign || "sem campanha"} <span className="font-normal text-fg-subtle">· {rotuloDaOrigem(v)}</span></p>
                <p className="text-sm break-all"><a className="link" href={v.landing} target="_blank" rel="noopener">{v.landing}</a></p>
                <dl className="mt-2 grid grid-cols-3 gap-2">
                  {([["7 dias", v.v7], ["30 dias", v.v30], ["Compras", v.utm_campaign ? v.compras : "–"]] as const).map(([l, n]) => (
                    <div key={l}><dt className="label text-fg-subtle">{l}</dt><dd className="font-display text-xl font-black">{n}</dd></div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>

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
                <p className="mt-3 text-sm text-fg-subtle">Criada em {formatDate(c.created_at, true)} · Compra com cupom da campanha sempre conta. Pelo link, só conta quando a pessoa aceita a medição do site.</p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
