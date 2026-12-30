import { entryUrl, getPublishedEntries } from "@/server/content";
import { getArmasReais, getCarrosReais } from "@/server/carro-real";
import { carrosDaFicha, melhorPrimeiro, paraBusca, type CarroReal } from "@/lib/carro-real";

export const dynamic = "force-static";
export const revalidate = 600;

/** Para a busca do site pôr o carro (ou a arma) em primeiro: nome no jogo, carro real, estado e a ficha de onde achar. */
export async function GET() {
  const carros = getCarrosReais(), armas = getArmasReais(), todos = [...carros, ...armas];
  const fichas = new Map<CarroReal, { url: string; title: string }[]>();
  for (const e of await getPublishedEntries("gta-6")) {
    if (e.verification_status === "desmentido" || e.spoiler_level === "historia") continue;
    for (const c of [...carrosDaFicha(e, carros).principais, ...carrosDaFicha(e, armas).principais]) fichas.set(c, [...(fichas.get(c) ?? []), { url: entryUrl(e), title: e.title }]);
  }
  return Response.json(todos.map((c) => paraBusca(c, melhorPrimeiro(c, fichas.get(c) ?? []))), { headers: { "X-Robots-Tag": "noindex" } });
}
