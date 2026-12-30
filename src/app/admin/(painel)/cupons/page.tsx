import { q } from "@/server/db";
import { createCouponAction, toggleCouponAction } from "@/server/admin-actions";
import { saleConfig } from "@/server/mercadopago";
import { hojeEmBrasilia } from "@/server/cupons";
import { brl, DESCONTO_MAXIMO_PERCENTUAL, descricaoDoDesconto, PRECO_MINIMO_CENTS, precoComCupom, type Cupom } from "@/lib/cupons";
import { formatDate } from "@/lib/labels";
import { site } from "@/lib/site";
import { CopyText } from "@/components/client";

export const metadata = { title: "Cupons" };

type Linha = Cupom & { note: string | null; created_at: string; campanha_id: string | null; campanha: string | null; pagos: number; abertos: number; receita: number };

export default async function Cupons({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [sale, campanhas, linhas] = await Promise.all([
    saleConfig(),
    q<{ id: string; name: string }>(`select id, name from campaigns order by created_at desc`),
    // "abertos": Pix gerado e ainda no prazo; ocupam a vaga até vencer, para o limite não estourar.
    q<Linha>(`select k.code, k.kind, k.value, k.starts_on::text, k.ends_on::text, k.max_uses, k.active, k.note, k.created_at::text,
        k.campaign_id as campanha_id, c.name as campanha,
        (select count(*) from orders o where o.coupon_code = k.code and o.status = 'pago')::int as pagos,
        (select count(*) from orders o where o.coupon_code = k.code and o.status = 'pendente' and coalesce(o.pix_expires_at, o.created_at + interval '30 minutes') > now())::int as abertos,
        (select coalesce(sum(o.amount_cents), 0) from orders o where o.coupon_code = k.code and o.status = 'pago')::int as receita
      from coupons k left join campaigns c on c.id = k.campaign_id order by k.created_at desc`),
  ]);
  const hoje = hojeEmBrasilia();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-black">Cupons de desconto</h1>
        <p className="text-fg-muted mt-1 max-w-3xl">Quem tem o cupom digita na hora de comprar e paga menos. O preço de agora é {sale.priceLabel ?? "não definido"}. Para dar o app de graça, use a cortesia em Acessos e vendas ou Pessoas: o cupom nunca deixa a compra abaixo de {brl(PRECO_MINIMO_CENTS)}.</p>
      </div>

      <section id="novo" className="card p-5" aria-labelledby="h-novo">
        <h2 id="h-novo" className="text-xl font-bold mb-4">Novo cupom</h2>
        <form action={createCouponAction} className="grid gap-3 sm:grid-cols-2">
          <div><label className="field-label" htmlFor="k-codigo">Código</label><input id="k-codigo" name="codigo" required maxLength={24} defaultValue={sp.codigo ?? ""} placeholder="NINA10" autoCapitalize="characters" className="field uppercase" /><span className="field-hint">De 3 a 24 letras ou números (pode usar hífen). É o que a pessoa digita.</span></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="field-label" htmlFor="k-tipo">Tipo</label><select id="k-tipo" name="tipo" className="field" defaultValue="percentual"><option value="percentual">Porcentagem</option><option value="valor">Valor em reais</option></select></div>
            <div><label className="field-label" htmlFor="k-valor">Desconto</label><input id="k-valor" name="valor" required inputMode="decimal" defaultValue={sp.valor ?? ""} placeholder="10 ou 1,50" className="field" /></div>
            <span className="field-hint col-span-2">Porcentagem: de 1 a {DESCONTO_MAXIMO_PERCENTUAL}. Valor: em reais, como 1,50.</span>
          </div>
          <div><label className="field-label" htmlFor="k-campanha">Campanha (opcional)</label>
            <select id="k-campanha" name="campanha" className="field" defaultValue={sp.campanha ?? ""}><option value="">Sem campanha</option>{campanhas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <span className="field-hint">Com campanha, as compras com este cupom entram nos números dela.</span></div>
          <div><label className="field-label" htmlFor="k-limite">Limite de usos (opcional)</label><input id="k-limite" name="limite" type="number" min={1} max={100000} inputMode="numeric" placeholder="Sem limite" className="field" /><span className="field-hint">50 = vale para as primeiras 50 compras.</span></div>
          <div><label className="field-label" htmlFor="k-inicio">Vale a partir de (opcional)</label><input id="k-inicio" name="inicio" type="date" className="field" /></div>
          <div><label className="field-label" htmlFor="k-fim">Vale até (opcional)</label><input id="k-fim" name="fim" type="date" className="field" /><span className="field-hint">Vale até o fim desse dia, no horário de Brasília.</span></div>
          <div className="sm:col-span-2"><label className="field-label" htmlFor="k-anot">Anotação (opcional)</label><input id="k-anot" name="anotacao" maxLength={140} placeholder="Combinado com a Nina no direct" className="field" /></div>
          <div className="sm:col-span-2"><button className="btn btn-primary">Criar cupom</button></div>
        </form>
        {sp.erro && <p role="alert" className="mt-4 rounded-lg border border-red/50 bg-red/10 p-3 text-red">{sp.erro}</p>}
      </section>

      <section aria-labelledby="h-lista">
        <h2 id="h-lista" className="text-xl font-bold mb-3">Seus cupons</h2>
        {linhas.length === 0 && <p className="card p-5 text-fg-muted">Nenhum cupom ainda.</p>}
        <ul className="flex flex-col gap-4">
          {linhas.map((k) => {
            const agora = sale.cents > 0 ? precoComCupom(sale.cents, k, hoje, k.pagos + k.abertos) : null;
            const situacao = agora == null ? "Sem preço definido" : agora.ok ? `Valendo: ${sale.priceLabel} vira ${brl(agora.cents)}` : { pausado: "Pausado", antes: "Ainda não começou", vencido: "Vencido", esgotado: "Esgotado" }[agora.motivo];
            const link = new URL("/app/", site.url);
            link.searchParams.set("cupom", k.code);
            if (k.campanha_id) { link.searchParams.set("utm_source", "cupom"); link.searchParams.set("utm_medium", "campanha"); link.searchParams.set("utm_campaign", k.campanha_id); }
            link.hash = "comprar";
            return (
              <li key={k.code} id={`k-${k.code}`} className={`card p-5 ${sp.novo === k.code ? "border-ok/60" : ""}`}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="font-mono text-xl font-bold tracking-wider">{k.code}</h3>
                  <span className={`badge ${agora?.ok ? "tone-ok" : "tone-violet"}`}>{situacao}</span>
                  <span className="text-sm text-fg-subtle">{descricaoDoDesconto(k)}{k.campanha ? ` · ${k.campanha}` : ""}</span>
                </div>
                <p className="mt-1 text-fg-muted">
                  {k.starts_on || k.ends_on ? `De ${k.starts_on ? formatDate(k.starts_on) : "agora"} até ${k.ends_on ? formatDate(k.ends_on) : "sem fim"}. ` : "Sem prazo. "}
                  {k.max_uses ? `Usado ${k.pagos} de ${k.max_uses.toLocaleString("pt-BR")} vezes${k.abertos ? ` (mais ${k.abertos} com pagamento aberto)` : ""}.` : `Usado ${k.pagos} ${k.pagos === 1 ? "vez" : "vezes"}${k.abertos ? ` (mais ${k.abertos} com pagamento aberto)` : ""}.`}
                  {` Receita: ${brl(k.receita)}.`}
                </p>
                {k.note && <p className="mt-1 text-sm text-fg-subtle">{k.note}</p>}
                <div className="mt-4">
                  <p className="field-label">Link que já abre a compra com o cupom</p>
                  <p className="font-mono text-sm break-all select-all rounded-lg border border-ink-600 p-2">{link.toString()}</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <CopyText text={link.toString()} label="Copiar o link" />
                    <form action={toggleCouponAction}><input type="hidden" name="code" value={k.code} /><button className="btn btn-ghost">{k.active ? "Pausar o cupom" : "Voltar a valer"}</button></form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
