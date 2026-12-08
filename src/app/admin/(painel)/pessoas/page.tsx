import Link from "next/link";
import { q } from "@/server/db";
import { liberarPessoaAction, revokeLicense } from "@/server/admin-actions";
import { saleConfig } from "@/server/mercadopago";
import { DEFAULT_APP_URL } from "@/server/access";
import { courtesyMessage, whatsappLink } from "@/lib/share-copy";
import { formatDate } from "@/lib/labels";
import { site } from "@/lib/site";
import { CopyText } from "@/components/client";

export const metadata = { title: "Pessoas" };

type Pessoa = {
  code: string; email: string; person_name: string | null; whatsapp: string | null; origin: "compra" | "cortesia"; status: string;
  trial_hours: number | null; expires_at: string | null; vencido: boolean; last_used_at: string | null; created_at: string; note: string | null;
  campanha: string | null; tem_senha: boolean;
};

const acesso = (p: Pessoa) => p.origin === "compra" ? "Comprou" : p.trial_hours
  ? `Teste de ${p.trial_hours % 24 === 0 ? (p.trial_hours === 24 ? "24 horas" : `${p.trial_hours / 24} dias`) : `${p.trial_hours} h`}${p.vencido ? " · acabou" : p.expires_at ? ` · até ${formatDate(p.expires_at, true)}` : " · ainda não aberto"}`
  : "Liberado de graça";

