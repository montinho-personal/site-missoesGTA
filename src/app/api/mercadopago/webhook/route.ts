import { applyPayment } from "@/server/payments";
import { getPayment, isSignatureValid } from "@/server/mercadopago";
import { q } from "@/server/db";
import { rateLimit } from "@/server/security";

export const dynamic = "force-dynamic";

/** Guarda quando chegou o último aviso, para o painel mostrar se o Mercado Pago está avisando. Nunca derruba o aviso. */
const marca = (key: "mp_aviso_ok" | "mp_aviso_recusado") =>
  q(`insert into settings (key, value) values ($1, '1') on conflict (key) do update set updated_at = now()`, [key]).catch(() => {});

export async function POST(req: Request) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? url.searchParams.get("topic");
  const assinatura = req.headers.get("x-signature");
  let id = url.searchParams.get("data.id");
  if (assinatura || id) {
    if (!isSignatureValid(assinatura, req.headers.get("x-request-id"), id)) {
      console.warn("[mercadopago] aviso com assinatura inválida");
      await marca("mp_aviso_recusado");
      return new Response("assinatura inválida", { status: 401 });
    }
  } else {
    // Formato antigo (?topic=payment&id=...), sem assinatura. É seguro: o aviso só diz qual pagamento olhar, e o estado vem da API.
    if (type !== "payment") return new Response("ignorado", { status: 200 });
    id = url.searchParams.get("id");
    if (!id || !/^\d{1,20}$/.test(id)) return new Response("aviso inválido", { status: 400 });
    if (!(await rateLimit("aviso-antigo", "todos", 600, 3600))) return new Response("muitos avisos", { status: 429 });
  }
  if (type !== "payment" || !id) return new Response("ignorado", { status: 200 });

  // O aviso só diz "olhe o pagamento X": o estado de verdade vem sempre da API.
  // Se a API ou o banco falhar, responde 500: o Mercado Pago repete o aviso. Responder 200 aqui perderia a venda.
  try {
    const pay = await getPayment(id);
    const r = pay ? await applyPayment(pay) : "pagamento não encontrado";
    await marca("mp_aviso_ok");
    return new Response(r, { status: 200 });
  } catch (e) {
    console.error(`[mercadopago] aviso do pagamento ${id} falhou: ${(e as Error).message}`);
    return new Response("tente de novo", { status: 500 });
  }
}
