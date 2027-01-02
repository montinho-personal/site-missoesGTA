import { q } from "@/server/db";
import { conferirPendentes } from "@/server/payments";
import { saleConfig } from "@/server/mercadopago";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Chamada pela agenda da Vercel (vercel.json) a cada 10 minutos: acha quem pagou e não recebeu o acesso.
 * Não pede chave porque não aceita nenhum dado nem devolve nada: só relê a API do Mercado Pago, e no máximo uma vez a cada 5 minutos.
 */
export async function GET() {
  const h = { "Cache-Control": "no-store" };
  if (!(await saleConfig()).ready) return Response.json({ ok: true }, { headers: h });
  const vez = await q(`insert into settings (key, value) values ('mp_conferencia', '1') on conflict (key) do update set updated_at = now() where settings.updated_at < now() - interval '5 minutes' returning key`);
  if (vez.length) {
    await conferirPendentes();
    // Só depois de conferir quem pagou: o lembrete nunca pode passar na frente de um pagamento.
    await (await import("@/server/lembrete-pix")).lembrarPixVencido();
    await (await import("@/server/semanal")).enviarSemanal();
  }
  return Response.json({ ok: true }, { headers: h });
}
