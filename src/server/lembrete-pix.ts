import "server-only";
import { q } from "./db";
import { brl, esc } from "./access";
import { sendEmail } from "./email";
import { paymentsOfOrder, saleConfig } from "./mercadopago";
import { site } from "@/lib/site";

/** Página de compra, com a etiqueta que diz ao Analytics que a pessoa veio do lembrete. */
const linkDaCompra = () => `${site.url}/app/?utm_source=email&utm_medium=lembrete&utm_campaign=pix_vencido#pagar`;

/** E-mail de "seu Pix venceu": um por pessoa, para quem gerou o código e não pagou. */
export function lembretePixEmail(o: { cents: number; cupom?: string | null }) {
  const link = linkDaCompra();
  const subject = "Seu Pix venceu, mas dá para gerar outro";
  const abertura = "Você começou a compra do Missões Secretas GTA 6 e o código Pix venceu antes do pagamento. Nada foi cobrado.";
  const piada = o.cents === 420 ? " Sim, 4,20. Entendedores entenderão. 😏" : "";
  const preco = `${brl(o.cents)}, uma vez só, sem mensalidade.${piada}`;
  const cupom = o.cupom ? `Seu cupom ${o.cupom} ainda vale: digite de novo na hora de pagar.` : "";
  const vantagens = [
    "Todas as missões secretas que a gente já mapeou, num lugar só.",
    "Missão nova e correção todo dia.",
    "Você marca o que já fez e vê o que falta.",
  ];
  const passos = "Toque no botão, preencha o e-mail e a senha, copie o código novo e pague no app do seu banco. O código novo vale por 30 minutos.";
  const jaPagou = "Já pagou? Não pague de novo: o acesso chega neste e-mail. Se demorar, responda esta mensagem.";
  const unico = "Este é o único lembrete: não vamos mandar outro. Não foi você? É só ignorar.";
  const p = (t: string, estilo = "font-size:15px;color:#bdb8d9") => `<p style="margin:0 0 18px;line-height:1.5;${estilo}">${t}</p>`;
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#0c0b19;font-family:Arial,Helvetica,sans-serif;color:#f5f3ff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#131127;border:1px solid #2a2650;border-radius:14px" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 24px">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#ff4d9d;font-weight:bold">Missões Secretas GTA 6</p>
<h1 style="margin:0 0 14px;font-size:24px;line-height:1.2;color:#ffffff">Seu Pix venceu. Bora de novo?</h1>
${p(esc(abertura), "font-size:16px;color:#bdb8d9")}
<ul style="margin:0 0 20px;padding-left:20px;font-size:15px;line-height:1.55;color:#bdb8d9">${vantagens.map((v) => `<li style="margin-bottom:6px">${esc(v)}</li>`).join("")}</ul>
${p(esc(preco), "font-size:16px;font-weight:bold;color:#ffffff")}
${cupom ? p(esc(cupom)) : ""}
<p style="margin:0 0 22px"><a href="${esc(link)}" style="display:inline-block;background:#6d43e0;color:#ffffff;text-decoration:none;font-weight:bold;font-size:17px;padding:14px 26px;border-radius:10px">Gerar um Pix novo</a></p>
${p(esc(passos))}
${p(esc(jaPagou))}
${p("A gente passa a visão. O corre é contigo.", "font-size:15px;font-weight:bold;color:#ffffff")}
<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#9690b8">${esc(unico)}</p>
<p style="margin:14px 0 0;font-size:12px;color:#9690b8">Guia não oficial, sem ligação com a Rockstar Games. <a href="${site.url}" style="color:#9690b8">${site.url.replace(/^https?:\/\//, "")}</a></p>
</td></tr></table></td></tr></table></body></html>`;
  const text = ["Seu Pix venceu. Bora de novo?", "", abertura, "", ...vantagens.map((v) => `- ${v}`), "", preco, ...(cupom ? [cupom] : []), "", `Gerar um Pix novo: ${link}`, "", passos, "", jaPagou, "", "A gente passa a visão. O corre é contigo.", "", unico, "", "Guia não oficial, sem ligação com a Rockstar Games."].join("\n");
  return { subject, html, text };
}

/**
 * Pedido do dono em 01/01/2027: mandar também a quem deixou o Pix vencer antes de o lembrete existir.
 * Pix vencido antes desta hora entra na fila sem o limite de 3 horas.
 */
const retroativoAte = () => process.env.LEMBRETE_RETROATIVO_ATE || "2027-01-01T20:00:00Z";
/** O serviço de e-mail tem cota por dia, e a confirmação de compra vem primeiro. */
const ANTIGOS_POR_DIA = 60, POR_VEZ = 20;

/**
 * Manda o lembrete a quem deixou o Pix vencer. Roda logo depois da conferência automática (a cada 10 minutos).
 * Travas: venda aberta; Pix vencido há pelo menos 15 minutos e no máximo 3 horas (fora os antigos, acima); pedido ainda pendente; uma vez só por
 * e-mail, para sempre; nunca a quem já tem acesso, pagou ou tem outro pedido mais novo. Antes de mandar, relê o
 * Mercado Pago: na dúvida (erro, pago ou em análise), não manda.
 */
export async function lembrarPixVencido(): Promise<number> {
  const sale = await saleConfig();
  if (!sale.enabled) return 0;
  const inicio = Date.now();
  const [{ n: hoje }] = await q<{ n: number }>(`select count(*)::int as n from orders where pix_reminder_at > now() - interval '24 hours'`);
  const fila = await q<{ id: string; email: string; coupon_code: string | null; antigo: boolean }>(
    `select o.id, o.email, o.coupon_code, (o.pix_expires_at < now() - interval '3 hours') as antigo from orders o
      where o.status = 'pendente' and o.pix_qr is not null
        and o.pix_expires_at < now() - interval '15 minutes'
        and (o.pix_expires_at > now() - interval '3 hours' or o.pix_expires_at < $1::timestamptz)
        and not exists (select 1 from orders x where lower(x.email) = lower(o.email) and (x.status in ('pago', 'estornado') or x.pix_reminder_at is not null or x.created_at > o.created_at))
        and not exists (select 1 from licenses l where lower(l.email) = lower(o.email) and l.status = 'ativa' and (l.expires_at is null or l.expires_at > now()))
      order by o.pix_expires_at desc`, [retroativoAte()]);
  let enviados = 0, recusados = 0, falhas = 0, pulados = 0, tentados = 0;
  for (const o of fila) {
    if (tentados >= POR_VEZ || Date.now() - inicio > 25_000) break;
    if (o.antigo && hoje + enviados >= ANTIGOS_POR_DIA) continue;
    tentados++;
    try {
      if ((await paymentsOfOrder(o.id)).some((p) => !["cancelled", "pending", "rejected"].includes(p.status))) { pulados++; continue; }
      let cents = sale.cents, cupom: string | null = null;
      if (o.coupon_code) {
        const { avaliarCupom } = await import("./cupons");
        const c = await avaliarCupom(o.coupon_code, sale.cents);
        if (c.ok) { cents = c.cents; cupom = c.code; }
      }
      // Marca antes de mandar: duas conferências ao mesmo tempo nunca mandam dois.
      if (!(await q(`update orders set pix_reminder_at = now() where id = $1 and status = 'pendente' and pix_reminder_at is null returning id`, [o.id])).length) continue;
      const r = await sendEmail({ to: o.email, ...lembretePixEmail({ cents, cupom }), idem: `lembrete-pix-${o.id}` });
      if (r.ok) enviados++;
      else if (/\((400|422)\)/.test(r.error)) recusados++; // endereço inválido: fica marcado, não adianta repetir
      else {
        falhas++;
        await q(`update orders set pix_reminder_at = null where id = $1`, [o.id]); // tenta de novo na próxima
        break; // cota ou serviço fora do ar: insistir agora só piora
      }
    } catch { falhas++; }
  }
  // Só números, nunca e-mails: é daqui que sai o relatório.
  if (tentados) {
    const [t] = await q<{ total: number; voltaram: number }>(`select count(distinct lower(o.email))::int as total, count(distinct lower(o.email)) filter (where exists (select 1 from orders x where lower(x.email) = lower(o.email) and x.status = 'pago' and x.paid_at > o.pix_reminder_at))::int as voltaram from orders o where o.pix_reminder_at is not null`);
    console.warn(`[lembrete] fila ${fila.length}, enviados ${enviados}, recusados ${recusados}, falhas ${falhas}, pulados ${pulados}; total ${t.total}, compraram depois ${t.voltaram}`);
  }
  return enviados;
}
