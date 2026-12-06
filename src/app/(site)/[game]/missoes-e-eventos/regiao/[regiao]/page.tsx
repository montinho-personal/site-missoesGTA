import Link from "next/link";
import { getGames } from "@/server/content";
import { getCorres } from "@/server/corres";
import { getAchados } from "@/server/grana";
import { getCofres } from "@/server/cofres";
import { getVeiculos } from "@/server/veiculos";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { regioesComPagina } from "@/lib/cofres";
import { regioesComPaginaDeVeiculos } from "@/lib/veiculos";
import { regioesComPaginaDeAchados } from "@/lib/grana";
import { regioesComPaginaDeCorres } from "@/lib/corres";
import { plural } from "@/lib/corres-texto";
import { PaginaDeRecorte } from "../../recorte";

export const revalidate = 600;
// Só existe página para região com pelo menos três atividades (MIN_POR_RECORTE). O resto é 404, não página vazia.
export const dynamicParams = true;
export async function generateStaticParams() {
  const out: { game: string; regiao: string }[] = [];
  for (const g of await getGames()) for (const r of regioesComPaginaDeCorres(await getCorres(g.slug))) out.push({ game: g.slug, regiao: r.slug });
  return out;
}

type Props = PageProps<"/[game]/missoes-e-eventos/regiao/[regiao]">;

export async function generateMetadata({ params }: Props) {
  const { game, regiao } = await params;
  const r = regioesComPaginaDeCorres(await getCorres(game)).find((x) => x.slug === regiao);
  if (!r) return {};
  const longo = `Missões e eventos em ${r.nome} no GTA 6: o que fazer`;
  return pageMeta({ title: longo.length <= 60 ? longo : `Missões e eventos em ${r.nome} (GTA 6)`, absoluteTitle: true,
    description: `${plural(r.total, "missão secundária, roubo, encontro ou evento", "missões secundárias, roubos, encontros e eventos")} em ${r.nome}, no GTA 6: onde começa cada um, o que precisa, a recompensa relatada e o que você ainda não fez.`, path: `/${game}/missoes-e-eventos/regiao/${r.slug}/` });
}

export default async function CorresPorRegiao({ params }: Props) {
  const { game, regiao } = await params;
  const path = `/${game}/missoes-e-eventos/regiao/${regiao}/`;
  const g = await requireGame(game, path);
  const todos = await getCorres(g.slug);
  const lista = regioesComPaginaDeCorres(todos);
  const info = lista.find((x) => x.slug === regiao);
  if (!info) await notFoundOrRedirect(path);
  const r = info!;
  const [achados, cofres, veiculos] = await Promise.all([getAchados(g.slug), getCofres(g.slug), getVeiculos(g.slug)]);
  const temGrana = regioesComPaginaDeAchados(achados).some((x) => x.slug === r.slug);
  const temCofres = regioesComPagina(cofres).some((x) => x.slug === r.slug);
  const temVeiculos = regioesComPaginaDeVeiculos(veiculos).some((x) => x.slug === r.slug);
  return <PaginaDeRecorte game={g.slug} gameNome={g.short_name} path={path} titulo={`Missões e eventos em ${r.nome}`} nome={r.nome} fixo={{ regiao: r.slug }} placement="ferramenta_corres_regiao"
    texto={`Está em ${r.nome}? Veja o que o arquivo já registrou de missão secundária, roubo, encontro e evento por aí. A região é a do jogo, escolhida por você: o site não usa a sua localização.`} corres={todos.filter((c) => c.regiao === r.slug)}
    atalhos={lista.filter((x) => x.slug !== r.slug).map((x) => ({ href: `/${g.slug}/missoes-e-eventos/regiao/${x.slug}/`, nome: x.nome, total: x.total }))}
    extras={<section className="mt-14 max-w-3xl" aria-labelledby="h-mais">
      <h2 id="h-mais" className="text-2xl font-extrabold mb-3">Já que você está em {r.nome}</h2>
      <ul className="flex flex-col gap-2 list-disc pl-5">
        {temGrana && <li><Link className="link" href={`/${g.slug}/dinheiro-escondido/regiao/${r.slug}/`}>Dinheiro escondido em {r.nome}</Link></li>}
        {temCofres && <li><Link className="link" href={`/${g.slug}/codigos-de-cofres/regiao/${r.slug}/`}>Códigos de cofres em {r.nome}</Link></li>}
        {temVeiculos && <li><Link className="link" href={`/${g.slug}/carros-raros/regiao/${r.slug}/`}>Carros raros em {r.nome}</Link></li>}
        <li><Link className="link" href={`/${g.slug}/mapa/${r.slug}/`}>Todos os segredos de {r.nome}</Link></li>
        <li><Link className="link" href={`/${g.slug}/perdiveis/`}>O que dá para perder</Link>: <span className="text-fg-muted">confira antes de avançar.</span></li>
      </ul>
    </section>} />;
}
