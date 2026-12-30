import Link from "next/link";
import { q } from "@/server/db";
import { createCourtesyAction, cuidarDoPedido, reativarLicenca, revokeLicense, zerarAparelhos, saveAppUrl, savePrice, setSaleOpen } from "@/server/admin-actions";
import { saleConfig } from "@/server/mercadopago";
import { formatDate } from "@/lib/labels";
import { courtesyMessage, whatsappLink } from "@/lib/share-copy";
import { site } from "@/lib/site";
import { CopyText } from "@/components/client";
import { DEFAULT_APP_URL } from "@/server/access";
import { originLabel, type Origin } from "@/lib/attribution";

export const metadata = { title: "Acessos e vendas" };

export default async function Acessos({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const savedAppUrl = (await q<{ value: string }>(`select value from settings where key = 'app_url'`))[0]?.value ?? null;
  const appUrl = savedAppUrl ?? DEFAULT_APP_URL;
  const nome = sp.nome ?? "", tel = sp.tel ?? "", erro = sp.erro;
  const lote = sp.lote && /^[a-f0-9]{16}$/.test(sp.lote) ? await q<{ code: string; max_uses: number | null; trial_hours: number | null }>(`select code, max_uses, trial_hours from licenses where batch = $1 order by code`, [sp.lote]) : [];
  const novo = lote.length === 1 ? lote[0].code : null;
  const sale = await saleConfig();
  const campanhas = await q<{ id: string; name: string }>(`select id, name from campaigns order by created_at desc`).catch(() => []);
  const trialOf = (h: number | null) => ({ trialHours: h, preco: sale.priceLabel ?? undefined });
  const msg = novo ? courtesyMessage(novo, nome, site.url, lote[0].max_uses, appUrl, trialOf(lote[0].trial_hours)) : "";
  const msgIg = novo ? courtesyMessage(novo, nome, site.url, lote[0].max_uses, appUrl, { ...trialOf(lote[0].trial_hours), canal: "instagram" }) : "";
  const [lic, totals] = await Promise.all([
    q<{ code: string; email: string | null; origin: string; status: string; note: string | null; created_at: string; last_used_at: string | null; max_uses: number | null; usados: number; trial_hours: number | null; expires_at: string | null; vencido: boolean }>(`select l.code, l.email, l.origin, l.status, l.note, l.created_at::text, l.last_used_at::text, l.max_uses, l.trial_hours, l.expires_at::text, (l.expires_at is not null and l.expires_at <= now()) as vencido, (select count(*) from license_uses u where u.code = l.code)::int as usados from licenses l order by l.created_at desc limit 300`),
    q<{ pagos: number; pendentes: number; receita: number; cortesias: number }>(`select (select count(*) from orders where status = 'pago')::int as pagos, (select count(*) from orders where status = 'pendente')::int as pendentes, (select coalesce(sum(amount_cents), 0) from orders where status = 'pago')::int as receita, (select count(*) from licenses where origin = 'cortesia' and status = 'ativa')::int as cortesias`),
  ]);
  const t = totals[0];
  // De onde veio cada compra (o mesmo dado vai para o Google Analytics quando a pessoa aceita a medição).
  const compras = await q<{ id: string; email: string; amount_cents: number; paid_at: string; attribution: { ultimo?: Origin; primeiro?: Origin } | null }>(
    `select id, email, amount_cents, paid_at::text, attribution from orders where status = 'pago' order by paid_at desc nulls last limit 50`).catch(() => []);
  const pedidos = await q<{ id: string; email: string; amount_cents: number; status: string; quando: string; pix: boolean; code: string | null; entregue: boolean; erro: string | null }>(
    `select o.id, o.email, o.amount_cents, o.status, o.created_at::text as quando, (o.pix_qr is not null) as pix, l.code, (o.access_email_at is not null) as entregue, o.access_email_error as erro from orders o left join licenses l on l.order_id = o.id order by (o.status = 'pago' and o.access_email_at is null and o.paid_at > now() - interval '30 days') desc, o.created_at desc limit 40`);
  const avisosMp = await q<{ key: string; updated_at: string }>(`select key, updated_at::text from settings where key in ('mp_aviso_ok', 'mp_aviso_recusado', 'mp_conferencia')`);
  const ultimo = (k: string) => { const r = avisosMp.find((a) => a.key === k); return r ? formatDate(r.updated_at, true) : "nenhum desde 29/12/2026"; };
  const alertas = await q<{ key: string; value: string; updated_at: string }>(`select key, value, updated_at::text from settings where key like 'alerta_pagamento:%' order by updated_at desc limit 20`);
  const porOrigem = new Map<string, { n: number; cents: number }>();
  for (const c of compras) { const k = originLabel(c.attribution?.ultimo ?? c.attribution?.primeiro); const v = porOrigem.get(k) ?? { n: 0, cents: 0 }; porOrigem.set(k, { n: v.n + 1, cents: v.cents + c.amount_cents }); }
  const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-black">Acessos e vendas</h1>
      <section className={`card p-5 ${sale.enabled ? "border-ok/60" : "border-orange/60"}`}>
        <h2 className="text-xl font-bold">{sale.enabled ? `Venda aberta: ${sale.priceLabel}, pagamento único` : sale.ready ? "Venda pausada" : "Venda desligada"}</h2>
        <ul className="mt-3 flex flex-col gap-1 text-fg-muted">
          <li>{sale.cents > 0 ? "✓" : "✗"} Preço definido{sale.cents > 0 ? `: ${sale.priceLabel}` : ""}</li>
          <li>{sale.credentials ? "✓" : "✗"} Mercado Pago {sale.credentials ? "configurado" : "faltando"}</li>
          <li>{sale.database ? "✓" : "✗"} Banco de dados {sale.database ? "configurado" : "faltando"}</li>
          <li>{sale.open ? "✓" : "✗"} Venda aberta pelo dono</li>
        </ul>
        {sale.open ? (
          <form action={setSaleOpen} className="mt-4"><input type="hidden" name="acao" value="pausar" /><button className="btn btn-ghost">Pausar a venda</button>
            <p className="mt-2 text-sm text-fg-subtle">Pausada, o botão de compra vira “Quero ser avisado” em todo o site. Quem já comprou não perde nada.</p></form>
        ) : (
          <form action={setSaleOpen} className="mt-4 rounded-lg border border-ink-600 p-3">
            <input type="hidden" name="acao" value="abrir" />
            <label className="flex items-start gap-3"><input type="checkbox" name="confirmo" className="mt-1 size-5" />
              <span className="text-sm">Confirmo que o caminho inteiro funciona: quem paga recebe o e-mail de confirmação e abre o app liberado no celular.</span></label>
            {sp.erro_venda && <p role="alert" className="mt-2 text-sm text-red">Marque a confirmação para abrir a venda.</p>}
            <button className="btn btn-primary mt-3" disabled={!sale.ready}>Abrir a venda</button>
          </form>
        )}
        <form action={savePrice} className="mt-4 flex flex-wrap items-end gap-3">
          <div><label className="field-label" htmlFor="p-preco">Preço do aplicativo (R$)</label><input id="p-preco" name="price" inputMode="decimal" placeholder="19,90" defaultValue={sale.cents ? (sale.cents / 100).toFixed(2).replace(".", ",") : ""} className="field max-w-40" /></div>
          <button className="btn btn-ghost">Salvar preço</button>
        </form>
        <p className="mt-2 text-sm text-fg-subtle">Vale para as próximas compras, na hora. Deixe vazio para voltar ao preço de lançamento (R$ 4,20).</p>
      </section>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {[["Vendas pagas", t.pagos], ["Receita", new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(t.receita / 100)], ["Pedidos pendentes", t.pendentes], ["Cortesias ativas", t.cortesias]].map(([l, v]) => (
          <div key={String(l)} className="card p-4"><p className="label text-fg-subtle">{l}</p><p className="font-display text-3xl font-black mt-1">{v}</p></div>
        ))}
      </div>

      <section id="pedidos" className="card p-5">
        <h2 className="text-xl font-bold">Pedidos</h2>
        <p className="mt-1 text-fg-muted">A cada 10 minutos o site confere sozinho quem pagou e não recebeu. Aqui você vê e resolve na hora.</p>
        <p className="mt-2 text-sm text-fg-subtle">Último aviso do Mercado Pago: {ultimo("mp_aviso_ok")}. Último aviso recusado: {ultimo("mp_aviso_recusado")}. Última conferência automática: {ultimo("mp_conferencia")}.</p>
        {sp.pedido_aviso && <p role="status" className="mt-3 rounded-lg border border-ok/60 p-3">{sp.pedido_aviso}</p>}
        {alertas.map((a) => { const v = JSON.parse(a.value) as { motivo: string; pedido: string; valor: number }; return (
          <form key={a.key} action={cuidarDoPedido} className="mt-3 rounded-lg border border-orange/60 p-3"><input type="hidden" name="acao" value="alerta-visto" /><input type="hidden" name="id" value={a.key} />
            <p><strong>{v.motivo}</strong>: {brl(Math.round(v.valor * 100))}, pagamento nº {a.key.split(":")[1]} no Mercado Pago, pedido {v.pedido.slice(0, 8).toUpperCase()}. Confira lá se é caso de devolver.</p>
            <button className="link text-sm mt-1">Já resolvi, tirar da lista</button></form>); })}
        <form action={cuidarDoPedido} className="mt-4"><input type="hidden" name="acao" value="conferir-todos" /><button className="btn btn-ghost">Conferir todos no Mercado Pago</button></form>
        <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm">
          <thead><tr className="text-fg-subtle"><th className="py-2 pr-3">Data</th><th className="py-2 pr-3">E-mail</th><th className="py-2 pr-3">Valor</th><th className="py-2 pr-3">Situação</th><th className="py-2">O que fazer</th></tr></thead>
          <tbody>
            {pedidos.length === 0 && <tr><td colSpan={5} className="py-3 text-fg-muted">Nenhum pedido ainda.</td></tr>}
            {pedidos.map((p) => (
              <tr key={p.id} className="border-t border-ink-700 align-top">
                <td className="py-2 pr-3 whitespace-nowrap">{formatDate(p.quando, true)}</td>
                <td className="py-2 pr-3">{p.email}<span className="block text-fg-subtle font-mono">{p.id.slice(0, 8).toUpperCase()}</span></td>
                <td className="py-2 pr-3 whitespace-nowrap">{brl(p.amount_cents)}<span className="block text-fg-subtle">{p.pix ? "Pix" : "Cartão ou MP"}</span></td>
                <td className="py-2 pr-3">{p.status === "pago" ? (p.entregue ? "Pago e entregue" : <strong className="text-orange">Pago, e-mail não enviado{p.erro ? `: ${p.erro}` : ""}</strong>) : p.status === "pendente" ? "Não pagou" : p.status === "recusado" ? "Recusado" : "Devolvido"}</td>
                <td className="py-2"><form action={cuidarDoPedido} className="flex flex-wrap items-center gap-2"><input type="hidden" name="id" value={p.id} />
                  {p.status === "pago"
                    ? <><input type="hidden" name="acao" value="reenviar" /><input name="email" type="email" defaultValue={p.email} aria-label={`E-mail do pedido ${p.id.slice(0, 8)}`} className="field max-w-60 text-sm" /><button className="link text-sm">Reenviar acesso</button></>
                    : <><input type="hidden" name="acao" value="conferir" /><button className="link text-sm">Conferir no Mercado Pago</button></>}
                </form></td>
              </tr>))}
          </tbody>
        </table></div>
      </section>

      <section id="cortesia" className="card p-5">
        <h2 className="text-xl font-bold">Liberar acesso de graça (cortesia)</h2>
        <p className="text-fg-muted mt-1 mb-4">Gera um link que abre o app já liberado, sem pagar e sem digitar nada. Dá para escolher o nome do código (aparece no fim do link) ou deixar o sistema sortear.</p>
        <form action={saveAppUrl} className="mb-5 flex flex-wrap items-end gap-3 rounded-lg border border-ink-600 p-3">
          <div className="grow min-w-60"><label className="field-label" htmlFor="c-appurl">Endereço do aplicativo (vai nas mensagens)</label><input id="c-appurl" name="app_url" type="url" defaultValue={savedAppUrl ?? ""} placeholder={DEFAULT_APP_URL} className="field" />
            <span className="field-hint">Vazio usa {DEFAULT_APP_URL}. As mensagens e os e-mails levam um link que abre o app já liberado.</span></div>
          <button className="btn btn-ghost">Salvar endereço</button>
        </form>
        <form action={createCourtesyAction} className="grid gap-3 sm:grid-cols-2">
          <div><label className="field-label" htmlFor="c-nome">Nome de quem recebe</label><input id="c-nome" name="nome" maxLength={60} defaultValue={nome} placeholder="João" className="field" /></div>
          <div><label className="field-label" htmlFor="c-tel">WhatsApp da pessoa (opcional)</label><input id="c-tel" name="tel" inputMode="tel" defaultValue={tel} placeholder="11 98765-4321" className="field" /><span className="field-hint">Com o número, o WhatsApp já abre a conversa com ela.</span></div>
          <div><label className="field-label" htmlFor="c-codigo">Nome do código (opcional)</label><input id="c-codigo" name="codigo" maxLength={30} placeholder="JOAO-VIP" autoCapitalize="characters" className="field uppercase" /><span className="field-hint">De 4 a 24 letras ou números. Vazio: o sistema cria um código como MS6-ABCD-EFGH-JKMN.</span></div>
          <div><label className="field-label" htmlFor="c-vagas">Quantas pessoas podem usar este código</label><input id="c-vagas" name="vagas" type="number" min={1} max={10000} defaultValue={1} inputMode="numeric" className="field" /><span className="field-hint">1 = código individual. 50 = as primeiras 50 pessoas (bom para influenciador ou grupo).</span></div>
          <div><label className="field-label" htmlFor="c-qtd">Quantos códigos gerar</label><input id="c-qtd" name="quantidade" type="number" min={1} max={200} defaultValue={1} inputMode="numeric" className="field" /><span className="field-hint">Mais de 1 = um código diferente para cada pessoa (sorteio, brinde). Com nome escolhido, saem numerados: NINA-01, NINA-02…</span></div>
          <div><label className="field-label" htmlFor="c-email">E-mail (opcional)</label><input id="c-email" name="email" type="email" className="field" /></div>
          <div><label className="field-label" htmlFor="c-duracao">Duração do acesso</label>
            <select id="c-duracao" name="duracao" className="field" defaultValue="0"><option value="0">Vitalício (cortesia)</option><option value="24">Teste grátis de 24 horas</option><option value="48">Teste grátis de 48 horas</option><option value="168">Teste grátis de 7 dias</option></select>
            <span className="field-hint">No teste, o relógio começa quando a pessoa abre o link. Depois, o app mostra a compra.</span></div>
          <div className="sm:col-span-2"><label className="field-label" htmlFor="c-campanha">Campanha (opcional)</label>
            <select id="c-campanha" name="campanha" className="field" defaultValue={sp.campanha ?? ""}><option value="">Sem campanha</option>{campanhas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <span className="field-hint">Junta este código aos números da campanha. <Link className="link" href="/admin/campanhas/">Criar ou ver campanhas</Link>.</span></div>
          <div className="sm:col-span-2"><label className="field-label" htmlFor="c-note">Anotação (por quê)</label><input id="c-note" name="note" maxLength={140} placeholder="Parceria Instagram, sorteio, amigo" className="field" /></div>
          <div className="sm:col-span-2"><button className="btn btn-primary">Gerar código</button></div>
        </form>
        {erro && <p role="alert" className="mt-4 rounded-lg border border-red/50 bg-red/10 p-3 text-red">{erro}</p>}
        {lote.length > 1 && (
          <div role="status" className="mt-5 card border-ok/60 p-4 sm:p-5">
            <p><strong>{lote.length} códigos gerados</strong>{lote[0].max_uses ? `, cada um para ${lote[0].max_uses} pessoas` : ", um para cada pessoa"}.</p>
            <label className="field-label mt-4" htmlFor="c-lista">Lista para copiar</label>
            <textarea id="c-lista" readOnly value={lote.map((l) => l.code).join("\n")} rows={Math.min(lote.length, 10)} className="field font-mono text-sm" />
            <div className="mt-3"><CopyText text={lote.map((l) => l.code).join("\n")} label="Copiar todos os códigos" /></div>
            <ul className="mt-4 divide-y divide-ink-600">
              {lote.map((l) => (
                <li key={l.code} className="py-2 flex items-center justify-between gap-3">
                  <span className="font-mono">{l.code}</span>
                  <a className="link text-sm whitespace-nowrap" target="_blank" rel="noopener" href={whatsappLink(courtesyMessage(l.code, null, site.url, l.max_uses, appUrl, trialOf(l.trial_hours)))}>Enviar no WhatsApp</a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {novo && (
          <div role="status" className="mt-5 card border-ok/60 p-4 sm:p-5">
            <p>Código gerado{nome ? ` para ${nome}` : ""}: <strong className="font-display text-2xl tracking-wider select-all break-all">{novo}</strong></p>
            {lote[0].max_uses && <p className="mt-1 text-fg-muted">Vale para as primeiras {lote[0].max_uses.toLocaleString("pt-BR")} pessoas. Acompanhe quantas já usaram na lista abaixo.</p>}
            <label className="field-label mt-4" htmlFor="c-msg">Mensagem pronta</label>
            <textarea id="c-msg" readOnly value={msg} rows={9} className="field text-sm" />
            <div className="mt-3 flex flex-col sm:flex-row gap-3">
              <a href={whatsappLink(msg, tel)} target="_blank" rel="noopener" className="btn btn-primary grow">{tel ? `Enviar no WhatsApp para ${nome || "a pessoa"}` : "Enviar no WhatsApp"}</a>
              <CopyText text={msg} />
            </div>
            <label className="field-label mt-5" htmlFor="c-msg-ig">Mensagem para o direct do Instagram</label>
            <textarea id="c-msg-ig" readOnly value={msgIg} rows={6} className="field text-sm" />
            <div className="mt-3"><CopyText text={msgIg} label="Copiar para o direct" /></div>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold mb-3">Códigos de acesso</h2>
        <div className="card overflow-x-auto"><table className="w-full text-left text-[0.95rem]">
          <thead><tr className="border-b border-ink-600 text-fg-subtle"><th className="p-3">Código</th><th className="p-3">Origem</th><th className="p-3">E-mail e anotação</th><th className="p-3">Criado</th><th className="p-3">Último uso</th><th className="p-3">Pessoas</th><th className="p-3">Situação</th></tr></thead>
          <tbody>
            {lic.length === 0 && <tr><td colSpan={7} className="p-5 text-fg-muted">Nenhum código ainda.</td></tr>}
            {lic.map((l) => (
              <tr key={l.code} className="border-b border-ink-700 last:border-0">
                <td className="p-3 font-mono whitespace-nowrap">{l.code}</td>
                <td className="p-3">{l.origin === "compra" ? "Compra" : l.trial_hours ? <>Teste de {l.trial_hours % 24 === 0 ? `${l.trial_hours / 24 === 1 ? "24 horas" : `${l.trial_hours / 24} dias`}` : `${l.trial_hours} h`}<span className="block text-sm text-fg-subtle">{l.vencido ? "acabou" : l.expires_at ? `até ${formatDate(l.expires_at, true)}` : "ainda não aberto"}</span></> : "Cortesia"}</td>
                <td className="p-3">{l.email ?? "sem e-mail"}{l.note && <span className="block text-sm text-fg-subtle">{l.note}</span>}</td>
                <td className="p-3 whitespace-nowrap">{formatDate(l.created_at, true)}</td>
                <td className="p-3 whitespace-nowrap">{l.last_used_at ? formatDate(l.last_used_at, true) : "nunca"}</td>
                <td className="p-3 whitespace-nowrap">{l.max_uses ? `${l.usados} de ${l.max_uses.toLocaleString("pt-BR")}${l.usados >= l.max_uses ? " · esgotado" : ""}` : "1 (individual)"}</td>
                <td className="p-3">{l.status === "ativa" ? (
                  <div className="flex flex-col gap-1.5">
                    {l.origin === "cortesia" && <a className="link text-sm whitespace-nowrap" target="_blank" rel="noopener" href={whatsappLink(courtesyMessage(l.code, /^Para: ([^·]+)/.exec(l.note ?? "")?.[1]?.trim(), site.url, l.max_uses, appUrl, trialOf(l.trial_hours)))}>Enviar no WhatsApp</a>}
                    <form action={revokeLicense}><input type="hidden" name="code" value={l.code} /><button className="link text-sm">Revogar</button></form>
                    {l.max_uses && l.usados > 0 && <form action={zerarAparelhos}><input type="hidden" name="code" value={l.code} /><button className="link text-sm whitespace-nowrap">Zerar aparelhos</button></form>}
                  </div>
                ) : <div className="flex flex-col gap-1.5"><span className="badge tone-red">Revogado</span><form action={reativarLicenca}><input type="hidden" name="code" value={l.code} /><button className="link text-sm">Reativar</button></form></div>}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
      <section className="card p-5" aria-labelledby="h-origem">
        <h2 id="h-origem" className="text-xl font-bold">De onde vieram as compras</h2>
        <p className="mt-1 text-sm text-fg-muted">Últimas 50 compras pagas. A origem é a visita que trouxe a pessoa (link com UTM, anúncio ou site que mandou). Sem o aceite da medição, aparece “direto ou sem consentimento”.</p>
        {compras.length === 0 ? <p className="mt-3 text-fg-muted">Nenhuma compra paga ainda.</p> : (<>
          <ul className="mt-3 flex flex-wrap gap-2">{[...porOrigem].sort((a, b) => b[1].cents - a[1].cents).map(([k, v]) => <li key={k} className="badge tone-violet">{k}: {v.n} · {brl(v.cents)}</li>)}</ul>
          <div className="mt-4 overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-left text-fg-subtle"><th className="py-2 pr-3">Data</th><th className="py-2 pr-3">E-mail</th><th className="py-2 pr-3">Valor</th><th className="py-2 pr-3">Origem (última visita)</th><th className="py-2">Primeira origem</th></tr></thead>
            <tbody>{compras.map((c) => (
              <tr key={c.id} className="border-t border-ink-700"><td className="py-2 pr-3 whitespace-nowrap">{c.paid_at ? formatDate(c.paid_at) : "—"}</td><td className="py-2 pr-3">{c.email}</td><td className="py-2 pr-3">{brl(c.amount_cents)}</td>
                <td className="py-2 pr-3">{originLabel(c.attribution?.ultimo)}{c.attribution?.ultimo?.landing ? <span className="text-fg-subtle"> · entrou por {c.attribution.ultimo.landing}</span> : null}</td><td className="py-2">{originLabel(c.attribution?.primeiro)}</td></tr>
            ))}</tbody>
          </table></div>
        </>)}
      </section>
    </div>
  );
}
