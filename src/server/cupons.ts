import "server-only";
import { q } from "./db";
import { codigoDoCupom, MENSAGEM_RECUSA, precoComCupom, type Cupom } from "@/lib/cupons";

/** Hoje no horário de Brasília, "AAAA-MM-DD": o cupom vale até o fim do dia do "fim". */
export const hojeEmBrasilia = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

/**
 * Usos de um cupom: compras pagas mais as abertas nos últimos 30 minutos (Pix no prazo ou cartão em andamento).
 * Assim, um cupom "para os primeiros 50" não passa de 50 por gente pagando ao mesmo tempo.
 */
export async function usosDoCupom(code: string): Promise<number> {
  const [r] = await q<{ n: number }>(
    `select count(*)::int as n from orders where coupon_code = $1 and (status = 'pago' or (status = 'pendente' and coalesce(pix_expires_at, created_at + interval '30 minutes') > now()))`, [code]);
  return r?.n ?? 0;
}

export type CupomAvaliado =
  | { ok: true; code: string; cents: number; descontoCents: number; listCents: number }
  | { ok: false; message: string };

/** Confere um cupom digitado contra o preço de agora. Quem cobra usa o "cents" daqui, nunca o que veio da tela. */
export async function avaliarCupom(raw: string, listCents: number): Promise<CupomAvaliado> {
  const code = codigoDoCupom(raw);
  if (!code) return { ok: false, message: MENSAGEM_RECUSA.inexistente };
  const [c] = await q<Cupom>(`select code, kind, value, starts_on::text, ends_on::text, max_uses, active from coupons where code = $1`, [code]);
  if (!c) return { ok: false, message: MENSAGEM_RECUSA.inexistente };
  const r = precoComCupom(listCents, c, hojeEmBrasilia(), await usosDoCupom(code));
  return r.ok ? { ok: true, code, cents: r.cents, descontoCents: r.descontoCents, listCents } : { ok: false, message: MENSAGEM_RECUSA[r.motivo] };
}
