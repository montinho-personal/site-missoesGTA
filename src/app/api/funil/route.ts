import { q, canWrite } from "@/server/db";
import { clientKey, rateLimit } from "@/server/security";
import { ehRobo, funilSchema } from "@/lib/funil-app";

export const dynamic = "force-dynamic";

const vazio = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * Soma 1 a uma etapa da página do app: abriu, começou a preencher ou tocou em comprar. Contagem anônima, com ou sem o "Aceitar":
 * guarda só o número por dia, etapa e origem. O limite por aparelho é folgado porque muita gente divide a conexão da operadora.
 */
export async function POST(req: Request) {
  // A prévia da Vercel usa o mesmo banco do site no ar: teste nosso não entra na conta.
  if (process.env.VERCEL_ENV === "preview" || ehRobo(req.headers.get("user-agent"))) return vazio();
  let body: unknown = null;
  try { body = JSON.parse((await req.text()).slice(0, 600)); } catch { return vazio(); }
  const v = funilSchema.safeParse(body);
  if (!v.success || !(await canWrite())) return vazio();
  if (!(await rateLimit("funil", await clientKey(), 200, 3600))) return vazio();
  await q(
    `insert into funil_app (dia, etapa, source, medium, campaign, total) values ((now() at time zone 'America/Sao_Paulo')::date, $1, $2, $3, $4, 1)
     on conflict (dia, etapa, source, medium, campaign) do update set total = funil_app.total + 1`,
    [v.data.etapa, v.data.source, v.data.medium, v.data.campaign],
  );
  return vazio();
}
