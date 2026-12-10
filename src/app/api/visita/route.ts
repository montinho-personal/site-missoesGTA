import { q, canWrite } from "@/server/db";
import { clientKey, rateLimit } from "@/server/security";
import { visitaSchema } from "@/lib/visitas";

export const dynamic = "force-dynamic";

const vazio = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * Soma uma visita que chegou por link rastreável (UTM). O navegador só chama depois do "Aceitar" da medição.
 * Guarda só a contagem por dia, origem, campanha e página. Limite por aparelho para ninguém inflar o número.
 */
export async function POST(req: Request) {
  let body: unknown = null;
  try { body = JSON.parse((await req.text()).slice(0, 1000)); } catch { return vazio(); }
  const v = visitaSchema.safeParse(body);
  if (!v.success || !(await canWrite())) return vazio();
  if (!(await rateLimit("visita", await clientKey(), 20, 3600))) return vazio();
  const dia = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  await q(
    `insert into link_visits (dia, source, medium, campaign, landing, visitas) values ($1, $2, $3, $4, $5, 1)
     on conflict (dia, source, medium, campaign, landing) do update set visitas = link_visits.visitas + 1`,
    [dia, v.data.utm_source, v.data.utm_medium, v.data.utm_campaign, v.data.landing],
  );
  return vazio();
}
