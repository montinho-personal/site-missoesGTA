import "server-only";
import { q } from "./db";
import { licenseForPaidOrder } from "./licenses";
import { getPayment, paymentsOfOrder, type MpPayment } from "./mercadopago";

/** O valor pago cobre o pedido, em reais. */
const cobre = (pay: MpPayment, cents: number) => pay.currency_id === "BRL" && Math.round(pay.transaction_amount * 100) >= cents;

/** Dinheiro que entrou e não casou com o pedido: fica guardado para o dono ver no painel, uma vez por pagamento. */
async function alerta(pay: MpPayment, motivo: string) {
  console.error(`[pagamento] ${motivo}: pagamento ${pay.id}, pedido ${pay.external_reference}`);
  await q(`insert into settings (key, value) values ($1, $2) on conflict (key) do nothing`, [`alerta_pagamento:${pay.id}`, JSON.stringify({ motivo, pedido: pay.external_reference, valor: pay.transaction_amount })]);
}

/**
 * Aplica ao pedido o estado de um pagamento lido na API do Mercado Pago.
 * Usado pelo webhook, pela página de acesso e pela conferência automática.
 * Idempotente: o Mercado Pago repete avisos, e a página pode conferir várias vezes.
 */
export async function applyPayment(pay: MpPayment): Promise<string> {
  if (!pay.external_reference) return "pagamento não encontrado";
  const [order] = await q<{ id: string; email: string; amount_cents: number; status: string; payment_id: string | null; pix: boolean }>(`select id, email, amount_cents, status, payment_id, (pix_qr is not null) as pix from orders where id = $1`, [pay.external_reference]);
  if (!order) return "pedido desconhecido";

  if (pay.status === "approved") {
    // Só libera se o valor pago for o do pedido, na moeda certa.
    if (!cobre(pay, order.amount_cents)) { await alerta(pay, "Valor pago menor que o do pedido"); return "valor divergente"; }
    if (order.status === "pago" && order.payment_id && order.payment_id !== String(pay.id)) await alerta(pay, "Pagamento repetido no mesmo pedido");
    // Pedido devolvido que voltou a ser pago (contestação ganha ou novo pagamento): o acesso volta junto.
    if (order.status === "estornado") {
      await q(`update licenses set status = 'ativa', revoked_at = null where order_id = $1`, [order.id]);
      await q(`update orders set access_email_at = null where id = $1`, [order.id]);
    }
    await q(`update orders set status = 'pago', payment_id = case when status = 'pago' then payment_id else $2 end, paid_at = coalesce(paid_at, now()) where id = $1`, [order.id, String(pay.id)]);
    await entregar(order.id, order.email);
  } else if (pay.status === "refunded" || pay.status === "charged_back" || pay.status === "cancelled") {
    // Na página do Mercado Pago um pedido pode ter várias tentativas (um Pix abandonado, depois o cartão).
    // Só o cancelamento do pagamento que liberou o pedido tira o acesso; o de outra tentativa não muda nada.
    if (order.status !== "pago" || order.payment_id !== String(pay.id)) return "ok";
    // Pagou duas vezes e uma foi devolvida: a outra segue valendo.
    const outro = (await paymentsOfOrder(order.id)).find((p) => p.status === "approved" && String(p.id) !== String(pay.id) && cobre(p, order.amount_cents));
    if (outro) { await q(`update orders set payment_id = $2 where id = $1`, [order.id, String(outro.id)]); return "ok"; }
    await q(`update orders set status = 'estornado' where id = $1`, [order.id]);
    await q(`update licenses set status = 'revogada', revoked_at = now() where order_id = $1 and status = 'ativa'`, [order.id]);
  } else if (pay.status === "rejected") {
    await q(`update orders set status = 'recusado', payment_id = $2 where id = $1 and status = 'pendente'`, [order.id, String(pay.id)]);
  }
  return "ok";
}

/** Gera o acesso de um pedido pago e manda o e-mail (uma vez só). Se o e-mail falhar, a conferência automática tenta de novo. */
export async function entregar(orderId: string, email: string): Promise<void> {
  await licenseForPaidOrder(orderId, email);
  const { deliverAccess } = await import("./access");
  await deliverAccess(orderId);
}

/** Confere na API um pagamento ainda pendente. Nunca derruba a página: em erro, fica como estava. */
export async function refreshPayment(paymentId: string): Promise<void> {
  try {
    const pay = await getPayment(paymentId);
    // Um Pix que expirou sem pagar volta como "cancelled": não há o que estornar, o pedido segue pendente.
    if (pay && pay.status !== "cancelled") await applyPayment(pay);
  } catch {}
}

/** Pedido no cartão ainda aberto: procura na API os pagamentos dele, libera se houver um aprovado e diz em que pé está. */
export async function refreshCardOrder(orderId: string): Promise<"pago" | "analise" | "recusado" | null> {
  try {
    const todos = await paymentsOfOrder(orderId);
    const pago = todos.find((p) => p.status === "approved");
    if (pago) { await applyPayment(pago); return "pago"; }
    if (todos.some((p) => p.status === "in_process" || p.status === "authorized")) return "analise";
    return todos[0]?.status === "rejected" ? "recusado" : null;
  } catch { return null; }
}

/**
 * Conferência automática (a cada 10 minutos, ver vercel.json) e pelo botão do painel: acha quem pagou e não recebeu.
 * Pedidos das últimas 2 horas são conferidos sempre; os mais antigos (até 3 dias), cerca de uma vez por hora.
 */
export async function conferirPendentes(o: { todos?: boolean } = {}): Promise<{ conferidos: number; liberados: number; falhas: number }> {
  const abertos = await q<{ id: string }>(
    `select id from orders where status in ('pendente', 'recusado') and created_at > now() - interval '3 days' and created_at < now() - interval '1 minute'
      and ($1::boolean or created_at > now() - interval '2 hours' or (hashtext(id) & 2147483647) % 6 = floor(extract(epoch from now()) / 600)::bigint % 6)
      order by created_at desc limit 150`, [Boolean(o.todos)]);
  let liberados = 0, falhas = 0;
  const fila = [...abertos];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let p = fila.shift(); p; p = fila.shift()) {
      try {
        const pago = (await paymentsOfOrder(p.id)).find((x) => x.status === "approved");
        if (pago && (await applyPayment(pago)) === "ok") liberados++;
      } catch { falhas++; }
    }
  }));
  // Pago sem acesso gerado ou sem e-mail entregue: completa a entrega.
  const semEntrega = await q<{ id: string; email: string }>(
    `select o.id, o.email from orders o left join licenses l on l.order_id = o.id where o.status = 'pago' and o.paid_at > now() - interval '3 days' and o.paid_at < now() - interval '2 minutes' and (l.code is null or (o.access_email_at is null and l.status = 'ativa')) limit 50`);
  for (const p of semEntrega) { try { await entregar(p.id, p.email); } catch { falhas++; } }
  if (liberados || falhas) console.warn(`[pagamento] conferência: ${abertos.length} pedidos, ${liberados} liberados, ${falhas} falhas`);
  return { conferidos: abertos.length, liberados, falhas };
}
