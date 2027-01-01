import Link from "next/link";
import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Callout } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { linkDeSaida, sairDaLista } from "@/server/semanal";

export const dynamic = "force-dynamic";
export const metadata = pageMeta({ title: "Sair da lista de e-mails", description: "Pare de receber as novidades da semana por e-mail.", path: "/sair-da-lista/", noindex: true });

async function sair(fd: FormData) {
  "use server";
  const t = String(fd.get("t") ?? "");
  await sairDaLista(t);
  redirect(`/sair-da-lista/?t=${encodeURIComponent(t)}`);
}

export default async function SairDaLista({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const v = (await searchParams).t, t = typeof v === "string" ? v : "";
  const estado = await linkDeSaida(t);
  return (
    <Shell title="Sair da lista de e-mails" path="/sair-da-lista/">
      {estado === "valido" && (
        <form action={sair} className="max-w-md">
          <input type="hidden" name="t" value={t} />
          <p className="text-fg-muted">Você deixa de receber as novidades da semana. A sua compra e o seu acesso ao app continuam iguais.</p>
          <button className="btn btn-app mt-5 w-full sm:w-auto">Sair da lista</button>
        </form>
      )}
      {estado === "fora" && <Callout icon="info" title="Pronto, você saiu da lista"><p>Não vamos mais mandar as novidades da semana. A sua compra e o seu acesso ao app continuam iguais.</p></Callout>}
      {!estado && <Callout icon="info" title="Este link não está completo"><p>Abra de novo o link no fim do e-mail. Se não funcionar, <Link className="link" href="/contato/">fale com a gente</Link> e tiramos você da lista.</p></Callout>}
    </Shell>
  );
}
