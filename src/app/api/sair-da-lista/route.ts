import { sairDaLista } from "@/server/semanal";

export const dynamic = "force-dynamic";

/** "Cancelar inscrição" do próprio Gmail ou iPhone (RFC 8058): chega como POST, sem abrir página. */
export async function POST(req: Request) {
  const ok = await sairDaLista(new URL(req.url).searchParams.get("t") ?? "");
  return Response.json({ ok }, { status: ok ? 200 : 404, headers: { "Cache-Control": "no-store" } });
}
/** Aberto no navegador: leva à página, que pede a confirmação. Um leitor de links nunca tira ninguém da lista. */
export function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  return new Response(null, { status: 302, headers: { Location: `/sair-da-lista/?t=${encodeURIComponent(t)}`, "Cache-Control": "no-store" } });
}
