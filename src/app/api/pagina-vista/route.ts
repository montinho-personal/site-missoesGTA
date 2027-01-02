import { q, canWrite } from "@/server/db";
import { clientKey, rateLimit } from "@/server/security";
import { acessoSchema } from "@/lib/acessos";
import { ehRobo } from "@/lib/funil-app";

export const dynamic = "force-dynamic";

const vazio = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * Soma 1 página vista (e 1 visita, se for a primeira página) ao contador do site. Contagem anônima, com ou sem o "Aceitar":
 * guarda só o número por dia, página e origem. Robô, prévia de link e teste nosso não entram.
 */
export async function POST(req: Request) {
  // A prévia da Vercel usa o mesmo banco do site no ar: teste nosso não entra na conta.
  if (process.env.VERCEL_ENV === "preview" || ehRobo(req.headers.get("user-agent"))) return vazio();
  let body: unknown = null;
  try { body = JSON.parse((await req.text()).slice(0, 600)); } catch { return vazio(); }
  const v = acessoSchema.safeParse(body);
  if (!v.success || !(await canWrite())) return vazio();
  if (!(await rateLimit("pagina-vista", await clientKey(), 400, 3600))) return vazio();
  await q(
    `insert into acessos_site (dia, pagina, source, medium, visitas, paginas) values ((now() at time zone 'America/Sao_Paulo')::date, $1, $2, $3, $4, 1)
     on conflict (dia, pagina, source, medium) do update set visitas = acessos_site.visitas + excluded.visitas, paginas = acessos_site.paginas + 1`,
    [v.data.pagina, v.data.source, v.data.medium, v.data.visita ? 1 : 0],
  );
  return vazio();
}
