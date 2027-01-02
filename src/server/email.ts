import "server-only";

/**
 * Envio de e-mail pelo Resend (https://resend.com). Variáveis na hospedagem, nunca no repositório:
 *   RESEND_API_KEY  chave da conta
 *   EMAIL_FROM      remetente, ex.: "Missões Secretas GTA 6 <acesso@missoessecretasgta.com.br>"
 *   EMAIL_REPLY_TO  opcional: para onde vão as respostas do cliente
 * Sem chave, nada é enviado e a função devolve o motivo: o painel mostra a compra como "acesso não entregue".
 */
export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY);

export async function sendEmail(m: { to: string; subject: string; html: string; text: string; /** Mesma chave = mesmo e-mail: repetir o envio não manda duas vezes. */ idem?: string; from?: string; headers?: Record<string, string> }): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "Envio de e-mail não configurado" };
  for (let vez = 1; ; vez++) {
  let error = "O serviço de e-mail não respondeu";
  try {
    const res = await fetch(`${(process.env.RESEND_API_BASE || "https://api.resend.com").replace(/\/$/, "")}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(m.idem ? { "Idempotency-Key": m.idem } : {}) },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: m.from || process.env.EMAIL_FROM || "Missões Secretas GTA 6 <acesso@missoessecretasgta.com.br>",
        to: [m.to], subject: m.subject, html: m.html, text: m.text, ...(m.headers ? { headers: m.headers } : {}),
        ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
      }),
    });
    if (res.ok) return { ok: true };
    error = `O serviço de e-mail recusou (${res.status})`;
    if (res.status < 500 && res.status !== 429) vez = 2; // recusa definitiva: não adianta repetir
  } catch {}
  if (vez >= 2) { console.error(`[e-mail] ${error}`); return { ok: false, error }; }
  await new Promise((r) => setTimeout(r, 700));
  }
}