export default async function Pessoas({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const busca = (sp.busca ?? "").trim().toLowerCase().slice(0, 80);
  const [campanhas, savedAppUrl, sale] = await Promise.all([
    q<{ id: string; name: string }>(`select id, name from campaigns order by created_at desc`),
    q<{ value: string }>(`select value from settings where key = 'app_url'`).then((r) => r[0]?.value ?? null),
    saleConfig(),
  ]);
  const appUrl = savedAppUrl ?? DEFAULT_APP_URL;
  const lote = sp.lote && /^[a-f0-9]{16}$/.test(sp.lote)
    ? (await q<{ code: string; email: string | null; trial_hours: number | null }>(`select code, email, trial_hours from licenses where batch = $1`, [sp.lote]))[0] : undefined;
  const msg = lote ? courtesyMessage(lote.code, sp.nome, site.url, null, appUrl, { trialHours: lote.trial_hours, preco: sale.priceLabel ?? undefined }) : "";
  const pessoas = await q<Pessoa>(`
    select l.code, l.email, l.person_name, l.whatsapp, l.origin, l.status, l.trial_hours, l.expires_at::text,
      (l.expires_at is not null and l.expires_at <= now()) as vencido, l.last_used_at::text, l.created_at::text, l.note,
      c.name as campanha, exists (select 1 from accounts a where a.email = lower(l.email)) as tem_senha
    from licenses l left join campaigns c on c.id = l.campaign_id
    where l.email is not null and ($1 = '' or lower(l.email) like '%' || $1 || '%' or lower(coalesce(l.person_name, '')) like '%' || $1 || '%')
    order by l.created_at desc limit 300`, [busca]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-black">Pessoas</h1>
        <p className="text-fg-muted mt-1 max-w-3xl">Quem tem o app pelo e-mail: quem comprou e quem você liberou. Para liberar um grupo com um código só (influenciador, sorteio), use <Link className="link" href="/admin/acessos/#cortesia">Acessos e vendas</Link>.</p>
      </div>

      <section id="liberar" className="card p-5" aria-labelledby="h-liberar">
        <h2 id="h-liberar" className="text-xl font-bold">Liberar o app para uma pessoa</h2>
        <p className="text-fg-muted mt-1 mb-4">Sem pagar. A pessoa entra de dois jeitos: pelo link da mensagem, que abre o app já liberado, ou com o e-mail dela. Para entrar com o e-mail, ela toca em “Esqueci a senha” no app e cria a senha pelo link que chega.</p>
        <form action={liberarPessoaAction} className="grid gap-3 sm:grid-cols-2">
          <div><label className="field-label" htmlFor="p-nome">Nome</label><input id="p-nome" name="nome" maxLength={60} defaultValue={sp.nome ?? ""} placeholder="João" className="field" /></div>
          <div><label className="field-label" htmlFor="p-email">E-mail</label><input id="p-email" name="email" type="email" required maxLength={160} defaultValue={sp.email ?? ""} placeholder="joao@exemplo.com" className="field" /></div>
          <div><label className="field-label" htmlFor="p-tel">WhatsApp (opcional)</label><input id="p-tel" name="tel" inputMode="tel" placeholder="11 98765-4321" className="field" /></div>
          <div><label className="field-label" htmlFor="p-campanha">Campanha (opcional)</label>
            <select id="p-campanha" name="campanha" className="field" defaultValue=""><option value="">Sem campanha</option>{campanhas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="field-label" htmlFor="p-duracao">Duração</label>
            <select id="p-duracao" name="duracao" className="field" defaultValue="0"><option value="0">Para sempre</option><option value="24">Teste de 24 horas</option><option value="48">Teste de 48 horas</option><option value="168">Teste de 7 dias</option></select></div>
          <div><label className="field-label" htmlFor="p-anot">Anotação (opcional)</label><input id="p-anot" name="anotacao" maxLength={140} placeholder="Aluno da turma de dezembro" className="field" /></div>
          <div className="sm:col-span-2"><button className="btn btn-primary">Liberar</button></div>
        </form>
        {sp.erro && <p role="alert" className="mt-4 rounded-lg border border-red/50 bg-red/10 p-3 text-red">{sp.erro}</p>}
        {lote && (
          <div role="status" className="mt-5 card border-ok/60 p-4 sm:p-5">
            <p>Liberado{sp.nome ? ` para ${sp.nome}` : ""}{lote.email ? ` (${lote.email})` : ""}. Código: <strong className="font-display text-xl tracking-wider select-all break-all">{lote.code}</strong></p>
            <label className="field-label mt-4" htmlFor="p-msg">Mensagem pronta</label>
            <textarea id="p-msg" readOnly value={msg} rows={8} className="field text-sm" />
            <div className="mt-3 flex flex-col sm:flex-row gap-3">
              <a href={whatsappLink(msg, sp.tel)} target="_blank" rel="noopener" className="btn btn-primary grow">{sp.tel ? `Enviar no WhatsApp para ${sp.nome || "a pessoa"}` : "Enviar no WhatsApp"}</a>
              <CopyText text={msg} />
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="h-lista">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
          <h2 id="h-lista" className="text-xl font-bold">Quem tem acesso pelo e-mail</h2>
          <form className="flex gap-2" role="search"><label className="sr-only" htmlFor="p-busca">Procurar por nome ou e-mail</label><input id="p-busca" name="busca" defaultValue={busca} placeholder="Nome ou e-mail" className="field" /><button className="btn btn-ghost">Procurar</button></form>
        </div>
        <div className="card overflow-x-auto"><table className="w-full text-left text-[0.95rem]">
          <thead><tr className="border-b border-ink-600 text-fg-subtle"><th className="p-3">Pessoa</th><th className="p-3">Acesso</th><th className="p-3">Campanha</th><th className="p-3">Senha</th><th className="p-3">Desde</th><th className="p-3">Último uso</th><th className="p-3">Situação</th></tr></thead>
          <tbody>
            {pessoas.length === 0 && <tr><td colSpan={7} className="p-5 text-fg-muted">{busca ? "Ninguém com esse nome ou e-mail." : "Ninguém ainda."}</td></tr>}
            {pessoas.map((p) => (
              <tr key={p.code} className="border-b border-ink-700 last:border-0">
                <td className="p-3"><span className="font-semibold">{p.person_name ?? /^Para: ([^·]+)/.exec(p.note ?? "")?.[1]?.trim() ?? "Sem nome"}</span><span className="block text-sm text-fg-subtle break-all">{p.email}</span>{p.whatsapp && <a className="link text-sm" target="_blank" rel="noopener" href={whatsappLink("", p.whatsapp)}>WhatsApp</a>}</td>
                <td className="p-3">{acesso(p)}<span className="block font-mono text-xs text-fg-subtle">{p.code}</span></td>
                <td className="p-3">{p.campanha ?? <span className="text-fg-subtle">nenhuma</span>}</td>
                <td className="p-3">{p.tem_senha ? "Criada" : <span className="text-fg-subtle">ainda não</span>}</td>
                <td className="p-3 whitespace-nowrap">{formatDate(p.created_at, true)}</td>
                <td className="p-3 whitespace-nowrap">{p.last_used_at ? formatDate(p.last_used_at, true) : "nunca"}</td>
                <td className="p-3">{p.status === "ativa"
                  ? <form action={revokeLicense}><input type="hidden" name="code" value={p.code} /><button className="link text-sm">Tirar o acesso</button></form>
                  : <span className="badge tone-red">Sem acesso</span>}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
    </div>
  );
}
